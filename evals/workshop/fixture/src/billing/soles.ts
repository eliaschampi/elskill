/** Money as a customer reads it: 123450 becomes "S/ 1,234.50". */
export function inSoles(cents: number): string {
	const whole = Math.trunc(cents / 100).toLocaleString('en-US')
	return `S/ ${whole}.${String(cents % 100).padStart(2, '0')}`
}
