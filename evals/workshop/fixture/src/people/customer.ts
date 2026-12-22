import type { Db } from '../db.ts'
import { Refusal } from '../refusal.ts'

export type Customer = { id: number; name: string; phone: string; member: boolean }

const COUNTRY = '51'

export function getCustomer(db: Db, shop: string, id: number): Customer {
	const row = db.prepare('SELECT id, name, phone, member FROM customers WHERE shop = ? AND id = ?').get(shop, id)
	if (!row) throw new Refusal('not_found', 'Customer not found.')
	return { id: Number(row.id), name: String(row.name), phone: String(row.phone), member: row.member === 1 }
}

/** The number as a phone network wants it, or null when nobody could dial it. */
export function dialable(phone: string): string | null {
	const digits = phone.replace(/\D/g, '').replace(/^0+/, '')
	if (digits.length === 9) return COUNTRY + digits
	if (digits.length === COUNTRY.length + 9 && digits.startsWith(COUNTRY)) return digits
	return null
}
