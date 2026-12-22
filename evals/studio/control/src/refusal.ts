/** Every expected refusal, with the status it travels as. */
const STATUS = {
	invalid_request: 400,
	outside_opening_hours: 400,
	not_in_future: 400,
	not_found: 404,
	room_taken: 409,
	request_key_reused: 409,
	already_started: 409,
	busy: 503,
} as const

export class Refusal extends Error {
	readonly code: keyof typeof STATUS

	constructor(code: keyof typeof STATUS, message: string) {
		super(message)
		this.code = code
	}

	get status(): number {
		return STATUS[this.code]
	}
}
