import { STATES, type TicketState } from './ticket.ts'

/** A state as customers and staff read it. */
export function inWords(state: TicketState): string {
	return STATES[state].words
}
