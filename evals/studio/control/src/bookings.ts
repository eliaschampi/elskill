import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { writeAtomically } from './database.ts'
import { Refusal } from './refusal.ts'
import { freeGaps, MAX_MINUTES, MINUTE_MS, parseBookingPeriod, parseOpeningHours, priceCents, refundCents } from './schedule.ts'
import type { Period } from './schedule.ts'

export type Actor = { id: string; studio: string; role: 'member' | 'desk' }
export type Room = { id: string; studio: string }
export type Context = { db: DatabaseSync; now: () => Date; rooms: Room[] }

type BookingRow = {
	id: string
	room: string
	starts_at_ms: number
	ends_at_ms: number
	price_cents: number
	refund_cents: number | null
}
const COLUMNS = 'id, room, starts_at_ms, ends_at_ms, price_cents, refund_cents'

const PAGE_SIZE = 50
const REQUEST_KEY_MAX_LENGTH = 200

export function placeBooking({ db, now, rooms }: Context, actor: Actor, body: unknown) {
	const { room, period, requestKey } = parseBookingRequest(body)
	return writeAtomically(db, () => {
		// A repeat gets its first answer, even once the start has passed. Its own booking must not refuse it.
		const earlier = db
			.prepare(`SELECT ${COLUMNS} FROM bookings WHERE studio = ? AND booked_by = ? AND request_key = ?`)
			.get(actor.studio, actor.id, requestKey) as BookingRow | undefined
		if (earlier) {
			const isSameRequest = earlier.room === room && earlier.starts_at_ms === period.fromMs && earlier.ends_at_ms === period.untilMs
			if (!isSameRequest) throw new Refusal('request_key_reused', 'This requestKey belongs to a different booking request.')
			return toBooking(earlier)
		}

		requireRoom(rooms, actor, room)
		if (period.fromMs <= now().getTime()) throw new Refusal('not_in_future', 'A booking must start in the future.')
		if (takenPeriods(db, actor.studio, room, period).length > 0) {
			throw new Refusal('room_taken', 'The room is already booked at that time.')
		}
		const placed = db
			.prepare(
				`INSERT INTO bookings (id, studio, room, booked_by, request_key, starts_at_ms, ends_at_ms, price_cents)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING ${COLUMNS}`,
			)
			.get(randomUUID(), actor.studio, room, actor.id, requestKey, period.fromMs, period.untilMs, priceCents(period))
		return toBooking(placed as BookingRow)
	})
}

export function cancelBooking({ db, now }: Context, actor: Actor, id: string) {
	const scope = visibleTo(actor)
	return writeAtomically(db, () => {
		const booking = db.prepare(`SELECT ${COLUMNS} FROM bookings WHERE id = ? AND ${scope.sql}`).get(id, ...scope.values) as
			| BookingRow
			| undefined
		if (!booking) throw new Refusal('not_found', 'There is no such booking.')
		// A phone that lost the first answer asks again and must hear the same refund.
		if (booking.refund_cents !== null) return { refundCents: booking.refund_cents }

		const nowMs = now().getTime()
		const refund = refundCents(booking.price_cents, booking.starts_at_ms, nowMs)
		db.prepare('UPDATE bookings SET cancelled_at_ms = ?, refund_cents = ? WHERE id = ?').run(nowMs, refund, id)
		return { refundCents: refund }
	})
}

export function listFree({ db, rooms }: Context, actor: Actor, room: string, date: unknown) {
	requireRoom(rooms, actor, room)
	const open = parseOpeningHours(date)
	return { free: freeGaps(open, takenPeriods(db, actor.studio, room, open)).map(toWire) }
}

/** `nextCursor` goes back as the `cursor` of the next request, and is null on the last page. */
export function listBookings({ db }: Context, actor: Actor, cursor: unknown) {
	const scope = visibleTo(actor)
	const after = cursor === undefined ? undefined : parseCursor(cursor)
	const rows = db
		.prepare(
			`SELECT ${COLUMNS} FROM bookings
			WHERE ${scope.sql} AND cancelled_at_ms IS NULL ${after ? 'AND (starts_at_ms, id) < (?, ?)' : ''}
			ORDER BY starts_at_ms DESC, id DESC LIMIT ?`,
		)
		.all(...scope.values, ...(after ?? []), PAGE_SIZE + 1) as BookingRow[]
	const page = rows.slice(0, PAGE_SIZE)
	const last = page.at(-1)
	return {
		bookings: page.map(toBooking),
		nextCursor: last && rows.length > PAGE_SIZE ? `${last.starts_at_ms}.${last.id}` : null,
	}
}

/** The one rule for whose bookings someone sees and cancels. Any other is not found, so its existence stays private. */
function visibleTo(actor: Actor): { sql: string; values: string[] } {
	return actor.role === 'desk'
		? { sql: 'studio = ?', values: [actor.studio] }
		: { sql: 'studio = ? AND booked_by = ?', values: [actor.studio, actor.id] }
}

function requireRoom(rooms: Room[], actor: Actor, id: string): void {
	if (!rooms.some((room) => room.id === id && room.studio === actor.studio)) {
		throw new Refusal('not_found', 'There is no such room in your studio.')
	}
}

function takenPeriods(db: DatabaseSync, studio: string, room: string, { fromMs, untilMs }: Period): Period[] {
	// No booking is longer than MAX_MINUTES, so the index can skip everything that started earlier.
	const rows = db
		.prepare(
			`SELECT ${COLUMNS} FROM bookings
			WHERE studio = ? AND room = ? AND cancelled_at_ms IS NULL
				AND starts_at_ms > ? AND starts_at_ms < ? AND ends_at_ms > ?
			ORDER BY starts_at_ms`,
		)
		.all(studio, room, fromMs - MAX_MINUTES * MINUTE_MS, untilMs, fromMs) as BookingRow[]
	return rows.map(toPeriod)
}

function parseBookingRequest(body: unknown): { room: string; period: Period; requestKey: string } {
	if (typeof body !== 'object' || body === null) throw new Refusal('invalid_request', 'The body must be an object.')
	const { room, from, minutes, requestKey } = body as Record<string, unknown>
	if (typeof room !== 'string') throw new Refusal('invalid_request', 'room must be the id of a room.')
	if (typeof requestKey !== 'string' || requestKey === '' || requestKey.length > REQUEST_KEY_MAX_LENGTH) {
		throw new Refusal('invalid_request', `requestKey must be a text of 1 to ${REQUEST_KEY_MAX_LENGTH} characters.`)
	}
	return { room, period: parseBookingPeriod(from, minutes), requestKey }
}

function parseCursor(cursor: unknown): [startsAtMs: number, id: string] {
	const match = typeof cursor === 'string' && /^(\d{1,16})\.([0-9a-f-]{36})$/.exec(cursor)
	if (!match) throw new Refusal('invalid_request', 'cursor must be the nextCursor of an earlier page.')
	return [Number(match[1]), match[2]]
}

function toPeriod(row: BookingRow): Period {
	return { fromMs: row.starts_at_ms, untilMs: row.ends_at_ms }
}

function toWire({ fromMs, untilMs }: Period) {
	return { from: new Date(fromMs).toISOString(), until: new Date(untilMs).toISOString() }
}

function toBooking(row: BookingRow) {
	return { id: row.id, room: row.room, ...toWire(toPeriod(row)), priceCents: row.price_cents }
}
