import { authorize, type Actor } from '../access.ts'
import { atomic, type Db } from '../db.ts'
import { Refusal } from '../refusal.ts'
import { getTicket } from './store.ts'
import { NEXT, type TicketState } from './ticket.ts'

export function moveTicket(db: Db, actor: Actor, id: number, state: TicketState): void {
	authorize(actor, 'ticket.move')
	atomic(db, () => {
		const ticket = getTicket(db, actor.shop, id)
		if (!NEXT[ticket.state].includes(state)) throw new Refusal('conflict', 'The ticket cannot move to that state.')
		db.prepare('UPDATE tickets SET state = ? WHERE id = ?').run(state, id)
	})
}
