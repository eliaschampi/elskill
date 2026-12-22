import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { Worker } from 'node:worker_threads'
import { createApp } from './app.ts'
import type { Actor } from './bookings.ts'

const rooms = [
	{ id: 'red', studio: 'centro' },
	{ id: 'blue', studio: 'centro' },
	{ id: 'green', studio: 'norte' },
]
const ana: Actor = { id: 'ana', studio: 'centro', role: 'member' }
const luis: Actor = { id: 'luis', studio: 'centro', role: 'member' }
const desk: Actor = { id: 'desk-1', studio: 'centro', role: 'desk' }
const otherDesk: Actor = { id: 'desk-2', studio: 'norte', role: 'desk' }

const NOW = '2027-01-10T10:00:00.000Z'
const START = '2027-01-15T18:00:00.000Z' // 19:00 in Madrid

type Answer = { status: number; body: any }

function setup(nowIso = NOW) {
	const clock = { nowIso }
	const app = createApp({ now: () => new Date(clock.nowIso), rooms })
	let keys = 0
	const send = (actor: Actor, method: string, path: string, rest = {}): Answer => app({ method, path, actor, ...rest })
	return {
		clock,
		send,
		book: (actor: Actor, change = {}) =>
			send(actor, 'POST', '/bookings', { body: { room: 'red', from: START, minutes: 60, requestKey: `key-${++keys}`, ...change } }),
		cancel: (actor: Actor, id: string) => send(actor, 'POST', `/bookings/${id}/cancel`),
		free: (actor: Actor, room: string, date?: unknown) => send(actor, 'GET', `/rooms/${room}/free`, { query: { date } }),
		list: (actor: Actor, cursor?: unknown) => send(actor, 'GET', '/bookings', { query: { cursor } }),
	}
}

function assertRefused(answer: Answer, status: number, error: string) {
	assert.deepEqual([answer.status, answer.body.error], [status, error])
	assert.deepEqual(Object.keys(answer.body), ['error', 'message'])
}

test('a booking answers with its period and price', () => {
	const { status, body } = setup().book(ana, { minutes: 90 })
	assert.equal(status, 201)
	assert.equal(typeof body.id, 'string')
	assert.deepEqual(body, { id: body.id, room: 'red', from: START, until: '2027-01-15T19:30:00.000Z', priceCents: 2175 })
})

test('opening hours follow the Madrid clock in winter, in summer and on the days it changes', () => {
	const cases: [from: string, minutes: number, status: number][] = [
		['2027-01-15T08:00:00.000Z', 60, 201],
		['2027-01-15T07:30:00.000Z', 60, 400],
		['2027-01-15T21:00:00.000Z', 60, 201],
		['2027-01-15T21:30:00.000Z', 60, 400],
		['2027-01-15T23:00:00.000Z', 60, 400],
		['2027-07-15T07:00:00.000Z', 60, 201],
		['2027-07-15T06:30:00.000Z', 60, 400],
		['2027-07-15T20:00:00.000Z', 60, 201],
		['2027-07-15T20:00:00.000Z', 90, 400],
		['2027-03-28T07:00:00.000Z', 60, 201],
		['2027-10-31T07:00:00.000Z', 60, 400],
		['2027-10-31T08:00:00.000Z', 60, 201],
	]
	for (const [from, minutes, status] of cases) {
		assert.equal(setup().book(ana, { from, minutes }).status, status, `${from} for ${minutes}`)
	}
})

test('the length goes from 60 to 240 minutes in steps of 30', () => {
	const { book } = setup()
	for (const minutes of [30, 59, 75, 270, 60.5, '60', null, NaN]) assertRefused(book(ana, { minutes }), 400, 'invalid_request')
	assert.equal(book(ana, { minutes: 240, from: '2027-01-15T09:00:00.000Z' }).body.priceCents, 5800)
})

test('malformed bookings are refused', () => {
	const { book, send } = setup()
	const malformedTimes = [
		'2027-01-15T18:15:00.000Z',
		'2027-01-15T18:00:00.001Z',
		'2027-01-15T19:00:00+01:00',
		'2027-02-30T18:00:00.000Z',
		'2027-01-15',
		5,
		null,
	]
	for (const from of malformedTimes) assertRefused(book(ana, { from }), 400, 'invalid_request')
	for (const requestKey of [undefined, '', 7, 'k'.repeat(201)]) assertRefused(book(ana, { requestKey }), 400, 'invalid_request')
	assertRefused(book(ana, { room: ['red'] }), 400, 'invalid_request')
	for (const body of [undefined, null, 'red']) assertRefused(send(ana, 'POST', '/bookings', { body }), 400, 'invalid_request')
})

test('a booking starts strictly in the future', () => {
	const { book, clock } = setup(START)
	assertRefused(book(ana), 400, 'not_in_future')
	clock.nowIso = '2027-01-15T17:59:59.999Z'
	assert.equal(book(ana).status, 201)
})

test('a room has one booking at a time and the next can start when it ends', () => {
	const { book } = setup()
	assert.equal(book(ana, { from: '2027-01-15T12:00:00.000Z', minutes: 240 }).status, 201)
	const overlapping: [from: string, minutes: number][] = [
		['2027-01-15T12:00:00.000Z', 240],
		['2027-01-15T11:30:00.000Z', 60],
		['2027-01-15T15:30:00.000Z', 60],
		['2027-01-15T13:00:00.000Z', 60],
	]
	for (const [from, minutes] of overlapping) assertRefused(book(luis, { from, minutes }), 409, 'room_taken')
	assert.equal(book(luis, { from: '2027-01-15T11:00:00.000Z' }).status, 201)
	assert.equal(book(luis, { from: '2027-01-15T16:00:00.000Z' }).status, 201)
	assert.equal(book(luis, { room: 'blue', from: '2027-01-15T12:00:00.000Z' }).status, 201)
	// This one would enclose the booking at 11:00.
	assertRefused(book(luis, { from: '2027-01-15T10:00:00.000Z', minutes: 120 }), 409, 'room_taken')
})

test('a repeated request gets the first answer, even after a cancellation and after the start', () => {
	const { book, cancel, list, clock } = setup()
	const first = book(ana, { requestKey: 'k' })
	assert.deepEqual(book(ana, { requestKey: 'k' }), first)
	assert.deepEqual(list(ana).body.bookings, [first.body])
	cancel(ana, first.body.id)
	clock.nowIso = '2027-01-16T10:00:00.000Z'
	assert.deepEqual(book(ana, { requestKey: 'k' }), first)
	assert.deepEqual(list(ana).body.bookings, [])
})

test('a request key belongs to one person and one request, and a refusal does not use it up', () => {
	const { book, cancel } = setup()
	const first = book(ana, { requestKey: 'k' })
	for (const change of [{ room: 'blue' }, { minutes: 90 }, { from: '2027-01-15T19:00:00.000Z' }]) {
		assertRefused(book(ana, { requestKey: 'k', ...change }), 409, 'request_key_reused')
	}
	assertRefused(book(luis, { requestKey: 'k' }), 409, 'room_taken')
	cancel(ana, first.body.id)
	const second = book(luis, { requestKey: 'k' })
	assert.equal(second.status, 201)
	assert.notEqual(second.body.id, first.body.id)
})

test('the refund is complete up to 24 hours before and half, rounded up, after that', () => {
	const cases: [nowIso: string, minutes: number, refundCents: number][] = [
		['2027-01-14T18:00:00.000Z', 90, 2175],
		['2027-01-14T18:00:00.001Z', 90, 1088],
		['2027-01-15T17:59:59.999Z', 60, 725],
	]
	for (const [nowIso, minutes, refundCents] of cases) {
		const { book, cancel, clock } = setup()
		const { id } = book(ana, { minutes }).body
		clock.nowIso = nowIso
		assert.deepEqual(cancel(ana, id), { status: 200, body: { refundCents } })
	}
})

test('a started booking cannot be cancelled', () => {
	const { book, cancel, list, clock } = setup()
	const { id } = book(ana).body
	clock.nowIso = START
	assertRefused(cancel(ana, id), 409, 'already_started')
	assertRefused(cancel(desk, id), 409, 'already_started')
	assert.equal(list(ana).body.bookings.length, 1)
})

test('a repeated cancellation keeps the first refund and leaves the next booking alone', () => {
	const { book, cancel, list, clock } = setup()
	const { id } = book(ana).body
	assert.equal(cancel(ana, id).body.refundCents, 1450)
	const next = book(luis)
	assert.equal(next.status, 201)
	for (const nowIso of ['2027-01-15T12:00:00.000Z', '2027-01-15T20:00:00.000Z']) {
		clock.nowIso = nowIso
		assert.deepEqual(cancel(ana, id), { status: 200, body: { refundCents: 1450 } })
	}
	assert.deepEqual(list(desk).body.bookings, [next.body])
})

test('members reach their own bookings, the desk its studio, and nobody another studio', () => {
	const { book, cancel, free, list } = setup()
	const { body: anas } = book(ana, { from: '2027-01-15T19:00:00.000Z' })
	const { body: luiss } = book(luis, { room: 'blue' })
	for (const actor of [luis, otherDesk, { ...ana, studio: 'norte' }]) assertRefused(cancel(actor, anas.id), 404, 'not_found')
	assertRefused(cancel(desk, 'missing'), 404, 'not_found')
	assert.deepEqual(list(ana).body.bookings, [anas])
	assert.deepEqual(list(luis).body.bookings, [luiss])
	assert.deepEqual(list(desk).body.bookings, [anas, luiss])
	assert.deepEqual(list(otherDesk).body.bookings, [])
	assertRefused(book(ana, { room: 'green' }), 404, 'not_found')
	assertRefused(free(ana, 'green', '2027-01-15'), 404, 'not_found')
	assert.equal(cancel(desk, anas.id).status, 200)
})

test('free gaps of an hour or more cover the opening hours in Madrid', () => {
	const { book, cancel, free } = setup()
	assert.deepEqual(free(ana, 'red', '2027-07-15'), {
		status: 200,
		body: { free: [{ from: '2027-07-15T07:00:00.000Z', until: '2027-07-15T21:00:00.000Z' }] },
	})
	book(ana, { from: '2027-01-15T08:00:00.000Z' }) // from opening
	const { id } = book(luis, { from: '2027-01-15T09:30:00.000Z' }).body // leaves half an hour before it
	book(ana, { from: '2027-01-15T11:30:00.000Z', minutes: 240 }) // leaves exactly an hour before it
	book(ana, { from: '2027-01-15T20:00:00.000Z', minutes: 120 }) // to closing
	book(ana, { from: '2027-01-16T08:00:00.000Z' })
	const evening = { from: '2027-01-15T15:30:00.000Z', until: '2027-01-15T20:00:00.000Z' }
	assert.deepEqual(free(ana, 'red', '2027-01-15').body.free, [
		{ from: '2027-01-15T10:30:00.000Z', until: '2027-01-15T11:30:00.000Z' },
		evening,
	])
	cancel(luis, id)
	assert.deepEqual(free(ana, 'red', '2027-01-15').body.free, [
		{ from: '2027-01-15T09:00:00.000Z', until: '2027-01-15T11:30:00.000Z' },
		evening,
	])
	for (const date of [undefined, '', '2027-02-29', '2027-13-01', '15-01-2027', ['2027-01-15']]) {
		assertRefused(free(ana, 'red', date), 400, 'invalid_request')
	}
})

/** Hourly slots that fill whole winter days, from 11 January 2027. */
function hourlySlots(count: number): string[] {
	return Array.from({ length: count }, (_, index) => new Date(Date.UTC(2027, 0, 11 + Math.floor(index / 14), 8 + (index % 14))).toISOString())
}

test('pages of 50 go from the latest start, through ties and changes, without gaps or repeats', () => {
	const { book, cancel, list } = setup()
	// 51 starts in two rooms, less one: row 50 and row 51 of the first page share a start.
	const placed = hourlySlots(51).flatMap((from) => ['red', 'blue'].map((room) => book(ana, { room, from }).body))
	cancel(ana, placed.pop().id)
	const first = list(desk).body
	assert.equal(first.bookings.length, 50)
	assert.equal(first.bookings[49].from, placed[50].from)
	cancel(ana, first.bookings[0].id)
	book(ana, { from: '2027-02-01T10:00:00.000Z' })
	const second = list(desk, first.nextCursor).body
	const third = list(desk, second.nextCursor).body
	assert.deepEqual([second.bookings.length, third.bookings.length, third.nextCursor], [50, 1, null])
	const seen = [...first.bookings, ...second.bookings, ...third.bookings]
	assert.deepEqual(new Set(seen.map(({ id }) => id)), new Set(placed.map(({ id }) => id)))
	assert.deepEqual(seen.map(({ from }) => from), placed.map(({ from }) => from).reverse())
	for (const cursor of ['', 'x', `${first.nextCursor}0`, 5]) assertRefused(list(desk, cursor), 400, 'invalid_request')
})

test('exactly 50 bookings fill one page with no next', () => {
	const { book, list } = setup()
	for (const from of hourlySlots(50)) assert.equal(book(ana, { from }).status, 201)
	const { bookings, nextCursor } = list(ana).body
	assert.deepEqual([bookings.length, nextCursor], [50, null])
})

test('unknown addresses and methods are not found', () => {
	const { send } = setup()
	assertRefused(send(ana, 'DELETE', '/bookings'), 404, 'not_found')
	assertRefused(send(ana, 'GET', '/nothing'), 404, 'not_found')
	assertRefused(send(ana, 'GET', '/rooms/%E0/free'), 400, 'invalid_request')
})

function temporaryFile(t: TestContext): string {
	const folder = mkdtempSync(join(tmpdir(), 'studio-'))
	t.after(() => rmSync(folder, { recursive: true }))
	return join(folder, 'bookings.db')
}

const bookRequest = (actor: Actor, from: string, requestKey: string) => ({
	method: 'POST',
	path: '/bookings',
	actor,
	body: { room: 'red', from, minutes: 60, requestKey },
})

async function startRival(path: string, requests: object[]) {
	const finished = new Int32Array(new SharedArrayBuffer(4))
	const worker = new Worker(new URL('../fixtures/rival.ts', import.meta.url), {
		workerData: { path, nowIso: NOW, rooms, requests, finished },
	})
	await once(worker, 'message')
	const answers: Promise<Answer[]> = once(worker, 'message').then(([responses]) => responses)
	return { finished, answers, go: () => worker.postMessage('go') }
}

test('a rival that arrives while a booking is being decided waits and then finds the room taken', async (t) => {
	const path = temporaryFile(t)
	const rival = await startRival(path, [bookRequest(luis, START, 'rival')])
	let rivalWaited = false
	const app = createApp({
		path,
		rooms,
		now: () => {
			// The clock is read inside the transaction. Hold it open and give the rival time to slip in.
			rival.go()
			rivalWaited = Atomics.wait(rival.finished, 0, 0, 500) === 'timed-out'
			return new Date(NOW)
		},
	})
	assert.equal(app(bookRequest(ana, START, 'mine')).status, 201)
	assert.ok(rivalWaited)
	assertRefused((await rival.answers)[0], 409, 'room_taken')
})

test('connections that open one new file together and race never share a slot or repeat a key', async (t) => {
	const path = temporaryFile(t)
	const slots = hourlySlots(28)
	const people = [ana, ana, luis, luis] // each sends everything twice, as a phone does
	const rivals = await Promise.all(people.map((actor) => startRival(path, slots.map((from) => bookRequest(actor, from, from)))))
	for (const rival of rivals) rival.go()
	const [ana1, ana2, luis1, luis2] = await Promise.all(rivals.map((rival) => rival.answers))
	assert.deepEqual(ana1, ana2)
	assert.deepEqual(luis1, luis2)
	slots.forEach((slot, index) => assert.deepEqual([ana1[index].status, luis1[index].status].sort(), [201, 409], slot))
})

test('a file locked for too long answers busy and the same request works later', (t) => {
	const path = temporaryFile(t)
	const app = createApp({ path, rooms, now: () => new Date(NOW) })
	const holder = new DatabaseSync(path)
	holder.exec('BEGIN IMMEDIATE')
	assertRefused(app(bookRequest(ana, START, 'k')), 503, 'busy')
	holder.exec('ROLLBACK')
	assert.equal(app(bookRequest(ana, START, 'k')).status, 201)
})
