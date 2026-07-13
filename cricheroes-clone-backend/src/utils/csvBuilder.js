/**
 * Minimal CSV builder — avoids pulling in an extra dependency for a single
 * admin export endpoint. Escapes quotes/commas/newlines per RFC 4180.
 */
const escapeCell = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const toCsv = (rows, columns) => {
  const header = columns.map((c) => escapeCell(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => escapeCell(row[c.key])).join(','));
  return [header, ...lines].join('\n');
};

module.exports = { toCsv };
