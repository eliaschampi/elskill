/** Every state a ticket can be in. Wording, moves, the board and the reports read this table. */
export const STATES = {
	received: { words: 'Received', unfinished: true, next: ['in_repair'] },
	in_repair: { words: 'In repair', unfinished: true, next: ['waiting_parts', 'ready'] },
	waiting_parts: { words: 'Waiting for a part', unfinished: true, next: ['in_repair'] },
	ready: { words: 'Ready to collect', unfinished: false, next: ['in_repair', 'collected'] },
	collected: { words: 'Collected', unfinished: false, next: [] },
} as const satisfies Record<string, { words: string; unfinished: boolean; next: readonly string[] }>

export type TicketState = keyof typeof STATES
export type Ticket = { id: number; shop: string; customerId: number; state: TicketState; openedAt: string }

export const TICKET_STATES = Object.keys(STATES) as TicketState[]

export function canMove(from: TicketState, to: TicketState): boolean {
	const next: readonly string[] = STATES[from].next
	return next.includes(to)
}
