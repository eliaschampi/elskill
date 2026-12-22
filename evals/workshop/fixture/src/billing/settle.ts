import type { Customer } from '../people/customer.ts'

export type Line = { what: string; quantityHundredths: number; unitCents: number }

const MEMBER_DISCOUNT = 10

/** What a customer owes for some work, in cents. Each line is rounded once, then the lines are added. */
export function settle(lines: readonly Line[], customer: Pick<Customer, 'member'>): number {
	const percent = customer.member ? 100 - MEMBER_DISCOUNT : 100
	let cents = 0
	for (const line of lines) cents += Math.round((line.quantityHundredths * line.unitCents * percent) / 10_000)
	return cents
}
