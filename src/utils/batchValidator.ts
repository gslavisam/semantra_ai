import { MappingRow } from '../types';

export interface BatchRowRecord {
  id: string;
  rowNumber: number;
  sourceField: string;
  sourceValue: string;
  proposedCanonical: string;
  confidenceScore: number;
  status: 'auto_matched' | 'needs_review' | 'blocked' | 'quarantined';
  issueType: 'new_alias' | 'format_error' | 'ambiguous_match' | 'null_constraint' | 'low_confidence';
  issueDescription: string;
  aiSuggestedFix?: string;
  rawRow: Record<string, string>;
  mappedRow: Record<string, string>;
  issues: { field: string; severity: 'error' | 'warning'; message: string }[];
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface BatchParseResult {
  fileName: string;
  headers: string[];
  rows: Record<string, string>[];
  matchedColumns: string[];
  missingColumns: string[];
  extraColumns: string[];
}

/**
 * Minimal RFC 4180 compliant CSV parser (handles quoted fields, escaped quotes, CRLF/LF).
 */
export function parseCsvText(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const cleaned = text.replace(/^\uFEFF/, '');
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    matrix.push(row);
  }

  const nonEmpty = matrix.filter(r => r.some(c => c.trim().length > 0));
  if (nonEmpty.length === 0) return { headers: [], rows: [] };

  const headers = nonEmpty[0].map(h => h.trim());
  const rows = nonEmpty.slice(1).map(cols => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (cols[idx] ?? '').trim();
    });
    return obj;
  });

  return { headers, rows };
}

export function parseBatchFileContent(fileName: string, content: string, activeMappings: MappingRow[]): BatchParseResult {
  let headers: string[] = [];
  let rows: Record<string, string>[] = [];

  const lower = fileName.toLowerCase();
  if (lower.endsWith('.json')) {
    const parsed = JSON.parse(content);
    const list: unknown[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.records)
      ? parsed.records
      : Array.isArray(parsed?.rows)
      ? parsed.rows
      : Array.isArray(parsed?.data)
      ? parsed.data
      : [parsed];
    const headerSet = new Set<string>();
    rows = list
      .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item))
      .map(item => {
        const out: Record<string, string> = {};
        Object.entries(item).forEach(([k, v]) => {
          headerSet.add(k);
          out[k] = v === null || v === undefined ? '' : String(v).trim();
        });
        return out;
      });
    headers = Array.from(headerSet);
  } else {
    const csv = parseCsvText(content);
    headers = csv.headers;
    rows = csv.rows;
  }

  const expectedCols = activeMappings.map(m => m.sourceField);
  const headerLowerMap = new Map(headers.map(h => [h.toLowerCase(), h]));

  const matchedColumns = expectedCols.filter(col => headerLowerMap.has(col.toLowerCase()));
  const missingColumns = expectedCols.filter(col => !headerLowerMap.has(col.toLowerCase()));
  const expectedLower = new Set(expectedCols.map(c => c.toLowerCase()));
  const extraColumns = headers.filter(h => !expectedLower.has(h.toLowerCase()));

  return {
    fileName,
    headers,
    rows,
    matchedColumns,
    missingColumns,
    extraColumns,
  };
}

function getCaseInsensitiveValue(row: Record<string, string>, key: string): string {
  if (key in row) return row[key] ?? '';
  const lower = key.toLowerCase();
  for (const [k, v] of Object.entries(row)) {
    if (k.toLowerCase() === lower) return v ?? '';
  }
  return '';
}

function parseVarcharMaxLen(typeStr: string): number | null {
  const m = typeStr.match(/(?:varchar|char|nvarchar)\s*\(\s*(\d+)\s*\)/i);
  return m ? Number(m[1]) : null;
}

function isLikelyIdField(fieldName: string): boolean {
  const n = fieldName.toLowerCase();
  return n.endsWith('_id') || n === 'id' || n === 'kunnr' || n === 'matnr' || n === 'lifnr' || n === 'col_1';
}

function isLikelyCurrencyField(fieldName: string): boolean {
  const n = fieldName.toLowerCase();
  return n.includes('currency') || n === 'waers';
}

function isLikelyCountryField(fieldName: string): boolean {
  const n = fieldName.toLowerCase();
  return n.includes('country') || n === 'land1';
}

/**
 * Deterministic row-level validator checking uploaded source records against active MappingRow rules.
 */
export function validateBatchRows(
  rows: Record<string, string>[],
  activeMappings: MappingRow[],
  maxRows = 5000
): BatchRowRecord[] {
  const limitedRows = rows.slice(0, maxRows);
  const keyField = activeMappings.find(m => isLikelyIdField(m.targetField) || isLikelyIdField(m.sourceField))?.sourceField
    || activeMappings[0]?.sourceField;

  const keyCounts = new Map<string, number>();
  if (keyField) {
    limitedRows.forEach(row => {
      const kVal = getCaseInsensitiveValue(row, keyField).trim();
      if (kVal) keyCounts.set(kVal, (keyCounts.get(kVal) || 0) + 1);
    });
  }

  return limitedRows.map((rawRow, idx) => {
    const rowNumber = idx + 1;
    const issues: { field: string; severity: 'error' | 'warning'; message: string }[] = [];
    const mappedRow: Record<string, string> = {};

    activeMappings.forEach(mapping => {
      const value = getCaseInsensitiveValue(rawRow, mapping.sourceField).trim();
      const targetName = mapping.targetField && mapping.targetField !== 'UNMAPPED'
        ? mapping.targetField
        : mapping.sourceField;
      mappedRow[targetName] = value;

      if (mapping.decisionStatus === 'rejected') {
        return;
      }

      const typeStr = `${mapping.targetType || ''} ${mapping.sourceType || ''}`.toUpperCase();
      const isRequired = isLikelyIdField(mapping.targetField) || isLikelyIdField(mapping.sourceField);

      // 1. Missing required key
      if (isRequired && !value) {
        issues.push({
          field: mapping.sourceField,
          severity: 'error',
          message: `Required key "${mapping.sourceField}" is empty (cannot map to ${targetName}).`,
        });
        return;
      }

      if (!value) {
        return;
      }

      // 2. Numeric / Decimal validation
      if (/(INT|INTEGER|NUMERIC|DECIMAL|FLOAT|DOUBLE|NUMBER)/.test(typeStr)) {
        const numeric = Number(value.replace(/,/g, ''));
        if (Number.isNaN(numeric)) {
          issues.push({
            field: mapping.sourceField,
            severity: 'error',
            message: `Invalid number "${value}" for ${targetName} (${mapping.targetType || 'NUMERIC'}).`,
          });
        }
      }

      // 3. Date validation
      if (/(DATE|TIMESTAMP)/.test(typeStr)) {
        const parsed = Date.parse(value);
        if (Number.isNaN(parsed)) {
          issues.push({
            field: mapping.sourceField,
            severity: 'error',
            message: `Invalid date "${value}" for ${targetName} (expected ISO YYYY-MM-DD).`,
          });
        }
      }

      // 4. Max string length check
      const maxLen = parseVarcharMaxLen(mapping.targetType || '');
      if (maxLen && value.length > maxLen) {
        issues.push({
          field: mapping.sourceField,
          severity: 'warning',
          message: `Value "${value}" (${value.length} chars) exceeds ${targetName} ${mapping.targetType}.`,
        });
      }

      // 5. ISO currency code check
      if (isLikelyCurrencyField(mapping.targetField) || isLikelyCurrencyField(mapping.sourceField)) {
        if (!/^[A-Z]{3}$/.test(value.toUpperCase())) {
          issues.push({
            field: mapping.sourceField,
            severity: 'error',
            message: `Non-ISO currency code "${value}" (expected 3-letter ISO-4217 code).`,
          });
        }
      }

      // 6. ISO country code check
      if (isLikelyCountryField(mapping.targetField) || isLikelyCountryField(mapping.sourceField)) {
        if (!/^[A-Z]{2,3}$/.test(value.toUpperCase())) {
          issues.push({
            field: mapping.sourceField,
            severity: 'warning',
            message: `Unexpected country code "${value}" (expected 2-3 letter ISO code).`,
          });
        }
      }

      // 7. Unapproved / low-confidence mapping warning
      if (!mapping.isApproved && mapping.score < 0.85) {
        issues.push({
          field: mapping.sourceField,
          severity: 'warning',
          message: `Mapping "${mapping.sourceField} → ${targetName}" is below 85% confidence (${Math.round(mapping.score * 100)}%).`,
        });
      }
    });

    // 8. Duplicate key check
    if (keyField) {
      const kVal = getCaseInsensitiveValue(rawRow, keyField).trim();
      if (kVal && (keyCounts.get(kVal) || 0) > 1) {
        issues.push({
          field: keyField,
          severity: 'warning',
          message: `Duplicate key "${kVal}" appears ${keyCounts.get(kVal)} times in batch.`,
        });
      }
    }

    const errors = issues.filter(i => i.severity === 'error');
    const warnings = issues.filter(i => i.severity === 'warning');
    const primaryIssue = errors[0] || warnings[0];

    const keyDisplayField = primaryIssue?.field || keyField || activeMappings[0]?.sourceField || 'row';
    const keyDisplayValue = getCaseInsensitiveValue(rawRow, keyDisplayField) || '(empty)';

    const matchedMapping = activeMappings.find(m => m.sourceField === keyDisplayField) || activeMappings[0];
    const proposedCanonical = matchedMapping?.targetField || keyDisplayField;

    let status: BatchRowRecord['status'] = 'auto_matched';
    let issueType: BatchRowRecord['issueType'] = 'new_alias';
    let issueDescription = `Row #${rowNumber}: all ${activeMappings.length} mapped attributes passed contract validation.`;

    if (errors.length > 0) {
      status = 'blocked';
      issueType = errors[0].message.toLowerCase().includes('empty') ? 'null_constraint' : 'format_error';
      issueDescription = `Row #${rowNumber} (${errors.length} error${errors.length === 1 ? '' : 's'}): ${errors[0].message}`;
    } else if (warnings.length > 0) {
      status = 'needs_review';
      issueType = warnings[0].message.toLowerCase().includes('confidence') ? 'low_confidence' : 'ambiguous_match';
      issueDescription = `Row #${rowNumber} (${warnings.length} warning${warnings.length === 1 ? '' : 's'}): ${warnings[0].message}`;
    }

    const score = errors.length > 0
      ? 0.25
      : warnings.length > 0
      ? 0.68
      : Math.max(0.95, matchedMapping?.score ?? 0.96);

    return {
      id: `ROW-${String(rowNumber).padStart(4, '0')}`,
      rowNumber,
      sourceField: keyDisplayField,
      sourceValue: keyDisplayValue,
      proposedCanonical,
      confidenceScore: score,
      status,
      issueType,
      issueDescription,
      aiSuggestedFix: keyDisplayValue === '(empty)' ? 'REQUIRED_VALUE' : keyDisplayValue.toUpperCase().trim(),
      rawRow,
      mappedRow,
      issues,
    };
  });
}

function escapeCsvCell(value: string): string {
  const safe = value ?? '';
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportRowsToCsv(headers: string[], rows: Record<string, string>[]): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  rows.forEach(r => {
    lines.push(headers.map(h => escapeCsvCell(r[h] ?? '')).join(','));
  });
  return lines.join('\n');
}

/**
 * Generates a realistic 12-row test CSV matching the active mappings,
 * including intentional empty keys, bad dates/numbers, non-ISO currency, length overflow, and a duplicate key.
 */
export function generateSampleBatchCsv(activeMappings: MappingRow[]): string {
  if (activeMappings.length === 0) return '';
  const headers = activeMappings.map(m => m.sourceField);
  const sampleBase = (field: string, target: string, typeStr: string, rowIdx: number): string => {
    const f = `${field} ${target}`.toLowerCase();
    const t = typeStr.toUpperCase();
    if (f.includes('kunnr') || f.includes('customer_id')) return String(100240 + rowIdx);
    if (f.includes('matnr') || f.includes('material_id')) return `MAT-${4800 + rowIdx}`;
    if (f.includes('lifnr') || f.includes('supplier_id')) return `SUP-${9000 + rowIdx}`;
    if (f === 'col_1' || f.endsWith('_id')) return `ID-${1000 + rowIdx}`;
    if (f.includes('name') || f.includes('description') || f.includes('maktx') || f === 'col_2') {
      const names = ['Acme Corp', 'Nordic Trade GmbH', 'Atlas Logistics', 'Vega Retail', 'Helios Industrial', 'Balkan Tech'];
      return names[rowIdx % names.length];
    }
    if (f.includes('vkorg') || f.includes('sales_org')) return rowIdx % 2 === 0 ? 'US01' : 'DE01';
    if (f.includes('vtweg') || f.includes('distribution')) return rowIdx % 2 === 0 ? '10' : '20';
    if (f.includes('spart') || f.includes('division')) return '00';
    if (f.includes('currency') || f.includes('waers')) return rowIdx % 2 === 0 ? 'EUR' : 'USD';
    if (f.includes('country') || f.includes('land1') || f === 'col_3') return ['DE', 'US', 'RS', 'FR', 'IT', 'NL'][rowIdx % 6];
    if (f.includes('uom') || f.includes('meins')) return ['EA', 'PC', 'KG'][rowIdx % 3];
    if (f.includes('incoterm_code')) return 'CIF';
    if (f.includes('incoterm_location')) return 'Rotterdam';
    if (f.includes('payment_terms')) return 'NT30';
    if (t.includes('DATE')) return `2026-0${(rowIdx % 9) + 1}-15`;
    if (/(INT|NUMERIC|DECIMAL|FLOAT|NUMBER)/.test(t)) return String((rowIdx + 1) * 1250);
    return `VAL_${rowIdx + 1}`;
  };

  const rows: Record<string, string>[] = [];
  for (let i = 0; i < 12; i++) {
    const r: Record<string, string> = {};
    activeMappings.forEach(m => {
      r[m.sourceField] = sampleBase(m.sourceField, m.targetField, m.targetType || m.sourceType || '', i);
    });
    rows.push(r);
  }

  // Inject realistic test anomalies
  const keyCol = headers[0];
  if (keyCol) {
    rows[2][keyCol] = ''; // Hard Blocker: empty required key
    rows[5][keyCol] = rows[1][keyCol]; // Warning: duplicate key
  }
  const currCol = activeMappings.find(m => isLikelyCurrencyField(m.targetField) || isLikelyCurrencyField(m.sourceField))?.sourceField;
  if (currCol) rows[4][currCol] = 'EURO'; // Hard Blocker: non-ISO currency
  const dateCol = activeMappings.find(m => /(DATE|TIMESTAMP)/i.test(`${m.targetType} ${m.sourceType}`))?.sourceField;
  if (dateCol) rows[6][dateCol] = '32/13/2026'; // Hard Blocker: bad date
  const numCol = activeMappings.find(m => /(INT|NUMERIC|DECIMAL|FLOAT|NUMBER)/i.test(`${m.targetType} ${m.sourceType}`))?.sourceField;
  if (numCol) rows[7][numCol] = 'N/A_TEXT'; // Hard Blocker: non-numeric
  const countryCol = activeMappings.find(m => isLikelyCountryField(m.targetField) || isLikelyCountryField(m.sourceField))?.sourceField;
  if (countryCol) rows[9][countryCol] = 'SERBIA'; // Warning: length/ISO country

  return exportRowsToCsv(headers, rows);
}
