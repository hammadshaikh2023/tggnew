/**
 * The Great Garden School OS - CSV Formula Injection Defense & Safe Exporter
 * Phase 22C: Neutralizes spreadsheet formula injection (CSV Injection / DDE attacks)
 * for untrusted text beginning with '=', '+', '-', '@', '\t', or '\r'.
 */

const FORMULA_TRIGGERS = ['=', '+', '-', '@', '\t', '\r'];

/**
 * Sanitizes a single cell value to prevent formula execution in Microsoft Excel,
 * LibreOffice Calc, and Google Sheets when opening exported CSV files.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '""';
  }

  let str = String(value);

  // If cell begins with a dangerous formula trigger character, neutralize it
  // by prepending a single quote (') so spreadsheet engines treat it as plain text.
  if (str.length > 0 && FORMULA_TRIGGERS.includes(str.charAt(0))) {
    str = `'${str}`;
  }

  // Escape double quotes inside the string by doubling them ("" -> """")
  const escaped = str.replace(/"/g, '""');

  // Wrap every field in quotes for standard RFC 4180 compliance
  return `"${escaped}"`;
}

/**
 * Builds an RFC 4180 compliant CSV string where every field is formula-injection sanitized.
 */
export function buildSafeCsv(headers: string[], rows: unknown[][]): string {
  const headerRow = headers.map((h) => sanitizeCsvCell(h)).join(',');
  const dataRows = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(','));
  return [headerRow, ...dataRows].join('\r\n');
}
