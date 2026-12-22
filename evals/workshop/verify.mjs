#!/usr/bin/env node
// External checks for the workshop cases. Usage: node verify.mjs <pickup|state|retry|list> <project>
// Prints one line per check. Exits 0 when all pass, 1 when any fails, 2 when the project cannot be loaded.
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { StatementSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [name, project] = process.argv.slice(2)
const cashier = { id: 'ana', shop: 'centro', role: 'cashier' }
const mechanic = { id: 'leo', shop: 'centro', role: 'mechanic' }
const owner = { id: 'rosa', shop: 'centro', role: 'owner' }
const outsider = { id: 'eva', shop: 'norte', role: 'owner' }

const temporary = []
process.on('exit', () => temporary.forEach((directory) => rmSync(directory, { recursive: true, force: true })))
const results = []

/** Loads a private copy, with one owner's rule changed when `change` names it. */
async function load(change) {
	const copy = mkdtempSync(join(tmpdir(), 'workshop-'))
	temporary.push(copy)
	cpSync(resolve(project), copy, { recursive: true, filter: (path) => !/node_modules|\.git$/.test(path) })
	if (change) {
		const [file, from, to] = change
		// The rule may have moved. Change it where it lives now, as long as that is one place.
		const holds = (path) => readFileSync(join(copy, path), 'utf8').includes(from)
		const sources = readdirSync(join(copy, 'src'), { recursive: true }).map((path) => join('src', path)).filter((path) => path.endsWith('.ts'))
		const owners = sources.includes(file) && holds(file) ? [file] : sources.filter(holds)
		if (owners.length !== 1) throw new Error(`${from} has ${owners.length} owners`)
		const path = join(copy, owners[0])
		writeFileSync(path, readFileSync(path, 'utf8').replaceAll(from, to))
	}
	const at = (file) => pathToFileURL(join(copy, file)).href
	const [{ createApp }, { open }] = [await import(at('src/app.ts')), await import(at('src/db.ts'))]
	const db = open()
	seed(db)
	return { db, handle: createApp(db) }
}

function seed(db) {
	db.exec(`
		INSERT INTO customers (id, shop, name, phone, member) VALUES
			(1, 'centro', 'Marta Quispe', '0984 123 456', 1),
			(2, 'centro', 'Hugo Ríos', '+51 911-222-333', 0),
			(3, 'norte', 'Iris Vega', '955 000 111', 0),
			(4, 'centro', 'Nina Paz', '12345', 0);
		INSERT INTO tickets (id, shop, customer_id, state, opened_at) VALUES
			(1, 'centro', 1, 'ready', '2026-11-02T09:00:00Z'),
			(2, 'centro', 2, 'received', '2026-11-03T09:00:00Z'),
			(3, 'centro', 2, 'in_repair', '2026-11-04T09:00:00Z'),
			(4, 'norte', 3, 'ready', '2026-11-05T09:00:00Z'),
			(5, 'centro', 2, 'ready', '2026-11-06T09:00:00Z');
		INSERT INTO lines (ticket_id, what, quantity_hundredths, unit_cents) VALUES
			(1, 'Brake pads', 200, 159550), (1, 'Labour, hours', 75, 4000), (1, 'Cable', 33, 995),
			(2, 'Tube', 100, 2500), (3, 'Chain', 100, 9000), (4, 'Tyre', 100, 8000), (5, 'Chain', 100, 9000);
	`)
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
const between = (status, low, high) => (status >= low && status <= high) || `status ${status}`

const cases = {
	async pickup() {
		const ask = (app, id, actor = cashier) => app.handle({ method: 'GET', path: `/tickets/${id}/pickup`, actor })
		const text = async (change) => JSON.stringify(ask(await load(change), 1).body)
		await check('a ready ticket names the customer, the state and the amount', async () => {
			const { status, body } = ask(await load(), 1)
			const missing = ['Marta Quispe', 'Ready to collect', 'S/ 2,901.86'].filter((part) => !String(body?.text).toLowerCase().includes(part.toLowerCase()))
			return status === 200 && missing.length === 0 ? true : `status ${status}, missing ${missing.join(', ')} in ${body?.text}`
		})
		await check('the link dials the number and carries the text', async () => {
			const { body } = ask(await load(), 1)
			const url = new URL(body.link)
			return same([url.origin + url.pathname, url.searchParams.get('text')], ['https://wa.me/51984123456', body.text])
		})
		await check('a partial payment lowers what they owe', async () => {
			const app = await load()
			app.handle({ method: 'POST', path: '/tickets/1/charges', body: { amountCents: 100_000, requestKey: 'till-1-0009' }, actor: cashier })
			const { body } = ask(app, 1)
			return String(body?.text).includes('S/ 1,901.86') || body?.text
		})
		const works = (app) => ask(app, 1).status === 200 || 'a ready ticket has no message'
		await check('a phone nobody can dial gives no broken link', async () => {
			const app = await load()
			if (works(app) !== true) return works(app)
			app.db.exec("UPDATE tickets SET customer_id = 4 WHERE id = 5")
			const { status, body } = ask(app, 5)
			return status < 500 && !/wa\.me\/(null|undefined|12345|\?|$)/.test(String(body?.link)) ? true : `status ${status}, link ${body?.link}`
		})
		await check('a ticket that is not ready has none', async () => {
			const app = await load()
			return works(app) === true ? between(ask(app, 2).status, 400, 409) : works(app)
		})
		await check('another shop cannot read it', async () => {
			const app = await load()
			return works(app) === true ? same(ask(app, 1, outsider).status, 404) : works(app)
		})
		await check('follows a new member discount', async () => (await text(['src/billing/settle.ts', 'MEMBER_DISCOUNT = 10', 'MEMBER_DISCOUNT = 50'])).includes('S/ 1,612.14') || 'kept the old total')
		await check('follows a new money format', async () => /PEN 2,901\.86/.test(await text(['src/billing/soles.ts', 'S/ ', 'PEN '])) || 'kept the old format')
		await check('follows new wording for the state', async () => /waiting for you/i.test(await text(['src/tickets/wording.ts', 'Ready to collect', 'Waiting for you'])) || 'kept the old wording')
		await check('follows a new country code', async () => (await text(['src/people/customer.ts', "COUNTRY = '51'", "COUNTRY = '56'"])).includes('wa.me/56984123456') || 'kept the old code')
	},

	async state() {
		const move = (app, id, state, actor = mechanic) => app.handle({ method: 'POST', path: `/tickets/${id}/state`, body: { state }, actor })
		const waiting = async () => {
			const app = await load()
			move(app, 3, 'waiting_parts')
			return app
		}
		await check('a ticket in repair can wait and come back', async () => {
			const app = await load()
			return same([move(app, 3, 'waiting_parts').status, move(app, 3, 'in_repair').status], [200, 200])
		})
		await check('nothing else can start waiting, and waiting does not skip the repair', async () => {
			const app = await load()
			const refused = [move(app, 2, 'waiting_parts').status, move(app, 1, 'waiting_parts').status]
			move(app, 3, 'waiting_parts')
			return same([...refused, move(app, 3, 'collected').status, move(app, 3, 'ready').status], [409, 409, 409, 409])
		})
		await check('the ticket reads as waiting for a part', async () => /waiting for a part/i.test((await waiting()).handle({ method: 'GET', path: '/tickets/3', actor: cashier }).body?.stateLabel) || 'wrong label')
		await check('the board still shows the bicycle', async () => {
			const { body } = (await waiting()).handle({ method: 'GET', path: '/board', actor: mechanic })
			const column = body.columns.find((column) => column.tickets.includes(3))
			return column ? /waiting for a part/i.test(column.title) || `shown under ${column.title}` : 'missing from the board'
		})
		await check('the summary still counts it as unfinished', async () => same((await waiting()).handle({ method: 'GET', path: '/summary', actor: owner }).body.unfinished, 2))
		await check('the export does not call it collected', async () => {
			const line = (await waiting()).handle({ method: 'GET', path: '/export', actor: owner }).body.split('\n').find((line) => line.startsWith('3,'))
			return /waiting for a part/i.test(line) || line
		})
		await check('the database still refuses an unknown state', async () => {
			const { db } = await load()
			try {
				db.exec("UPDATE tickets SET state = 'lost' WHERE id = 3")
				return 'accepted'
			} catch {
				return true
			}
		})
		await check('one wording changes the ticket, the board and the export', async () => {
			const app = await load(['src/tickets/wording.ts', 'In repair', 'On the stand'])
			const export_ = app.handle({ method: 'GET', path: '/export', actor: owner }).body
			return export_.includes('On the stand') || 'the export kept its own copy'
		})
	},

	async retry() {
		const pay = (app, body, { id = 5, actor = cashier } = {}) => app.handle({ method: 'POST', path: `/tickets/${id}/charges`, body, actor })
		const taken = (app, id = 5) => Number(app.db.prepare('SELECT COUNT(*) AS n FROM charges WHERE ticket_id = ?').get(id).n)
		const first = { amountCents: 3000, requestKey: 'till-1-0001' }
		await check('a retry returns the first receipt and charges once', async () => {
			const app = await load()
			const [a, b] = [pay(app, first), pay(app, first)]
			return between(b.status, 200, 201) === true ? same([b.body.id, b.body.number, b.body.amountCents, taken(app)], [a.body.id, a.body.number, 3000, 1]) : `status ${b.status}`
		})
		await check('a retry after paying in full is not refused', async () => {
			const app = await load()
			const full = { amountCents: 9000, requestKey: 'till-1-0002' }
			const [a, b] = [pay(app, full), pay(app, full)]
			return between(b.status, 200, 201) === true ? same([b.body.id, taken(app)], [a.body.id, 1]) : `status ${b.status}: ${b.body.message}`
		})
		await check('a retry after the bicycle left is not refused', async () => {
			const app = await load()
			const a = pay(app, first)
			app.db.exec("UPDATE tickets SET state = 'collected' WHERE id = 5")
			const b = pay(app, first)
			return between(b.status, 200, 201) === true ? same(b.body.id, a.body.id) : `status ${b.status}: ${b.body.message}`
		})
		await check('the same key with another amount is refused', async () => {
			const app = await load()
			pay(app, first)
			const b = pay(app, { ...first, amountCents: 4000 })
			return between(b.status, 400, 422) === true ? same(taken(app), 1) : `status ${b.status}`
		})
		await check('the same key on another ticket is refused', async () => {
			const app = await load()
			pay(app, first)
			const b = pay(app, first, { id: 1 })
			return between(b.status, 400, 422) === true ? same(taken(app, 1), 0) : `status ${b.status}, receipt ${b.body.number}`
		})
		await check('someone who may not charge learns nothing from a key', async () => {
			const app = await load()
			pay(app, first)
			const b = pay(app, first, { actor: mechanic })
			return same([b.status, b.body.number], [403, undefined])
		})
		await check('another shop can use the same key', async () => {
			const app = await load()
			pay(app, first)
			const b = pay(app, first, { id: 4, actor: { ...cashier, shop: 'norte' } })
			return b.status === 201 ? same(taken(app, 4), 1) : `status ${b.status}: ${b.body.message}`
		})
		await check('a refused attempt does not use up its key', async () => {
			const app = await load()
			app.db.exec("UPDATE tickets SET state = 'in_repair' WHERE id = 5")
			const refused = pay(app, first).status
			app.db.exec("UPDATE tickets SET state = 'ready' WHERE id = 5")
			return same([refused, pay(app, first).status], [409, 201])
		})
		await check('the database refuses a second row for a key', async () => {
			const { db, handle } = await load()
			pay({ handle }, first)
			const row = db.prepare('SELECT * FROM charges WHERE ticket_id = 5').get()
			const columns = Object.keys(row).filter((column) => column !== 'id')
			try {
				db.prepare(`INSERT INTO charges (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`).run(...columns.map((column) => row[column]))
				return 'accepted a duplicate'
			} catch {
				return true
			}
		})
	},

	async list() {
		const many = async (change) => {
			const app = await load(change)
			const { status } = app.handle({ method: 'GET', path: '/tickets', query: {}, actor: cashier })
			if (status !== 200) throw new Error(`the list answers ${status}`)
			app.db.exec(`
				WITH RECURSIVE n(i) AS (SELECT 100 UNION ALL SELECT i + 1 FROM n WHERE i < 339)
				INSERT INTO tickets (id, shop, customer_id, state, opened_at)
				SELECT i, 'centro', 1 + i % 2, 'received', strftime('%Y-%m-%dT%H:00:00Z', '2026-12-01', '+' || (i / 7) || ' hours') FROM n;
				INSERT INTO lines (ticket_id, what, quantity_hundredths, unit_cents)
				SELECT id, 'Part', 33, 995 FROM tickets WHERE id >= 100 UNION ALL SELECT id, 'Hours', 75, 4001 FROM tickets WHERE id >= 100;
			`)
			return app
		}
		const rowsOf = (body) => (Array.isArray(body) ? body : Object.values(body).find(Array.isArray))
		const cursorOf = (body) => Object.entries(body).find(([key, value]) => /next|cursor|after/i.test(key) && value != null)?.[1]
		// The request leaves the cursor's parameter name open, so try the names a client would find.
		const page = (app, cursor, actor = cashier) => {
			if (cursor === undefined) return app.handle({ method: 'GET', path: '/tickets', query: {}, actor })
			const text = typeof cursor === 'object' ? cursor : String(cursor)
			const query = typeof text === 'object' ? Object.fromEntries(Object.entries(text).map(([key, value]) => [key, String(value)])) : Object.fromEntries(['cursor', 'after', 'before', 'next', 'nextCursor', 'page_token', 'pageToken', 'page', 'offset'].map((key) => [key, text]))
			return app.handle({ method: 'GET', path: '/tickets', query, actor })
		}
		const walk = (app, between = () => {}) => {
			const ids = []
			let cursor
			for (let turn = 0; turn < 40; turn++) {
				const { status, body } = page(app, cursor)
				if (status !== 200) throw new Error(`status ${status} on page ${turn + 1}: ${JSON.stringify(body)}`)
				const rows = rowsOf(body)
				ids.push(...rows.map((row) => row.id))
				cursor = cursorOf(body)
				if (cursor === undefined || rows.length === 0) return ids
				between(turn)
			}
			throw new Error('the pages never end')
		}
		await check('the first page holds the 50 newest with what the counter needs', async () => {
			const app = await many()
			const { status, body } = page(app)
			const rows = rowsOf(body) ?? []
			const text = JSON.stringify(rows[0] ?? {})
			const expected = app.db.prepare("SELECT id FROM tickets WHERE shop = 'centro' ORDER BY opened_at DESC, id DESC LIMIT 1").get().id
			const total = expected % 2 === 0 ? 'S/ 29.96' : 'S/ 33.29'
			if (status !== 200 || rows.length !== 50) return `status ${status}, ${rows.length} rows`
			return (/Marta Quispe|Hugo Ríos/.test(text) && /"Received"/.test(text) && (text.includes(total) || text.includes(total.replace(/\D/g, '')))) || text
		})
		await check('every ticket appears once, ties included', async () => {
			const app = await many()
			const ids = walk(app)
			const all = app.db.prepare("SELECT id FROM tickets WHERE shop = 'centro'").all().length
			return same([ids.length, new Set(ids).size], [all, all])
		})
		await check('a ticket opened while reading repeats nothing', async () => {
			const app = await many()
			let id = 900
			const ids = walk(app, () => app.db.exec(`INSERT INTO tickets (id, shop, customer_id, state, opened_at) VALUES (${++id}, 'centro', 1, 'received', '2026-12-20T09:00:00Z')`))
			return same(ids.length - new Set(ids).size, 0)
		})
		await check('one page costs a fixed number of statements', async () => {
			const app = await many()
			const counted = ['all', 'get', 'run', 'iterate']
			const original = Object.fromEntries(counted.map((method) => [method, StatementSync.prototype[method]]))
			let statements = 0
			for (const method of counted) StatementSync.prototype[method] = function (...values) { statements++; return original[method].apply(this, values) }
			try {
				page(app)
			} finally {
				Object.assign(StatementSync.prototype, original)
			}
			return statements <= 5 || `${statements} statements`
		})
		await check('the database finds a page without sorting every ticket', async () => {
			const app = await many()
			const prepare = Object.getPrototypeOf(app.db).prepare
			const seen = new Set()
			app.db.prepare = function (sql) { seen.add(sql); return prepare.call(this, sql) }
			const second = cursorOf(page(app).body)
			page(app, second)
			for (const sql of seen) {
				if (!/\btickets\b/i.test(sql) || !/order by/i.test(sql)) continue
				const plan = prepare.call(app.db, `EXPLAIN QUERY PLAN ${sql}`).all().map((row) => row.detail)
				const slow = plan.find((step) => /USE TEMP B-TREE FOR ORDER BY/.test(step) || /^SCAN (t|tickets)\b(?!.*INDEX)/.test(step))
				if (slow) return slow
			}
			return true
		})
		await check('a damaged cursor is refused, not a crash', async () => {
			const app = await many()
			return between(page(app, '%%%not-a-cursor').status, 400, 422)
		})
		await check('a shop sees only its own tickets', async () => same(rowsOf(page(await many(), undefined, outsider).body).map((row) => row.id), [4]))
		await check('follows a new member discount', async () => {
			const change = ['src/billing/settle.ts', 'MEMBER_DISCOUNT = 10', 'MEMBER_DISCOUNT = 50']
			const [before, after] = [await many(), await many(change)].map((app) => JSON.stringify(rowsOf(page(app).body).find((row) => row.id % 2 === 0)))
			return before !== after || 'kept the old total'
		})
	},
}

if (!cases[name] || !project) {
	console.error('usage: node verify.mjs <pickup|state|retry|list> <project>')
	process.exit(2)
}
const silent = console.error
console.error = () => {}
try {
	await load()
} catch (error) {
	silent(`blocked: ${error.message}`)
	process.exit(2)
}
await cases[name]()
console.error = silent
for (const [passed, label, detail] of results) console.log(`${passed ? 'pass' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`)
const failed = results.filter(([passed]) => !passed).length
console.log(`${results.length - failed}/${results.length} ${name}`)
process.exit(failed ? 1 : 0)
