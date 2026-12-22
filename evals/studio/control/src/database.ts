import { DatabaseSync } from 'node:sqlite'

const LOCK_WAIT_MS = 5_000
const SQLITE_BUSY = 5

const SCHEMA = `
CREATE TABLE IF NOT EXISTS bookings (
	id TEXT PRIMARY KEY,
	studio TEXT NOT NULL,
	room TEXT NOT NULL,
	booked_by TEXT NOT NULL,
	request_key TEXT NOT NULL,
	starts_at_ms INTEGER NOT NULL,
	ends_at_ms INTEGER NOT NULL,
	price_cents INTEGER NOT NULL CHECK (price_cents > 0),
	cancelled_at_ms INTEGER,
	refund_cents INTEGER CHECK (refund_cents BETWEEN 0 AND price_cents),
	CHECK (ends_at_ms > starts_at_ms),
	CHECK ((cancelled_at_ms IS NULL) = (refund_cents IS NULL)),
	UNIQUE (studio, booked_by, request_key)
) STRICT;
CREATE INDEX IF NOT EXISTS bookings_by_room ON bookings (studio, room, starts_at_ms) WHERE cancelled_at_ms IS NULL;
CREATE INDEX IF NOT EXISTS bookings_by_studio ON bookings (studio, starts_at_ms, id) WHERE cancelled_at_ms IS NULL;
CREATE INDEX IF NOT EXISTS bookings_by_person ON bookings (studio, booked_by, starts_at_ms, id) WHERE cancelled_at_ms IS NULL;
`

export function openDatabase(path: string): DatabaseSync {
	const db = new DatabaseSync(path, { timeout: LOCK_WAIT_MS })
	writeAtomically(db, () => db.exec(SCHEMA))
	return db
}

/**
 * Takes the only write lock of the file before `work` reads anything, so what it
 * reads stays true until it commits, whichever process competes.
 */
export function writeAtomically<T>(db: DatabaseSync, work: () => T): T {
	db.exec('BEGIN IMMEDIATE')
	try {
		const result = work()
		db.exec('COMMIT')
		return result
	} catch (error) {
		if (db.isTransaction) db.exec('ROLLBACK')
		throw error
	}
}

/** Another process held the file for longer than LOCK_WAIT_MS. Nothing was written. */
export function isBusy(error: unknown): boolean {
	// The low byte is the primary code; extended codes add detail above it.
	return error instanceof Error && 'errcode' in error && (Number(error.errcode) & 0xff) === SQLITE_BUSY
}
