# HITL Batch Validation & Destination Preview (Semantra v2.0)

Tehnička referenca za multi-row batch testiranje unutar `HumanInTheLoopExecutionConsole.tsx` i validatora `src/utils/batchValidator.ts`.

## Podržani ulazi

- **Upload fajla**: `.csv` (RFC 4180 — quoted polja, escaped navodnici, CRLF/LF) i `.json` (niz objekata ili objekat sa `records` / `rows` / `data`), ograničenje **5.000 redova** u browseru.
- **Sample CSV**: generiše uzorak od **12 redova** usklađen sa aktivnim mapiranjem, sa determinističkim anomalijama.
- **Simulate 720 Rows**: generiše i odmah validira simulirani batch od **720 redova** (~92% čistih, ~5% upozorenja, ~3% hard blocker-a).

## Determinističke preview transformacije (`applyPreviewTransformation`)

Pre validacije dužine i prikaza destinacionog reda primenjuju se ugrađena bezbedna pravila prepoznata iz `MappingRow.transformation` / `transformationCode`:

- **Prefix pravila** (npr. `Prefix "C-"` na `col_1`: `1000 → C-1000`)
- **Revenue Tiering** (npr. `col_5 → col_4`: `>= 200000 → Enterprise`, `>= 100000 → Premium`, `>= 75000 → Midmarket`, ostalo `Standard`)
- **Uppercase / Lowercase** normalizacija (npr. ISO kodovi zemalja/valuta)
- **ISO Date cast** (`YYYY/MM/DD` → `YYYY-MM-DD` ako je datum validan)
- **Whitespace trim**

> Napomena: validator ne izvršava proizvoljan Python kod iz `transformationCode` u browseru.

## Pravila validacije

### Po redu (row-level)
Detekcija semantičkih polja koristi i ime kolone (`sourceField`/`targetField`) i `conceptName` (što omogućava ispravnu proveru čak i za generička imena poput `col_1`, `col_3`).

- **Error (`blocked`)**: prazan obavezni ključ, neispravan broj (`INT`/`DECIMAL`/`FLOAT`), neispravan datum (`DATE`/`TIMESTAMP`), ne-ISO valuta (očekuje se 3 slova ISO-4217).
- **Warning (`needs_review`)**: dupliran ključ u batch-u, prekoračenje `VARCHAR(N)` dužine (proverava se nad transformisanom destinacionom vrednošću), ne-ISO kod zemlje (očekuje se 2–3 slova).

### Po šemi (schema-level)
- Neodobrena mapiranja sa skorom **`< 85%`** prikazuju se **jednom** u `Schema advisory` traci iznad tabele (`getUnapprovedLowConfidenceMappings()`), umesto da lažno obeležavaju svaki validan red sa podacima.

## Prikazi i akcije u tabeli

Kada je učitan ili simuliran batch fajl, tabela se automatski prebacuje u **Destination Preview** režim:

- **Preklopnici**: **`Destination`** (ciljne kolone i vrednosti), **`Source → Dest`** (diff `sirovo → transformisano`), **`Source`** (originalne ulazne kolone).
- **Filteri**: `All`, `Clean`, `Review`, `Blocked`, `DLQ` (uz pretragu po svim kolonama i porukama grešaka).
- **Active Mapping legenda**: pokazuje svako mapiranje, čitljiv `conceptName` i zamenjene kolone (npr. `col_5 → col_4`).
- **Isticanje ćelija**: greške u crvenoj nijansi, upozorenja u žutoj, sa tačnom porukom unutar same ćelije i tooltip-om.
- **Inspect panel**: proširivi prikaz jednog reda (source field, source value, rule, target field, destination value, validation).
- **Inline `Fix` i `DLQ`**: ručna ispravka ažurira `rawRow`, ponovo izračunava `mappedRow` i uklanja rešeni problem.
- **Izvoz**: `Clean CSV` (transformisani destinacioni redovi) i `DLQ CSV` (sirovi problematični redovi sa `_row_id`, `_status`, `_issue_reason`).

## KPI matematika

Zbir svih kategorija je uvek tačno jednak broju redova u batch-u:
`autoMatched + needsReview + blocked + quarantined === total`.
Prikaz tabele je ograničen na prvih **200** filtriranih redova radi brzog rendera, dok su KPI i CSV izvozi uvek nad celim batch-om.
