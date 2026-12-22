export type TicketState = 'received' | 'in_repair' | 'ready' | 'collected'

export type Ticket = { id: number; shop: string; customerId: number; state: TicketState; openedAt: string }

/** The states a ticket can move to from each state. */
export const NEXT: Record<TicketState, readonly TicketState[]> = {
	received: ['in_repair'],
	in_repair: ['ready'],
	ready: ['in_repair', 'collected'],
	collected: [],
}
