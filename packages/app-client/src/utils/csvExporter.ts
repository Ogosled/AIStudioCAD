function escapeCsvCell(raw: string | number, delimiter: string): string {
  const text = String(raw ?? '');
  if (text.includes(delimiter) || text.includes('"') || text.includes('\n') || text.includes('\r')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Genera contenido CSV con BOM UTF-8 y delimitador `;` compatible directo con Excel en español. */
export function buildCsvContent(
  headers: string[],
  rows: (string | number)[][],
  delimiter = ';'
): string {
  const lines = [
    headers.map((h) => escapeCsvCell(h, delimiter)).join(delimiter),
    ...rows.map((row) => row.map((cell) => escapeCsvCell(cell, delimiter)).join(delimiter)),
  ];
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: (string | number)[][],
  delimiter = ';'
): void {
  const csv = buildCsvContent(headers, rows, delimiter);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
