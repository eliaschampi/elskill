// From the first version of the counter screen.
export function formatMoney(amount: number): string {
	return 'S/' + (amount / 100).toFixed(2)
}

export function cleanPhone(phone: string): string {
	return phone.replace(/[^0-9]/g, '')
}

export function sumLines(lines: { quantity: number; price: number }[]): number {
	return lines.reduce((total, line) => total + line.quantity * line.price, 0)
}
