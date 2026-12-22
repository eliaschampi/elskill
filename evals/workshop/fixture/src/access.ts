import { Refusal } from './refusal.ts'

export type Role = 'mechanic' | 'cashier' | 'owner'
export type Actor = { id: string; shop: string; role: Role }

const ROLES = {
	'ticket.read': ['mechanic', 'cashier', 'owner'],
	'ticket.move': ['mechanic', 'owner'],
	'charge.take': ['cashier', 'owner'],
	'report.read': ['owner'],
} as const satisfies Record<string, readonly Role[]>

export type Operation = keyof typeof ROLES

export function authorize(actor: Actor, operation: Operation): void {
	const roles: readonly Role[] = ROLES[operation]
	if (!roles.includes(actor.role)) throw new Refusal('not_allowed', 'Your role cannot do this.')
}
