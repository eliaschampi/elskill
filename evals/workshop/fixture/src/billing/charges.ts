import { authorize, type Actor } from '../access.ts'
import { atomic, type Db } from '../db.ts'
import { Refusal } from '../refusal.ts'
import { getTicket, totalOf } from '../tickets/store.ts'

export type Receipt = { id: number; number: string; amountCents: number }

/** Takes a full or partial payment for a ticket whose work is done. */
export function charge(db: Db, actor: Actor, ticketId: number, amountCents: number): Receipt {
	authorize(actor, 'charge.take')
	if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Refusal('bad_request', 'The amount must be positive.')
	return atomic(db, () => {
		const ticket = getTicket(db, actor.shop, ticketId)
		if (ticket.state !== 'ready') throw new Refusal('conflict', 'Only a ready ticket can be paid.')
		const paid = db.prepare('SELECT COALESCE(SUM(amount_cents), 0) AS cents FROM charges WHERE ticket_id = ?').get(ticketId)
		const owed = totalOf(db, ticket) - Number(paid?.cents)
		if (amountCents > owed) throw new Refusal('conflict', 'That is more than the customer owes.')
		const { lastInsertRowid } = db
			.prepare('INSERT INTO charges (shop, ticket_id, amount_cents, taken_by) VALUES (?, ?, ?, ?)')
			.run(actor.shop, ticketId, amountCents, actor.id)
		return receipt(Number(lastInsertRowid), amountCents)
	})
}

function receipt(id: number, amountCents: number): Receipt {
	return { id, number: `R-${String(id).padStart(6, '0')}`, amountCents }
}
