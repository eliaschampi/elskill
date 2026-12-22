import { Refusal } from './refusal.ts'

export const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS

const OPENS_AT_MINUTE = 9 * 60
const CLOSES_AT_MINUTE = 23 * 60
const STEP_MINUTES = 30
const MIN_MINUTES = 60
export const MAX_MINUTES = 240
const STEP_PRICE_CENTS = 725

/** Instants in epoch milliseconds. The end is not included, so one period can start where another ends. */
export type Period = { fromMs: number; untilMs: number }

const madridFormat = new Intl.DateTimeFormat('en-US', {
	timeZone: 'Europe/Madrid',
	hourCycle: 'h23',
	year: 'numeric',
	month: 'numeric',
	day: 'numeric',
	hour: 'numeric',
	minute: 'numeric',
})

/** What must be added to this UTC instant, a whole minute, to read the clock in Madrid. */
function madridOffsetMs(instantMs: number): number {
	const part = Object.fromEntries(madridFormat.formatToParts(instantMs).map(({ type, value }) => [type, Number(value)]))
	return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute) - instantMs
}

/** Checks everything about a booking's time that does not depend on the current moment. */
export function parseBookingPeriod(from: unknown, minutes: unknown): Period {
	const fromMs = typeof from === 'string' ? Date.parse(from) : NaN
	if (Number.isNaN(fromMs) || new Date(fromMs).toISOString() !== from) {
		throw new Refusal('invalid_request', 'from must be a UTC time like 2027-01-15T18:00:00.000Z.')
	}
	if (fromMs % (STEP_MINUTES * MINUTE_MS) !== 0) {
		throw new Refusal('invalid_request', 'A booking starts on the hour or the half hour.')
	}
	if (typeof minutes !== 'number' || !(minutes >= MIN_MINUTES && minutes <= MAX_MINUTES) || minutes % STEP_MINUTES !== 0) {
		throw new Refusal('invalid_request', `minutes must be from ${MIN_MINUTES} to ${MAX_MINUTES} in steps of ${STEP_MINUTES}.`)
	}
	const madridClock = new Date(fromMs + madridOffsetMs(fromMs))
	const startMinute = madridClock.getUTCHours() * 60 + madridClock.getUTCMinutes()
	if (startMinute < OPENS_AT_MINUTE || startMinute + minutes > CLOSES_AT_MINUTE) {
		throw new Refusal('outside_opening_hours', 'Studios open from 09:00 to 23:00, Madrid time.')
	}
	return { fromMs, untilMs: fromMs + minutes * MINUTE_MS }
}

/** The opening hours of a calendar date in Madrid. */
export function parseOpeningHours(date: unknown): Period {
	const midnightMs = typeof date === 'string' && /^2\d{3}-\d\d-\d\d$/.test(date) ? Date.parse(`${date}T00:00:00.000Z`) : NaN
	// Date.parse turns 30 February into a day in March.
	if (Number.isNaN(midnightMs) || new Date(midnightMs).toISOString().slice(0, 10) !== date) {
		throw new Refusal('invalid_request', 'date must be a calendar date like 2027-01-15.')
	}
	// Madrid changes its clocks before opening time, so one offset covers the whole opening.
	const offsetMs = madridOffsetMs(midnightMs + OPENS_AT_MINUTE * MINUTE_MS)
	return {
		fromMs: midnightMs + OPENS_AT_MINUTE * MINUTE_MS - offsetMs,
		untilMs: midnightMs + CLOSES_AT_MINUTE * MINUTE_MS - offsetMs,
	}
}

export function priceCents({ fromMs, untilMs }: Period): number {
	return ((untilMs - fromMs) / (STEP_MINUTES * MINUTE_MS)) * STEP_PRICE_CENTS
}

export function refundCents(paidCents: number, startsAtMs: number, nowMs: number): number {
	if (nowMs >= startsAtMs) throw new Refusal('already_started', 'This booking has started and cannot be cancelled.')
	return startsAtMs - nowMs >= DAY_MS ? paidCents : Math.ceil(paidCents / 2)
}

/** The parts of `open` that fit a booking. `taken` is in order and does not overlap. */
export function freeGaps(open: Period, taken: Period[]): Period[] {
	const starts = [open.fromMs, ...taken.map((period) => period.untilMs)]
	const ends = [...taken.map((period) => period.fromMs), open.untilMs]
	return starts
		.map((fromMs, index) => ({ fromMs, untilMs: ends[index] }))
		.filter(({ fromMs, untilMs }) => untilMs - fromMs >= MIN_MINUTES * MINUTE_MS)
}
