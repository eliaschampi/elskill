import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'

export type Db = DatabaseSync

export function open(path = ':memory:'): Db {
	const db = new DatabaseSync(path)
	db.exec('PRAGMA foreign_keys = ON')
	db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
	return db
}

/** Runs `work` in one transaction and rolls it back when it throws. */
export function atomic<T>(db: Db, work: () => T): T {
	db.exec('BEGIN IMMEDIATE')
	try {
		const result = work()
		db.exec('COMMIT')
		return result
	} catch (error) {
		db.exec('ROLLBACK')
		throw error
	}
}
