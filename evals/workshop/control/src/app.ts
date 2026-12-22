import { authorize, type Actor } from './access.ts'
import { charge } from './billing/charges.ts'
import { inSoles } from './billing/soles.ts'
import type { Db } from './db.ts'
import { getCustomer } from './people/customer.ts'
import { Refusal } from './refusal.ts'
import { summary } from './reports/summary.ts'
import { ticketsCsv } from './reports/tickets-csv.ts'
import { board } from './tickets/board.ts'
import { listTickets } from './tickets/list.ts'
import { moveTicket } from './tickets/move.ts'
import { pickup } from './tickets/pickup.ts'
import { getTicket, linesOf, totalOf } from './tickets/store.ts'
import type { TicketState } from './tickets/ticket.ts'
import { inWords } from './tickets/wording.ts'

export type Request = {
	method: 'GET' | 'POST'
	path: string
	query?: Record<string, string>
	body?: Record<string, unknown>
	actor: Actor
}
export type Response = { status: number; body: unknown }

/** The only way in: the counter screen, the wall screen and the tests all call the returned function. */
export function createApp(db: Db): (request: Request) => Response {
	return (request) => {
		try {
			return route(db, request)
		} catch (error) {
			if (error instanceof Refusal) return { status: error.status, body: { error: error.code, message: error.message } }
			console.error(error)
			return { status: 500, body: { error: 'unexpected', message: 'Something went wrong.' } }
		}
	}
}

function route(db: Db, { method, path, query = {}, body = {}, actor }: Request): Response {
	const [resource, id, action] = path.split('/').filter(Boolean)
	const call = `${method} /${resource}${id === undefined ? '' : '/:id'}${action === undefined ? '' : `/${action}`}`

	switch (call) {
		case 'GET /board':
			return { status: 200, body: { columns: board(db, actor) } }
		case 'GET /summary':
			return { status: 200, body: summary(db, actor) }
		case 'GET /export':
			return { status: 200, body: ticketsCsv(db, actor) }
		case 'GET /tickets':
			return { status: 200, body: listTickets(db, actor, query.cursor) }
		case 'GET /tickets/:id':
			return { status: 200, body: ticketView(db, actor, Number(id)) }
		case 'GET /tickets/:id/pickup':
			return { status: 200, body: pickup(db, actor, Number(id)) }
		case 'POST /tickets/:id/state':
			moveTicket(db, actor, Number(id), body.state as TicketState)
			return { status: 200, body: ticketView(db, actor, Number(id)) }
		case 'POST /tickets/:id/charges':
			return { status: 201, body: charge(db, actor, { ticketId: Number(id), amountCents: Number(body.amountCents), requestKey: String(body.requestKey ?? '') }) }
		default:
			throw new Refusal('not_found', 'There is nothing here.')
	}
}

function ticketView(db: Db, actor: Actor, id: number) {
	authorize(actor, 'ticket.read')
	const ticket = getTicket(db, actor.shop, id)
	const total = totalOf(db, ticket)
	return {
		id: ticket.id,
		state: ticket.state,
		stateLabel: inWords(ticket.state),
		openedAt: ticket.openedAt,
		customer: getCustomer(db, actor.shop, ticket.customerId).name,
		lines: linesOf(db, id),
		totalCents: total,
		total: inSoles(total),
	}
}
