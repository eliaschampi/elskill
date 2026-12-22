import { authorize, type Actor } from '../access.ts'
import type { Db } from '../db.ts'
import type { TicketState } from './ticket.ts'
import { inWords } from './wording.ts'

type Column = { title: string; tickets: number[] }

const COLUMNS: readonly TicketState[] = ['received', 'in_repair', 'ready']

/** The wall screen: every bicycle still in the shop, by state. */
export function board(db: Db, actor: Actor): Column[] {
	authorize(actor, 'ticket.read')
	const tickets = db.prepare('SELECT id FROM tickets WHERE shop = ? AND state = ? ORDER BY opened_at, id')
	return COLUMNS.map((state) => ({ title: inWords(state), tickets: tickets.all(actor.shop, state).map((row) => Number(row.id)) }))
}
