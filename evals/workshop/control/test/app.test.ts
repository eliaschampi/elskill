import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Actor } from '../src/access.ts'
import { createApp } from '../src/app.ts'
import { open, type Db } from '../src/db.ts'

const cashier: Actor = { id: 'ana', shop: 'centro', role: 'cashier' }
const mechanic: Actor = { id: 'leo', shop: 'centro', role: 'mechanic' }
const owner: Actor = { id: 'rosa', shop: 'centro', role: 'owner' }

let db: Db
let handle: ReturnType<typeof createApp>

beforeEach(() => {
	db = open()
	handle = createApp(db)
	db.exec(`
		INSERT INTO customers (id, shop, name, phone, member) VALUES (1, 'centro', 'Marta Quispe', '984 123 456', 1);
		INSERT INTO tickets (id, shop, customer_id, state, opened_at) VALUES
			(1, 'centro', 1, 'ready', '2026-11-02T09:00:00Z'),
			(2, 'centro', 1, 'received', '2026-11-03T09:00:00Z');
		INSERT INTO lines (ticket_id, what, quantity_hundredths, unit_cents) VALUES
			(1, 'Brake pads', 200, 1595),
			(1, 'Labour, hours', 75, 4000);
	`)
})

test('a ticket shows its member total', () => {
	const { status, body } = handle({ method: 'GET', path: '/tickets/1', actor: cashier })
	assert.equal(status, 200)
	assert.equal((body as { total: string }).total, 'S/ 55.71')
})

test('a customer can pay in parts, up to what they owe', () => {
	const pay = (amountCents: number, requestKey: string) =>
		handle({ method: 'POST', path: '/tickets/1/charges', body: { amountCents, requestKey }, actor: cashier })
	assert.equal(pay(3000, 'a').status, 201)
	assert.equal(pay(2571, 'b').status, 201)
	assert.equal(pay(1, 'c').status, 409)
	assert.equal(pay(2571, 'b').status, 201)
})

test('a mechanic moves a ticket but cannot charge it', () => {
	assert.equal(handle({ method: 'POST', path: '/tickets/2/state', body: { state: 'in_repair' }, actor: mechanic }).status, 200)
	assert.equal(handle({ method: 'POST', path: '/tickets/2/state', body: { state: 'collected' }, actor: mechanic }).status, 409)
	assert.equal(handle({ method: 'POST', path: '/tickets/1/charges', body: { amountCents: 100 }, actor: mechanic }).status, 403)
})

test('the board and the summary count every ticket in the shop', () => {
	const { body } = handle({ method: 'GET', path: '/board', actor: mechanic })
	assert.deepEqual((body as { columns: { tickets: number[] }[] }).columns.map((column) => column.tickets), [[2], [], [], [1]])
	assert.deepEqual(handle({ method: 'GET', path: '/summary', actor: owner }).body, { unfinished: 1, ready: 1, collected: 0 })
})

test('another shop sees nothing', () => {
	assert.equal(handle({ method: 'GET', path: '/tickets/1', actor: { ...cashier, shop: 'norte' } }).status, 404)
})
