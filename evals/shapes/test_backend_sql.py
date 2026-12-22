#!/usr/bin/env python3
"""Runs every SQL block of el/references/backend.md against PostgreSQL 18 or later, with competing sessions.

Needs psql, and either EL_PG (a connection string for a disposable server) or initdb and pg_ctl on PATH.
Without a server it exits 2: the shapes are then unproven, not passed.
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

REFERENCE = Path(__file__).resolve().parents[2] / "el/references/backend.md"

SCHEMA = """
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE tenants (id int PRIMARY KEY);
CREATE TABLE members (tenant_id int REFERENCES tenants, name text, role text, PRIMARY KEY (tenant_id, name));
CREATE TABLE orders (tenant_id int, id int, state text NOT NULL, paid_at timestamptz, PRIMARY KEY (tenant_id, id));
CREATE TABLE requests (tenant_id int, operation text, key text, intent text NOT NULL, answer text, PRIMARY KEY (tenant_id, operation, key));
CREATE TABLE tickets (tenant_id int, id int PRIMARY KEY, opened_at timestamptz NOT NULL, state text NOT NULL);
CREATE INDEX tickets_newest ON tickets (tenant_id, opened_at DESC, id DESC);
CREATE TABLE jobs (id int PRIMARY KEY, kind text, payload jsonb, run_at timestamptz DEFAULT now(), done_at timestamptz, lease uuid, leased_until timestamptz, attempts int DEFAULT 0);
CREATE TABLE stays (room_id int, during tstzrange, UNIQUE (room_id, during WITHOUT OVERLAPS));
INSERT INTO tenants VALUES (1), (2);
INSERT INTO members VALUES (1, 'ana', 'owner'), (1, 'leo', 'owner');
INSERT INTO orders VALUES (1, 1, 'open', NULL), (1, 2, 'paid', now());
INSERT INTO tickets SELECT 1 + n % 2, n, timestamptz '2026-01-01' + (n / 7) * interval '1 hour', 'open' FROM generate_series(1, 40000) n;
INSERT INTO jobs (id, kind, payload) SELECT n, 'send', '{}' FROM generate_series(1, 30) n;
ANALYZE;
"""


def statements() -> dict[str, str]:
    """Statements keyed by the comment above them."""
    found: dict[str, str] = {}
    for block in re.findall(r"```sql\n(.*?)```", REFERENCE.read_text(encoding="utf-8"), re.S):
        for comment, body in re.findall(r"-- ([^\n]+)\n((?:(?!-- )[^\n]*\n)+)", block):
            found[comment] = body.strip().rstrip(";")
    return found


SQL = statements()


def shape(start: str) -> str:
    matches = [body for comment, body in SQL.items() if comment.startswith(start)]
    if len(matches) != 1:
        raise LookupError(f"{len(matches)} statements start with {start!r}")
    USED.update(comment for comment in SQL if comment.startswith(start))
    return matches[0]


USED: set[str] = set()


class Server:
    def __init__(self) -> None:
        self.directory: Path | None = None
        self.url = os.environ.get("EL_PG", "")
        if self.url:
            return
        if not (shutil.which("initdb") and shutil.which("pg_ctl")):
            raise RuntimeError("no EL_PG and no initdb on PATH")
        self.directory = Path(tempfile.mkdtemp(prefix="el-pg-"))
        data, log = self.directory / "data", self.directory / "log"
        subprocess.run(["initdb", "-D", data, "-U", "el", "-A", "trust", "--no-sync"], check=True, stdout=subprocess.DEVNULL)
        options = f"-c listen_addresses='' -c unix_socket_directories='{self.directory}' -c fsync=off"
        subprocess.run(["pg_ctl", "-D", data, "-l", log, "-w", "-o", options, "start"], check=True, stdout=subprocess.DEVNULL)
        self.url = f"host={self.directory} user=el dbname=postgres"

    def stop(self) -> None:
        if self.directory:
            subprocess.run(["pg_ctl", "-D", self.directory / "data", "-m", "immediate", "stop"], stdout=subprocess.DEVNULL)
            shutil.rmtree(self.directory, ignore_errors=True)


class Session:
    """One psql connection. send() starts a statement; receive() waits for its rows."""

    def __init__(self, url: str, schema: str) -> None:
        self.process = subprocess.Popen(
            ["psql", "-XqAt", "-F", "|", url], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1
        )
        self.run(f"SET search_path = {schema}, public")
        self.pid = self.run("SELECT pg_backend_pid()")[0]

    def send(self, sql: str, *values: object) -> None:
        assert self.process.stdin
        bound = " ".join("'" + str(value).replace("'", "''") + "'" for value in values)
        self.process.stdin.write(f"{sql}\n" + (f"\\bind {bound} \\g\n" if values else ";\n") + "\\echo <done>\n")
        self.process.stdin.flush()

    def receive(self) -> list[str]:
        assert self.process.stdout
        rows: list[str] = []
        for line in self.process.stdout:
            if line.strip() == "<done>":
                break
            rows.append(line.rstrip("\n"))
        failures = [row for row in rows if row.startswith("ERROR:")]
        if failures:
            raise RuntimeError(failures[0])
        return rows

    def run(self, sql: str, *values: object) -> list[str]:
        self.send(sql, *values)
        return self.receive()

    def close(self) -> None:
        assert self.process.stdin and self.process.stdout
        self.process.stdin.close()
        self.process.wait(timeout=10)
        self.process.stdout.close()


class BackendShapes(unittest.TestCase):
    server: Server
    count = 0

    def setUp(self) -> None:
        BackendShapes.count += 1
        self.schema = f"el_shapes_{os.getpid()}_{BackendShapes.count}"
        admin = Session(self.server.url, "public")
        self.addCleanup(admin.close)
        self.addCleanup(admin.run, f"DROP SCHEMA {self.schema} CASCADE")
        admin.run(f"CREATE SCHEMA {self.schema}")
        admin.run(f"SET search_path = {self.schema}, public")
        for statement in filter(None, (part.strip() for part in SCHEMA.split(";\n"))):
            admin.run(statement)
        self.watch = admin

    def session(self) -> Session:
        session = Session(self.server.url, self.schema)
        self.addCleanup(session.close)
        return session

    def wait_until_blocked(self, session: Session) -> None:
        for _ in range(200):
            if self.watch.run(f"SELECT cardinality(pg_blocking_pids({session.pid}))") != ["0"]:
                return
            time.sleep(0.01)
        self.fail("the competing statement never waited")

    def test_a_state_moves_once(self) -> None:
        move = shape("Move one order")
        first, second = self.session(), self.session()
        first.run("BEGIN")
        self.assertEqual(len(first.run(move, 1, 1)), 1)
        second.send(move, 1, 1)
        self.wait_until_blocked(second)
        first.run("COMMIT")
        self.assertEqual(second.receive(), [])

    def test_one_owner_always_remains(self) -> None:
        lock, count = shape("Keep one owner"), shape("Then count in a later statement")
        leave = "DELETE FROM members WHERE tenant_id = 1 AND name = $1"
        first, second = self.session(), self.session()
        first.run("BEGIN")
        first.run(lock, 1)
        self.assertEqual(first.run(count, 1), ["2"])
        first.run(leave, "ana")
        second.run("BEGIN")
        second.send(lock, 1)
        self.wait_until_blocked(second)
        first.run("COMMIT")
        second.receive()
        self.assertEqual(second.run(count, 1), ["1"], "the second writer must see the first removal")

    def test_a_repeat_waits_and_reads_the_first_answer(self) -> None:
        claim, read = shape("Claim the key"), shape("No row came back")
        first, second = self.session(), self.session()
        first.run("BEGIN")
        self.assertEqual(first.run(claim, 1, "pay", "k1", "30.00"), ["k1"])
        second.run("BEGIN")
        second.send(claim, 1, "pay", "k1", "30.00")
        self.wait_until_blocked(second)
        first.run("UPDATE requests SET answer = 'R-1' WHERE key = 'k1'")
        first.run("COMMIT")
        self.assertEqual(second.receive(), [])
        self.assertEqual(second.run(read, 1, "pay", "k1", "30.00"), ["t|R-1"])
        self.assertEqual(second.run(read, 1, "pay", "k1", "40.00"), ["f|R-1"])
        self.assertEqual(second.run(claim, 2, "pay", "k1", "30.00"), ["k1"], "another tenant may use the same key")

    def test_a_refused_attempt_gives_its_key_back(self) -> None:
        claim = shape("Claim the key")
        first, second = self.session(), self.session()
        first.run("BEGIN")
        first.run(claim, 1, "pay", "k2", "30.00")
        second.send(claim, 1, "pay", "k2", "30.00")
        self.wait_until_blocked(second)
        first.run("ROLLBACK")
        self.assertEqual(second.receive(), ["k2"])

    def test_pages_cover_every_row_through_the_index(self) -> None:
        page = shape("One page, newest first")
        session, seen, cursor = self.session(), [], ("infinity", 0)
        while True:
            rows = [row.split("|") for row in session.run(page, 1, *cursor)]
            seen += [row[0] for row in rows[:50]]
            if len(rows) <= 50:
                break
            cursor = (rows[49][1], rows[49][0])
        self.assertEqual((len(seen), len(set(seen))), (20000, 20000))
        session.run("SET plan_cache_mode = force_generic_plan")
        session.run(f"PREPARE page (int, timestamptz, int) AS {page}")
        plan = "\n".join(session.run("EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF) EXECUTE page (1, '2026-03-01', 0)"))
        self.assertIn("Index Cond: ((tenant_id = $1) AND (ROW(opened_at, id) < ROW($2, $3)))", plan)
        self.assertNotIn("Sort", plan)
        optional = page.replace("(opened_at, id) < ($2, $3)", "($2 IS NULL OR (opened_at, id) < ($2, $3))")
        session.run(f"PREPARE loose (int, timestamptz, int) AS {optional}")
        plan = "\n".join(session.run("EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF) EXECUTE loose (1, '2026-03-01', 0)"))
        self.assertIn("Rows Removed by Filter", plan, "the optional filter is the slow control")

    def test_workers_share_jobs_and_a_late_one_cannot_finish(self) -> None:
        claim, finish = shape("Claim a few jobs"), shape("Finish only while the lease")
        first, second, late = self.session(), self.session(), self.session()
        first.run("BEGIN")
        mine = [row.split("|") for row in first.run(claim)]
        theirs = [row.split("|") for row in second.run(claim)]
        self.assertEqual((len(mine), len(theirs)), (20, 10), "the second worker skips locked rows instead of waiting")
        self.assertFalse({row[0] for row in mine} & {row[0] for row in theirs})
        first.run("COMMIT")
        job, lease = mine[0][0], mine[0][3]
        late.run(f"UPDATE jobs SET leased_until = now() - interval '1 second' WHERE id = {job}")
        reclaimed = [row.split("|") for row in second.run(claim)]
        self.assertEqual([row[0] for row in reclaimed], [job])
        self.assertEqual(first.run(finish, job, lease), [], "the first worker lost its lease")
        self.assertEqual(second.run(finish, job, reclaimed[0][3]), [job])

    def test_a_claim_keeps_its_limit_under_any_plan(self) -> None:
        claim, session = shape("Claim a few jobs"), self.session()
        for node in ("hashagg", "hashjoin", "mergejoin", "sort", "material", "memoize", "indexscan", "bitmapscan", "indexonlyscan"):
            session.run(f"SET enable_{node} = off")
        session.run("BEGIN")
        self.assertEqual(len(session.run(claim)), 20)
        session.run("ROLLBACK")
        limited = re.search(r"SELECT id FROM jobs.*?SKIP LOCKED", claim, re.S)
        assert limited
        repeated = session.run(f"UPDATE jobs SET attempts = attempts + 1 WHERE id IN ({limited[0]}) RETURNING id")
        self.assertEqual(len(repeated), 30, "the subquery form is the control: it runs again and takes every job")

    def test_ranges_never_overlap(self) -> None:
        session = self.session()
        session.run("INSERT INTO stays VALUES (1, '[2026-01-01, 2026-01-03)')")
        session.run("INSERT INTO stays VALUES (1, '[2026-01-03, 2026-01-04)')")
        with self.assertRaisesRegex(RuntimeError, "conflicting key value"):
            session.run("INSERT INTO stays VALUES (1, '[2026-01-02, 2026-01-05)')")

    def test_zz_every_statement_was_exercised(self) -> None:
        self.assertEqual(set(SQL) - USED, set())


if __name__ == "__main__":
    try:
        BackendShapes.server = Server()
    except (RuntimeError, subprocess.CalledProcessError) as error:
        print(f"blocked: {error}", file=sys.stderr)
        sys.exit(2)
    try:
        outcome = unittest.main(exit=False).result
    finally:
        BackendShapes.server.stop()
    sys.exit(not outcome.wasSuccessful())
