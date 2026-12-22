import type { TicketState } from './ticket.ts'

const WORDS: Record<TicketState, string> = {
	received: 'Received',
	in_repair: 'In repair',
	ready: 'Ready to collect',
	collected: 'Collected',
}

/** A state as customers and staff read it. */
export function inWords(state: TicketState): string {
	return WORDS[state]
}
