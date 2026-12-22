import { authorize, type Actor } from '../access.ts'
import type { Db } from '../db.ts'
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
		...rows.map((row) => [Number(row.id), String(row.opened_at).slice(0, 10), String(row.name), stateLabel(String(row.state))]),
	])
}

function stateLabel(state: string): string {
	if (state === 'received') return 'Received'
	if (state === 'in_repair') return 'In repair'
	if (state === 'ready') return 'Ready to collect'
	return 'Collected'
}
