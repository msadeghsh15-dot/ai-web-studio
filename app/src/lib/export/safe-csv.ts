/**
 * Formula-Injection-safe CSV generator with UTF-8 BOM for Persian Excel compatibility.
 * Follows ADR-04 (sanitizes leading =, +, -, @, tab, CR).
 */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = FORMULA_PREFIX.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildSafeExcelCsv(
  headers: string[],
  rows: Array<Array<unknown>>
): string {
  const headerLine = headers.map(sanitizeCsvCell).join(",");
  const bodyLines = rows.map((row) => row.map(sanitizeCsvCell).join(","));
  return "\uFEFF" + [headerLine, ...bodyLines].join("\r\n");
}
