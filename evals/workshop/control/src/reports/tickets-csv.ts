import { authorize, type Actor } from '../access.ts'
import type { Db } from '../db.ts'
import type { TicketState } from '../tickets/ticket.ts'
import { inWords } from '../tickets/wording.ts'
import { toCsv } from './csv.ts'

export function ticketsCsv(db: Db, actor: Actor): string {
	authorize(actor, 'report.read')
	const rows = db
		.prepare(
			`SELECT t.id, t.opened_at, t.state, c.name
			FROM tickets t JOIN customers c ON c.id = t.customer_id
			WHERE t.shop = ? ORDER BY t.id`,
		)
		.all(actor.shop)
	return toCsv([
		['Ticket', 'Opened', 'Customer', 'State'],
		...rows.map((row) => [Number(row.id), String(row.opened_at).slice(0, 10), String(row.name), inWords(row.state as TicketState)]),
	])
}
