/** Quotes a cell and keeps a spreadsheet from running it as a formula. */
export function cell(value: string | number): string {
	const text = typeof value === 'string' && /^[=+\-@\t]/.test(value) ? `'${value}` : String(value)
	return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function toCsv(rows: readonly (readonly (string | number)[])[]): string {
	return rows.map((row) => row.map(cell).join(',')).join('\n') + '\n'
}
