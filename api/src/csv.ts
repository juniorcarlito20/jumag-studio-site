/** Célula CSV entre aspas; neutraliza fórmulas de planilha (= + - @) prefixando '. */
export function celulaCsv(valor: string | number | Date | null | undefined): string {
  let s = valor instanceof Date ? valor.toISOString() : String(valor ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
