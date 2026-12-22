import { authorize, type Actor } from '../access.ts'
import type { Db } from '../db.ts'

export type Summary = { unfinished: number; ready: number; collected: number }

/** How many tickets still need work, wait for their owner, or have left. */
export function summary(db: Db, actor: Actor): Summary {
	authorize(actor, 'report.read')
	const row = db
		.prepare(
			`SELECT
				COUNT(*) FILTER (WHERE state IN ('received', 'in_repair')) AS unfinished,
				COUNT(*) FILTER (WHERE state = 'ready') AS ready,
				COUNT(*) FILTER (WHERE state = 'collected') AS collected
			FROM tickets WHERE shop = ?`,
		)
		.get(actor.shop)
	return { unfinished: Number(row?.unfinished), ready: Number(row?.ready), collected: Number(row?.collected) }
}
