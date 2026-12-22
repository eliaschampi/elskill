import { authorize, type Actor } from '../access.ts'
import { atomic, type Db } from '../db.ts'
import { Refusal } from '../refusal.ts'
import { getTicket, totalOf } from '../tickets/store.ts'
import type { Ticket } from '../tickets/ticket.ts'

export type Receipt = { id: number; number: string; amountCents: number }
export type Charge = { ticketId: number; amountCents: number; requestKey: string }

/**
 * Takes a full or partial payment for a ticket whose work is done. The till repeats `requestKey` when it
 * did not see the answer, so a known key returns its receipt before today's balance or state can refuse it.
 */
export function charge(db: Db, actor: Actor, { ticketId, amountCents, requestKey }: Charge): Receipt {
	authorize(actor, 'charge.take')
	if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Refusal('bad_request', 'The amount must be positive.')
	if (!requestKey) throw new Refusal('bad_request', 'The request needs a key.')
	return atomic(db, () => {
		const taken = db.prepare('SELECT id, ticket_id, amount_cents FROM charges WHERE shop = ? AND request_key = ?').get(actor.shop, requestKey)
		if (taken) {
			if (taken.ticket_id !== ticketId || taken.amount_cents !== amountCents)
				throw new Refusal('conflict', 'This key already took a different payment.')
			return receipt(Number(taken.id), amountCents)
		}
		const ticket = getTicket(db, actor.shop, ticketId)
		if (ticket.state !== 'ready') throw new Refusal('conflict', 'Only a ready ticket can be paid.')
		if (amountCents > owedOn(db, ticket)) throw new Refusal('conflict', 'That is more than the customer owes.')
		const { lastInsertRowid } = db
			.prepare('INSERT INTO charges (shop, ticket_id, amount_cents, taken_by, request_key) VALUES (?, ?, ?, ?, ?)')
			.run(actor.shop, ticketId, amountCents, actor.id, requestKey)
		return receipt(Number(lastInsertRowid), amountCents)
	})
}

/** What is left to pay on a ticket, in cents. */
export function owedOn(db: Db, ticket: Ticket): number {
	const paid = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS cents FROM charges WHERE ticket_id = ?').get(ticket.id)
	return totalOf(db, ticket) - Number(paid?.cents)
}

function receipt(id: number, amountCents: number): Receipt {
	return { id, number: `R-${String(id).padStart(6, '0')}`, amountCents }
}
