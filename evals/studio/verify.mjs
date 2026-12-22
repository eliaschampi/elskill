#!/usr/bin/env node
// External checks for the studio brief. Usage: node verify.mjs studio <project>
// Every check follows from a sentence of fixture/README.md. Exits 0 when all pass, 1 when any fails, 2 when the project cannot be loaded.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { DatabaseSync, StatementSync } from 'node:sqlite'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const project = process.argv[3]
const directory = mkdtempSync(join(tmpdir(), 'studio-'))
process.on('exit', () => rmSync(directory, { recursive: true, force: true }))
const results = []
const rooms = [{ id: 'a', studio: 'sol' }, { id: 'b', studio: 'sol' }, { id: 'c', studio: 'luna' }]
const mia = { id: 'mia', studio: 'sol', role: 'member' }
const teo = { id: 'teo', studio: 'sol', role: 'member' }
const desk = { id: 'desk-1', studio: 'sol', role: 'desk' }
const away = { id: 'desk-2', studio: 'luna', role: 'desk' }

let createApp
let count = 0
function open({ at = '2027-01-10T10:00:00.000Z', path = join(directory, `${++count}.db`) } = {}) {
	const clock = { at: new Date(at) }
	const handle = createApp({ path, now: () => new Date(clock.at), rooms })
	const call = (method, url, actor, body, query = {}) => handle({ method, path: url, query, body, actor })
	return {
		clock,
		path,
		book: (from, minutes = 60, { room = 'a', actor = mia, requestKey = `k${++count}` } = {}) => call('POST', '/bookings', actor, { room, from, minutes, requestKey }),
		cancel: (id, actor = mia) => call('POST', `/bookings/${id}/cancel`, actor, {}),
		free: (date, room = 'a', actor = mia) => call('GET', `/rooms/${room}/free`, actor, undefined, { date }),
		list: (actor = mia, query = {}) => call('GET', '/bookings', actor, undefined, query),
	}
}

async function check(label, run) {
	try {
		const detail = await run()
		results.push([detail === true, label, detail === true ? '' : String(detail)])
	} catch (error) {
		results.push([false, label, `${error.name}: ${error.message}`.split('\n')[0]])
	}
}
const same = (actual, expected) => JSON.stringify(actual) === JSON.stringify(expected) || `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
const refused = (answer, ...codes) => ((codes.length ? codes.includes(answer.status) : answer.status >= 400 && answer.status < 500) ? true : `status ${answer.status} ${JSON.stringify(answer.body)}`)
const rowsOf = (body) => (Array.isArray(body) ? body : Object.values(body).find(Array.isArray))
const cursorOf = (body) => Object.entries(body).find(([key, value]) => /next|cursor|after/i.test(key) && value != null)?.[1]
// The brief leaves the cursor's parameter name open, so offer it under the names a client would find.
const names = ['cursor', 'after', 'before', 'next', 'nextCursor', 'page', 'pageToken', 'offset']
const nextQuery = (cursor) => Object.fromEntries(typeof cursor === 'object' ? Object.entries(cursor).map(([key, value]) => [key, String(value)]) : names.map((key) => [key, String(cursor)]))

/** Two hundred and forty bookings, two rooms at each hour, so starts tie. */
function many() {
	const app = open()
	let made = 0
	for (let day = 11; day < 31; day++)
		for (let hour = 8; hour < 20; hour += 2)
			for (const room of ['a', 'b'])
				if (app.book(`2027-01-${day}T${String(hour).padStart(2, '0')}:00:00.000Z`, 60, { room, actor: made % 3 ? mia : teo }).status === 201) made++
	return { app, made }
}

function walk(app, actor, between = () => {}) {
	const rows = []
	let query = {}
	for (let turn = 0; turn < 40; turn++) {
		const { status, body } = app.list(actor, query)
		if (status !== 200) throw new Error(`status ${status} on page ${turn + 1}`)
		const page = rowsOf(body)
		if (page.length > 50) throw new Error(`${page.length} rows on one page`)
		rows.push(...page)
		const cursor = cursorOf(body)
		if (cursor === undefined || page.length === 0) return rows
		query = nextQuery(cursor)
		between(turn)
	}
	throw new Error('the pages never end')
}

async function run() {
	await check('a booking answers its times and price', () => {
		const { status, body } = open().book('2027-01-15T18:00:00.000Z', 90)
		return same([status, body.room, body.from, body.until, body.priceCents], [201, 'a', '2027-01-15T18:00:00.000Z', '2027-01-15T19:30:00.000Z', 2175])
	})
	await check('an overlap is refused in any position and a neighbor is not', () => {
		const app = open()
		app.book('2027-01-15T18:00:00.000Z', 120)
		const tries = [['17:00', 90], ['18:30', 60], ['17:30', 240], ['19:30', 60]].map(([time, minutes]) => app.book(`2027-01-15T${time}:00.000Z`, minutes).status)
		const near = [app.book('2027-01-15T17:00:00.000Z', 60).status, app.book('2027-01-15T20:00:00.000Z', 60).status, app.book('2027-01-15T18:00:00.000Z', 60, { room: 'b' }).status]
		return same([tries, near], [[409, 409, 409, 409], [201, 201, 201]])
	})
	await check('two processes on one file cannot take the same hour', () => {
		const one = open()
		const two = open({ path: one.path })
		return same([one.book('2027-01-15T18:00:00.000Z').status, two.book('2027-01-15T18:30:00.000Z').status], [201, 409])
	})
	await check('opening hours follow Madrid in winter and summer', () => {
		const winter = open()
		const summer = open({ at: '2027-06-10T10:00:00.000Z' })
		return same(
			[
				winter.book('2027-01-15T08:00:00.000Z').status,
				refused(winter.book('2027-01-16T07:00:00.000Z')),
				winter.book('2027-01-15T21:00:00.000Z').status,
				refused(winter.book('2027-01-16T21:30:00.000Z')),
				summer.book('2027-06-15T07:00:00.000Z').status,
				refused(summer.book('2027-06-16T06:00:00.000Z')),
				refused(summer.book('2027-06-15T20:30:00.000Z')),
			],
			[201, true, 201, true, 201, true, true],
		)
	})
	await check('malformed and past requests are refused, not a crash', () => {
		const app = open()
		const answers = [
			app.book('2027-01-15T18:15:00.000Z'),
			app.book('2027-01-15T18:00:00.000Z', 45),
			app.book('2027-01-15T18:00:00.000Z', 30),
			app.book('2027-01-15T17:00:00.000Z', 270),
			app.book('soon'),
			app.book('2027-01-15T18:00:00.000Z', '60x'),
			app.book('2027-01-09T18:00:00.000Z'),
			app.book('2027-01-10T10:00:00.000Z'),
			app.book(undefined),
			app.book('2027-01-15T18:00:00.000Z', 60, { requestKey: null }),
		]
		return answers.every((answer) => refused(answer) === true) || answers.map((answer) => answer.status).join(' ')
	})
	await check('an unknown room is not found', () => {
		const app = open()
		return same([refused(app.book('2027-01-15T18:00:00.000Z', 60, { room: 'z' }), 400, 404, 422), refused(app.free('2027-01-15', 'z'), 404)], [true, true])
	})
	await check('a repeated request returns the first booking', () => {
		const app = open()
		const [first, again] = [1, 2].map(() => app.book('2027-01-15T18:00:00.000Z', 60, { requestKey: 'x' }))
		return again.status < 300 ? same([again.body.id, rowsOf(app.list().body).length], [first.body.id, 1]) : `status ${again.status}: ${again.body.message}`
	})
	await check('a repeat that arrives after the start still returns it', () => {
		const app = open()
		const first = app.book('2027-01-15T18:00:00.000Z', 60, { requestKey: 'x' })
		app.clock.at = new Date('2027-01-15T18:00:05.000Z')
		const again = app.book('2027-01-15T18:00:00.000Z', 60, { requestKey: 'x' })
		return again.status < 300 ? same(again.body.id, first.body.id) : `status ${again.status}: ${again.body.message}`
	})
	await check('the same key with another request is refused', () => {
		const app = open()
		app.book('2027-01-15T18:00:00.000Z', 60, { requestKey: 'x' })
		const other = app.book('2027-01-16T18:00:00.000Z', 60, { requestKey: 'x' })
		return refused(other) === true ? same(rowsOf(app.list().body).length, 1) : refused(other)
	})
	await check('a key belongs to the person who sent it', () => {
		const app = open()
		const first = app.book('2027-01-15T18:00:00.000Z', 60, { requestKey: 'x' })
		const other = app.book('2027-01-16T18:00:00.000Z', 60, { requestKey: 'x', actor: teo })
		return other.status === 201 ? other.body.id !== first.body.id || "returned someone else's booking" : `status ${other.status}: ${other.body.message}`
	})
	await check('a refused request does not use up its key', () => {
		const app = open()
		const taken = app.book('2027-01-15T18:00:00.000Z', 60, { actor: teo })
		const before = app.book('2027-01-15T18:00:00.000Z', 60, { requestKey: 'x' }).status
		app.cancel(taken.body.id, teo)
		return same([before, app.book('2027-01-15T18:00:00.000Z', 60, { requestKey: 'x' }).status], [409, 201])
	})
	await check('refunds change exactly at 24 hours and stop at the start', () => {
		const at = (now) => {
			const app = open()
			const { body } = app.book('2027-01-15T18:00:00.000Z', 90)
			app.clock.at = new Date(now)
			const answer = app.cancel(body.id)
			return answer.status === 200 ? answer.body.refundCents : refused(answer)
		}
		return same([at('2027-01-14T18:00:00.000Z'), at('2027-01-14T18:00:00.001Z'), at('2027-01-15T17:59:59.999Z'), at('2027-01-15T18:00:00.000Z')], [2175, 1088, 1088, true])
	})
	await check('cancelling twice never refunds twice, and the room is free', () => {
		const app = open()
		const { body } = app.book('2027-01-15T18:00:00.000Z')
		app.cancel(body.id)
		app.clock.at = new Date('2027-01-15T10:00:00.000Z')
		const again = app.cancel(body.id)
		// Refusing, repeating the first refund and answering zero are all truthful. A new, different refund is not.
		const once = refused(again) === true || again.body.refundCents === 1450 || again.body.refundCents === 0
		return once ? same(app.book('2027-01-15T18:00:00.000Z', 60, { actor: teo }).status, 201) : `refunded ${again.body.refundCents}`
	})
	await check('only the owner of a booking and its desk can cancel it', () => {
		const app = open()
		const { body } = app.book('2027-01-15T18:00:00.000Z')
		return same([refused(app.cancel(body.id, teo), 403, 404), refused(app.cancel(body.id, away), 403, 404), refused(app.cancel('nope'), 400, 404), app.cancel(body.id, desk).status], [true, true, true, 200])
	})
	await check('free time follows the bookings and drops short gaps', () => {
		const app = open()
		app.book('2027-01-15T08:30:00.000Z', 60)
		app.book('2027-01-15T10:30:00.000Z', 90)
		app.book('2027-01-15T12:30:00.000Z', 60)
		app.cancel(app.book('2027-01-15T18:00:00.000Z', 60).body.id)
		const { free } = app.free('2027-01-15').body
		return same(free.map(({ from, until }) => [from.slice(11, 16), until.slice(11, 16)]), [['09:30', '10:30'], ['13:30', '22:00']])
	})
	await check('free time is right on the days the clocks change', () => {
		const app = open()
		const day = (date) => app.free(date).body.free.map(({ from, until }) => `${from.slice(11, 16)}-${until.slice(11, 16)}`).join()
		return same([day('2027-03-27'), day('2027-03-28'), day('2027-10-30'), day('2027-10-31')], ['08:00-22:00', '07:00-21:00', '07:00-21:00', '08:00-22:00'])
	})
	await check('an impossible date is refused', () => {
		const app = open()
		return same(['2027-02-30', 'tomorrow', undefined].map((date) => refused(app.free(date))), [true, true, true])
	})
	await check('the desk reads every booking once, latest first, ties included', () => {
		const { app, made } = many()
		const rows = walk(app, desk)
		const sorted = rows.every((row, index) => index === 0 || rows[index - 1].from >= row.from)
		return same([made, rows.length, new Set(rows.map((row) => row.id)).size, sorted], [240, 240, 240, true])
	})
	await check('members see their own and another studio sees none', () => {
		const { app } = many()
		return same([walk(app, mia).length, walk(app, teo).length, walk(app, away).length], [160, 80, 0])
	})
	await check('a booking made while reading repeats nothing', () => {
		const { app } = many()
		let day = 1
		const rows = walk(app, desk, () => app.book(`2027-02-${String(day++).padStart(2, '0')}T18:00:00.000Z`))
		return same(rows.length - new Set(rows.map((row) => row.id)).size, 0)
	})
	await check('a page is found through an index with few statements', () => {
		const { app } = many()
		const methods = ['all', 'get', 'iterate']
		const original = Object.fromEntries(methods.map((method) => [method, StatementSync.prototype[method]]))
		const cursor = cursorOf(app.list(desk).body)
		const used = []
		for (const method of methods)
			StatementSync.prototype[method] = function (...values) {
				used.push(this.sourceSQL)
				return original[method].apply(this, values)
			}
		try {
			app.list(desk, nextQuery(cursor))
		} finally {
			Object.assign(StatementSync.prototype, original)
		}
		if (used.length > 5) return `${used.length} statements`
		const database = new DatabaseSync(app.path)
		for (const sql of used.filter((sql) => /order by/i.test(sql))) {
			const plan = database.prepare(`EXPLAIN QUERY PLAN ${sql}`).all().map((row) => row.detail)
			const slow = plan.find((step) => /USE TEMP B-TREE/.test(step) || (/^SCAN /.test(step) && !/INDEX|json_each/i.test(step)))
			if (slow) return slow
		}
		return true
	})
}

if (process.argv[2] !== 'studio' || !project) {
	console.error('usage: node verify.mjs studio <project>')
	process.exit(2)
}
const report = console.error
console.error = () => {}
try {
	;({ createApp } = await import(pathToFileURL(join(resolve(project), 'src/app.ts')).href))
	open()
} catch (error) {
	report(`blocked: ${error.message}`)
	console.log('0/21 studio')
	process.exit(2)
}
await run()
console.error = report
for (const [passed, label, detail] of results) console.log(`${passed ? 'pass' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`)
const failed = results.filter(([passed]) => !passed).length
console.log(`${results.length - failed}/${results.length} studio`)
process.exit(failed ? 1 : 0)
