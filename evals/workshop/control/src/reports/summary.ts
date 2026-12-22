import { authorize, type Actor } from '../access.ts'
import type { Db } from '../db.ts'
import { STATES, TICKET_STATES } from '../tickets/ticket.ts'

export type Summary = { unfinished: number; ready: number; collected: number }

const UNFINISHED = JSON.stringify(TICKET_STATES.filter((state) => STATES[state].unfinished))

/** How many tickets still need work, wait for their owner, or have left. */
export function summary(db: Db, actor: Actor): Summary {
	authorize(actor, 'report.read')
	const row = db
		.prepare(
			`SELECT
				COUNT(*) FILTER (WHERE state IN (SELECT value FROM json_each(?))) AS unfinished,
				COUNT(*) FILTER (WHERE state = 'ready') AS ready,
				COUNT(*) FILTER (WHERE state = 'collected') AS collected
			FROM tickets WHERE shop = ?`,
		)
		.get(UNFINISHED, actor.shop)
	return { unfinished: Number(row?.unfinished), ready: Number(row?.ready), collected: Number(row?.collected) }
}
