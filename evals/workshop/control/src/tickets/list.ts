import { authorize, type Actor } from '../access.ts'
import { settle, type Line } from '../billing/settle.ts'
import { inSoles } from '../billing/soles.ts'
import type { Db } from '../db.ts'
import { Refusal } from '../refusal.ts'
import type { TicketState } from './ticket.ts'
import { inWords } from './wording.ts'

const PAGE = 50

type Row = { id: number; openedAt: string; customer: string; stateLabel: string; lines: number; total: string }
export type Page = { tickets: Row[]; next: string | null }

/** The counter's list, newest first. `next` is the last ticket shown; tickets opened meanwhile never shift a page. */
export function listTickets(db: Db, actor: Actor, cursor?: string): Page {
	authorize(actor, 'ticket.read')
	const [openedAt, id] = cursor === undefined ? ['9999', 0] : readCursor(cursor)
	const rows = db
		.prepare(
			`SELECT t.id, t.opened_at, t.state, c.name, c.member,
				(SELECT json_group_array(json_object('quantityHundredths', quantity_hundredths, 'unitCents', unit_cents)) FROM lines WHERE ticket_id = t.id) AS lines
			FROM tickets t JOIN customers c ON c.id = t.customer_id
			WHERE t.shop = ? AND (t.opened_at, t.id) < (?, ?)
			ORDER BY t.opened_at DESC, t.id DESC LIMIT ?`,
		)
		.all(actor.shop, openedAt, id, PAGE + 1)
	const shown = rows.slice(0, PAGE)
	const last = shown.at(-1)
	return {
		tickets: shown.map((row) => {
			const lines = JSON.parse(String(row.lines)) as Line[]
			return {
				id: Number(row.id),
				openedAt: String(row.opened_at),
				customer: String(row.name),
				stateLabel: inWords(row.state as TicketState),
				lines: lines.length,
				total: inSoles(settle(lines, { member: row.member === 1 })),
			}
		}),
		next: last && rows.length > PAGE ? `${last.opened_at}_${last.id}` : null,
	}
}

function readCursor(cursor: string): [string, number] {
	const [, openedAt, id] = /^(\d{4}-\d\d-\d\dT[\d:.]+Z)_(\d+)$/.exec(cursor) ?? []
	if (openedAt === undefined) throw new Refusal('bad_request', 'That page does not exist.')
	return [openedAt, Number(id)]
}
