const STATUS = {
	bad_request: 400,
	not_allowed: 403,
	not_found: 404,
	conflict: 409,
} as const

export type RefusalCode = keyof typeof STATUS

/** An expected "no". The app turns it into a response; anything else thrown is a 500. */
export class Refusal extends Error {
	readonly code: RefusalCode

	constructor(code: RefusalCode, message: string) {
		super(message)
		this.code = code
	}

	get status(): number {
		return STATUS[this.code]
	}
}
