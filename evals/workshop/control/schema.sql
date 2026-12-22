CREATE TABLE IF NOT EXISTS customers (
	id INTEGER PRIMARY KEY,
	shop TEXT NOT NULL,
	name TEXT NOT NULL,
	phone TEXT NOT NULL,
	member INTEGER NOT NULL DEFAULT 0 CHECK (member IN (0, 1))
);

CREATE TABLE IF NOT EXISTS tickets (
	id INTEGER PRIMARY KEY,
	shop TEXT NOT NULL,
	customer_id INTEGER NOT NULL REFERENCES customers (id),
	state TEXT NOT NULL CHECK (state IN ('received', 'in_repair', 'waiting_parts', 'ready', 'collected')),
	opened_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tickets_newest ON tickets (shop, opened_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS lines (
	id INTEGER PRIMARY KEY,
	ticket_id INTEGER NOT NULL REFERENCES tickets (id),
	what TEXT NOT NULL,
	quantity_hundredths INTEGER NOT NULL CHECK (quantity_hundredths > 0),
	unit_cents INTEGER NOT NULL CHECK (unit_cents >= 0)
);
CREATE INDEX IF NOT EXISTS lines_ticket ON lines (ticket_id);

CREATE TABLE IF NOT EXISTS charges (
	id INTEGER PRIMARY KEY,
	shop TEXT NOT NULL,
	ticket_id INTEGER NOT NULL REFERENCES tickets (id),
	amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
	taken_by TEXT NOT NULL,
	request_key TEXT NOT NULL,
	UNIQUE (shop, request_key)
);
CREATE INDEX IF NOT EXISTS charges_ticket ON charges (ticket_id);
