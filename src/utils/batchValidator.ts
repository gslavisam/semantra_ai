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
  issues: { field: string; targetField?: string; severity: 'error' | 'warning'; message: string }[];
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

function isLikelyIdField(fieldName: string, conceptName?: string): boolean {
  const n = fieldName.toLowerCase();
  const c = (conceptName || '').toLowerCase();
  return (
    n.endsWith('_id') ||
    n === 'id' ||
    n === 'kunnr' ||
    n === 'matnr' ||
    n === 'lifnr' ||
    n === 'col_1' ||
    c.includes('identifier') ||
    c.endsWith('_id')
  );
}

function isLikelyCurrencyField(fieldName: string, conceptName?: string): boolean {
  const n = fieldName.toLowerCase();
  const c = (conceptName || '').toLowerCase();
  return n.includes('currency') || n === 'waers' || c.includes('currency');
}

function isLikelyCountryField(fieldName: string, conceptName?: string): boolean {
  const n = fieldName.toLowerCase();
  const c = (conceptName || '').toLowerCase();
  return n.includes('country') || n === 'land1' || c.includes('country');
}

/**
 * Deterministic preview of simple target transformations defined on MappingRow
 * so Batch Destination Preview reflects how mapped rows will look in the target.
 */
export function applyPreviewTransformation(
  rawValue: string,
  mapping: MappingRow
): { value: string; transformed: boolean; ruleLabel?: string } {
  const trimmed = (rawValue ?? '').trim();
  if (!trimmed) {
    return { value: '', transformed: false };
  }

  const ruleText = `${mapping.transformation || ''} ${mapping.transformationCode || ''}`.toLowerCase();

  // Prefix "C-" rule (e.g. generic_account_master col_1)
  const prefixMatch = (mapping.transformation || '').match(/prefix\s*["']([^"']+)["']/i)
    || (mapping.transformationCode || '').match(/return\s+["']([^"']+)["']\s*\+\s*str/i);
  if (prefixMatch) {
    const prefix = prefixMatch[1];
    const value = trimmed.startsWith(prefix) ? trimmed : `${prefix}${trimmed}`;
    return { value, transformed: value !== trimmed, ruleLabel: `Prefix "${prefix}"` };
  }

  // Revenue tiering rule (e.g. generic_account_master col_5 -> col_4)
  if (ruleText.includes('tier') && ruleText.includes('enterprise') && ruleText.includes('standard')) {
    const numeric = Number(trimmed.replace(/,/g, ''));
    if (!Number.isNaN(numeric)) {
      const tier = numeric >= 200000
        ? 'Enterprise'
        : numeric >= 100000
        ? 'Premium'
        : numeric >= 75000
        ? 'Midmarket'
        : 'Standard';
      return { value: tier, transformed: true, ruleLabel: 'Revenue Tiering' };
    }
    return { value: trimmed, transformed: false, ruleLabel: 'Revenue Tiering' };
  }

  // Uppercase normalization (e.g. country/currency codes)
  if (ruleText.includes('uppercase') || ruleText.includes('.upper()')) {
    const value = trimmed.toUpperCase();
    return { value, transformed: value !== trimmed, ruleLabel: 'Uppercase' };
  }

  // Lowercase normalization
  if (ruleText.includes('lowercase') || ruleText.includes('.lower()')) {
    const value = trimmed.toLowerCase();
    return { value, transformed: value !== trimmed, ruleLabel: 'Lowercase' };
  }

  // ISO date normalization for YYYY/MM/DD inputs
  if (/(date|timestamp)/i.test(`${mapping.targetType || ''} ${mapping.sourceType || ''}`) || ruleText.includes('iso date')) {
    const slashMatch = trimmed.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
    if (slashMatch) {
      const y = slashMatch[1];
      const m = slashMatch[2].padStart(2, '0');
      const d = slashMatch[3].padStart(2, '0');
      const iso = `${y}-${m}-${d}`;
      if (!Number.isNaN(Date.parse(iso))) {
        return { value: iso, transformed: iso !== trimmed, ruleLabel: 'ISO Date' };
      }
    }
  }

  return { value: trimmed, transformed: trimmed !== rawValue };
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
  const keyField = activeMappings.find(m => isLikelyIdField(m.targetField, m.conceptName) || isLikelyIdField(m.sourceField, m.conceptName))?.sourceField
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
    const issues: { field: string; targetField?: string; severity: 'error' | 'warning'; message: string }[] = [];
    const mappedRow: Record<string, string> = {};

    activeMappings.forEach(mapping => {
      const value = getCaseInsensitiveValue(rawRow, mapping.sourceField).trim();
      const targetName = mapping.targetField && mapping.targetField !== 'UNMAPPED'
        ? mapping.targetField
        : mapping.sourceField;

      if (mapping.decisionStatus === 'rejected') {
        mappedRow[targetName] = '';
        return;
      }

      const transformedPreview = applyPreviewTransformation(value, mapping);
      mappedRow[targetName] = transformedPreview.value;

      const typeStr = `${mapping.targetType || ''} ${mapping.sourceType || ''}`.toUpperCase();
      const isRequired = isLikelyIdField(mapping.targetField, mapping.conceptName) || isLikelyIdField(mapping.sourceField, mapping.conceptName);

      // 1. Missing required key
      if (isRequired && !value) {
        issues.push({
          field: mapping.sourceField,
          targetField: targetName,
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
            targetField: targetName,
            severity: 'error',
            message: `Invalid number "${value}" for ${targetName} (${mapping.sourceType || mapping.targetType || 'NUMERIC'}).`,
          });
        }
      }

      // 3. Date validation
      if (/(DATE|TIMESTAMP)/.test(typeStr)) {
        const parsed = Date.parse(value);
        if (Number.isNaN(parsed)) {
          issues.push({
            field: mapping.sourceField,
            targetField: targetName,
            severity: 'error',
            message: `Invalid date "${value}" for ${targetName} (expected ISO YYYY-MM-DD).`,
          });
        }
      }

      // 4. Max string length check (check transformed target value)
      const maxLen = parseVarcharMaxLen(mapping.targetType || '');
      const checkVal = transformedPreview.value;
      if (maxLen && checkVal.length > maxLen) {
        issues.push({
          field: mapping.sourceField,
          targetField: targetName,
          severity: 'warning',
          message: `Value "${checkVal}" (${checkVal.length} chars) exceeds ${targetName} ${mapping.targetType}.`,
        });
      }

      // 5. ISO currency code check
      if (isLikelyCurrencyField(mapping.targetField, mapping.conceptName) || isLikelyCurrencyField(mapping.sourceField, mapping.conceptName)) {
        if (!/^[A-Z]{3}$/.test(value.toUpperCase())) {
          issues.push({
            field: mapping.sourceField,
            targetField: targetName,
            severity: 'error',
            message: `Non-ISO currency code "${value}" (expected 3-letter ISO-4217 code).`,
          });
        }
      }

      // 6. ISO country code check
      if (isLikelyCountryField(mapping.targetField, mapping.conceptName) || isLikelyCountryField(mapping.sourceField, mapping.conceptName)) {
        if (!/^[A-Z]{2,3}$/.test(value.toUpperCase())) {
          issues.push({
            field: mapping.sourceField,
            targetField: targetName,
            severity: 'warning',
            message: `Unexpected country code "${value}" (expected 2-3 letter ISO code).`,
          });
        }
      }
    });

    // 8. Duplicate key check
    if (keyField) {
      const kVal = getCaseInsensitiveValue(rawRow, keyField).trim();
      const keyTarget = activeMappings.find(m => m.sourceField === keyField)?.targetField || keyField;
      if (kVal && (keyCounts.get(kVal) || 0) > 1) {
        issues.push({
          field: keyField,
          targetField: keyTarget,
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

/**
 * Returns schema-level mappings that are still unapproved and below the 85% auto-accept threshold,
 * so the UI can warn once at the batch level instead of flagging every valid row.
 */
export function getUnapprovedLowConfidenceMappings(activeMappings: MappingRow[]): MappingRow[] {
  return activeMappings.filter(m => !m.isApproved && m.decisionStatus !== 'rejected' && m.score < 0.85);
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
 * Generates a realistic test CSV matching the active mappings.
 * Defaults to 12 rows for quick inspection, or scales cleanly (e.g. 720 rows) with proportional
 * deterministic anomalies: empty keys, duplicates, bad dates/numbers, non-ISO currency/country codes, and length overflows.
 */
export function generateSampleBatchCsv(activeMappings: MappingRow[], rowCount = 12): string {
  if (activeMappings.length === 0) return '';
  const totalRows = Math.max(1, Math.min(rowCount, 5000));
  const headers = activeMappings.map(m => m.sourceField);
  const sampleBase = (field: string, target: string, typeStr: string, rowIdx: number): string => {
    const src = field.toLowerCase();
    const tgt = target.toLowerCase();
    const f = `${src} ${tgt}`;
    const t = typeStr.toUpperCase();
    if (f.includes('kunnr') || f.includes('customer_id')) return String(100240 + rowIdx);
    if (f.includes('matnr') || f.includes('material_id')) return `MAT-${String(4800 + rowIdx).padStart(5, '0')}`;
    if (f.includes('lifnr') || f.includes('supplier_id')) return `SUP-${String(9000 + rowIdx).padStart(5, '0')}`;
    if (src === 'col_1' || tgt === 'col_1') return String(1000 + rowIdx);
    if (f.endsWith('_id')) return `ID-${String(1000 + rowIdx).padStart(5, '0')}`;
    if (f.includes('name') || f.includes('description') || f.includes('maktx') || src === 'col_2' || tgt === 'col_2') {
      const names = [
        'Acme Corp',
        'Nordic Trade GmbH',
        'Atlas Logistics',
        'Vega Retail',
        'Helios Industrial',
        'Balkan Tech',
        'Danube Supply Co',
        'Meridian Partners'
      ];
      return `${names[rowIdx % names.length]}${totalRows > 20 ? ` ${Math.floor(rowIdx / names.length) + 1}` : ''}`;
    }
    if (f.includes('vkorg') || f.includes('sales_org')) return ['US01', 'DE01', 'RS01', 'FR01'][rowIdx % 4];
    if (f.includes('vtweg') || f.includes('distribution')) return ['10', '20', '30'][rowIdx % 3];
    if (f.includes('spart') || f.includes('division')) return ['00', '01'][rowIdx % 2];
    if (f.includes('currency') || f.includes('waers')) return ['EUR', 'USD', 'GBP', 'CHF'][rowIdx % 4];
    if (f.includes('country') || f.includes('land1') || src === 'col_3' || tgt === 'col_3') return ['DE', 'US', 'RS', 'FR', 'IT', 'NL'][rowIdx % 6];
    if (f.includes('uom') || f.includes('meins')) return ['EA', 'PC', 'KG'][rowIdx % 3];
    if (f.includes('incoterm_code')) return ['CIF', 'FOB', 'DDP', 'EXW'][rowIdx % 4];
    if (f.includes('incoterm_location')) return ['Rotterdam', 'Hamburg', 'Belgrade', 'Chicago'][rowIdx % 4];
    if (f.includes('payment_terms')) return ['NT30', 'NT45', 'NT60'][rowIdx % 3];
    if (t.includes('DATE')) {
      const month = String((rowIdx % 12) + 1).padStart(2, '0');
      const day = String((rowIdx % 28) + 1).padStart(2, '0');
      return `2026-${month}-${day}`;
    }
    if (/(INT|NUMERIC|DECIMAL|FLOAT|NUMBER)/.test(t)) {
      const tiers = [42000, 88500, 134000, 245000, 61000, 95000, 180000, 310000];
      return String(tiers[rowIdx % tiers.length]);
    }
    return `VAL_${rowIdx + 1}`;
  };

  const rows: Record<string, string>[] = [];
  for (let i = 0; i < totalRows; i++) {
    const r: Record<string, string> = {};
    activeMappings.forEach(m => {
      r[m.sourceField] = sampleBase(m.sourceField, m.targetField, `${m.targetType || ''} ${m.sourceType || ''}`, i);
    });
    rows.push(r);
  }

  const keyCol = activeMappings.find(m => isLikelyIdField(m.targetField, m.conceptName) || isLikelyIdField(m.sourceField, m.conceptName))?.sourceField || headers[0];
  const currCol = activeMappings.find(m => isLikelyCurrencyField(m.targetField, m.conceptName) || isLikelyCurrencyField(m.sourceField, m.conceptName))?.sourceField;
  const dateCol = activeMappings.find(m => /(DATE|TIMESTAMP)/i.test(`${m.targetType} ${m.sourceType}`))?.sourceField;
  const numCol = activeMappings.find(m => /(INT|NUMERIC|DECIMAL|FLOAT|NUMBER)/i.test(`${m.targetType} ${m.sourceType}`))?.sourceField;
  const countryCol = activeMappings.find(m => isLikelyCountryField(m.targetField, m.conceptName) || isLikelyCountryField(m.sourceField, m.conceptName))?.sourceField;
  const shortLenMapping = activeMappings.find(m => {
    const maxLen = parseVarcharMaxLen(m.targetType || '');
    return maxLen !== null && maxLen <= 12 && m.sourceField !== keyCol && m.sourceField !== currCol && m.sourceField !== countryCol;
  });

  if (totalRows <= 20) {
    // Compact 12-row sample with deterministic showcase anomalies
    if (keyCol && rows[2]) rows[2][keyCol] = '';
    if (keyCol && rows[5] && rows[1]) rows[5][keyCol] = rows[1][keyCol];
    if (currCol && rows[4]) rows[4][currCol] = 'EURO';
    if (dateCol && rows[6]) rows[6][dateCol] = '32/13/2026';
    if (numCol && rows[7]) rows[7][numCol] = 'N/A_TEXT';
    if (countryCol && rows[9]) rows[9][countryCol] = 'SERBIA';
  } else {
    // Scaled batch simulation (e.g. 720 rows): ~92% clean, ~5% review warnings, ~3% hard blockers
    const emptyKeyStep = Math.max(40, Math.floor(totalRows / 8));
    for (let i = 19; i < totalRows; i += emptyKeyStep) {
      if (keyCol) rows[i][keyCol] = ''; // Hard Blocker: empty required key
    }

    const dupStep = Math.max(25, Math.floor(totalRows / 14));
    for (let i = 14; i < totalRows; i += dupStep) {
      if (keyCol && rows[i][keyCol] && rows[i - 3]?.[keyCol]) {
        rows[i][keyCol] = rows[i - 3][keyCol]; // Warning: duplicate key
      }
    }

    if (currCol) {
      const badCurrencies = ['EURO', 'US$', 'DIN', 'XX'];
      for (let i = 31; i < totalRows; i += 105) {
        rows[i][currCol] = badCurrencies[i % badCurrencies.length]; // Hard Blocker: non-ISO currency
      }
    }

    if (dateCol) {
      const badDates = ['32/13/2026', 'NOT_A_DATE', '99-99-2026'];
      for (let i = 47; i < totalRows; i += 130) {
        rows[i][dateCol] = badDates[i % badDates.length]; // Hard Blocker: invalid date
      }
    }

    if (numCol) {
      for (let i = 63; i < totalRows; i += 145) {
        rows[i][numCol] = i % 2 === 0 ? 'N/A_TEXT' : 'TBD'; // Hard Blocker: non-numeric
      }
    }

    if (countryCol) {
      const badCountries = ['SERBIA', 'GERMANY', 'FRANCE'];
      for (let i = 26; i < totalRows; i += 95) {
        rows[i][countryCol] = badCountries[i % badCountries.length]; // Warning: non-ISO country code
      }
    }

    if (shortLenMapping) {
      const maxLen = parseVarcharMaxLen(shortLenMapping.targetType || '') || 10;
      const overflowValue = 'OVERFLOW_CODE_EXCEEDS_LIMIT'.slice(0, Math.max(maxLen + 5, 16));
      for (let i = 52; i < totalRows; i += 110) {
        rows[i][shortLenMapping.sourceField] = overflowValue; // Warning: length overflow
      }
    }
  }

  return exportRowsToCsv(headers, rows);
}
