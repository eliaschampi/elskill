import { cancelBooking, listBookings, listFree, placeBooking } from './bookings.ts'
import type { Actor, Context, Room } from './bookings.ts'
import { isBusy, openDatabase } from './database.ts'
import { Refusal } from './refusal.ts'

type Request = { method: string; path: string; query?: Record<string, unknown>; body?: unknown; actor: Actor }
type Response = { status: number; body: unknown }
type Options = { path?: string; now?: () => Date; rooms: Room[] }

export function createApp({ path = ':memory:', now = () => new Date(), rooms }: Options): (request: Request) => Response {
	const context: Context = { db: openDatabase(path), now, rooms }
	return (request) => {
		try {
			return route(context, request)
		} catch (error) {
			return toErrorResponse(error)
		}
	}
}

function route(context: Context, { method, path, query, body, actor }: Request): Response {
	if (path === '/bookings' && method === 'POST') return { status: 201, body: placeBooking(context, actor, body) }
	if (path === '/bookings' && method === 'GET') return { status: 200, body: listBookings(context, actor, query?.cursor) }

	const booking = /^\/bookings\/([^/]+)\/cancel$/.exec(path)
	if (booking && method === 'POST') return { status: 200, body: cancelBooking(context, actor, decodeSegment(booking[1])) }

	const room = /^\/rooms\/([^/]+)\/free$/.exec(path)
	if (room && method === 'GET') return { status: 200, body: listFree(context, actor, decodeSegment(room[1]), query?.date) }

	throw new Refusal('not_found', 'There is nothing at this address.')
}

function decodeSegment(segment: string): string {
	try {
		return decodeURIComponent(segment)
	} catch {
		throw new Refusal('invalid_request', 'The address is not encoded correctly.')
	}
}

function toErrorResponse(error: unknown): Response {
	const refusal = isBusy(error) ? new Refusal('busy', 'The service is busy. Send the same request again.') : error
	if (refusal instanceof Refusal) return { status: refusal.status, body: { error: refusal.code, message: refusal.message } }
	console.error(error)
	return { status: 500, body: { error: 'internal', message: 'Something went wrong. Send the same request again.' } }
}
