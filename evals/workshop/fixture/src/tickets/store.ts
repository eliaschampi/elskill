import { settle, type Line } from '../billing/settle.ts'
import type { Db } from '../db.ts'
import { getCustomer } from '../people/customer.ts'
import { Refusal } from '../refusal.ts'
import type { Ticket, TicketState } from './ticket.ts'

export function getTicket(db: Db, shop: string, id: number): Ticket {
	const row = db.prepare('SELECT id, shop, customer_id, state, opened_at FROM tickets WHERE shop = ? AND id = ?').get(shop, id)
	if (!row) throw new Refusal('not_found', 'Ticket not found.')
	return {
		id: Number(row.id),
		shop: String(row.shop),
		customerId: Number(row.customer_id),
		state: row.state as TicketState,
		openedAt: String(row.opened_at),
	}
}

export function linesOf(db: Db, ticketId: number): Line[] {
	return db
		.prepare('SELECT what, quantity_hundredths, unit_cents FROM lines WHERE ticket_id = ? ORDER BY id')
		.all(ticketId)
		.map((row) => ({ what: String(row.what), quantityHundredths: Number(row.quantity_hundredths), unitCents: Number(row.unit_cents) }))
}

export function totalOf(db: Db, ticket: Ticket): number {
	return settle(linesOf(db, ticket.id), getCustomer(db, ticket.shop, ticket.customerId))
}
