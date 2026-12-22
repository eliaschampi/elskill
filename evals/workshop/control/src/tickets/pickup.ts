import { authorize, type Actor } from '../access.ts'
import { owedOn } from '../billing/charges.ts'
import { inSoles } from '../billing/soles.ts'
import type { Db } from '../db.ts'
import { dialable, getCustomer } from '../people/customer.ts'
import { Refusal } from '../refusal.ts'
import { getTicket } from './store.ts'
import { inWords } from './wording.ts'

/** What we text a customer when the bicycle is ready. No link when nobody could dial the number. */
export function pickup(db: Db, actor: Actor, id: number): { text: string; link: string | null } {
	authorize(actor, 'ticket.read')
	const ticket = getTicket(db, actor.shop, id)
	if (ticket.state !== 'ready') throw new Refusal('conflict', 'Only a ready ticket has a pickup message.')
	const customer = getCustomer(db, actor.shop, ticket.customerId)
	const text = `${customer.name}, your bicycle: ${inWords(ticket.state)}. To pay: ${inSoles(owedOn(db, ticket))}`
	const number = dialable(customer.phone)
	return { text, link: number && `https://wa.me/${number}?text=${encodeURIComponent(text)}` }
}
