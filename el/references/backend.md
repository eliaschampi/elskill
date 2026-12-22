# Backend

For server operations, SQL, schema, jobs and integrations. The SQL is PostgreSQL and every block runs in EL's own tests. Copy the shape, keep the project's names and numbers. Check `SHOW server_version` before using a feature with a version beside it.

## Contents
- Write operations
- Change state
- Rules across rows
- Retries that act once
- Lists and queries
- Schema and migrations
- Tenants and access
- Contracts and errors
- Jobs and outside systems
- Load
- Prove it

## Write operations

Name the invariant, who competes for it, what a retry does and what a failure answers. Then follow one path:

```text
parse -> begin -> authorize -> claim or lock what decides -> decide -> write fact, audit, outbox -> commit -> answer
```

- **B11. One transaction per atomic unit.** Pass it to every participant; the root connection inside the callback escapes it. Success means the commit succeeded.
- **B12. Decide on facts nobody can change meanwhile.** A read followed by a write is a race. Use a conditional write, a lock every competing writer takes, or serializable isolation.
- **B13. Wait for nothing outside while a transaction is open.** Commit, call, then re-enter and check the facts again. A timeout means unknown, not failed.
- **B14. Bound contention.** Lock in a stable order. Set lock, statement and idle-in-transaction timeouts. After `40001` or `40P01` repeat the whole transaction a limited number of times.

## Change state

```sql
-- Move one order, only from the state that allows it
UPDATE orders SET state = 'paid', paid_at = now()
WHERE tenant_id = $1 AND id = $2 AND state = 'open'
RETURNING id, paid_at;
```

- **B17. No row has several meanings:** missing, hidden, stale or already done. Read once more to tell them apart and answer what the contract says.

## Rules across rows

| Rule | Mechanism |
| --- | --- |
| One per key, one active per owner | `UNIQUE`, or a partial unique index |
| Both sides in one tenant | Composite foreign key `(tenant_id, customer_id)` |
| Ranges never overlap | `EXCLUDE USING gist`; from 18, `UNIQUE (room_id, during WITHOUT OVERLAPS)`. Plain columns beside the range need `btree_gist` |
| At least one, at most N, a sum within a limit | Lock a row all writers share, then read |

```sql
-- Keep one owner: lock first
SELECT id FROM tenants WHERE id = $1 FOR UPDATE;
-- Then count in a later statement, which sees what the previous holder committed
SELECT count(*) FROM members WHERE tenant_id = $1 AND role = 'owner';
```

This works at READ COMMITTED, where each statement takes a fresh snapshot. Rows joined in the locking statement itself date from before the wait. At REPEATABLE READ the snapshot stays old. Every path that can break the rule takes the same lock: role changes, removals and transfers.

## Retries that act once

- **B16. A retry returns the first result.** When the operation creates one row, put the key on that row: `UNIQUE (tenant_id, request_key)`, insert with `ON CONFLICT DO NOTHING` and read the winner. A unique error would abort the transaction. Otherwise keep a table of requests:

```sql
-- Claim the key. A competing attempt waits here until the first one commits or rolls back
INSERT INTO requests (tenant_id, operation, key, intent) VALUES ($1, $2, $3, $4)
ON CONFLICT (tenant_id, operation, key) DO NOTHING
RETURNING key;
-- No row came back: this is a repeat
SELECT intent = $4 AS same_intent, answer FROM requests
WHERE tenant_id = $1 AND operation = $2 AND key = $3;
```

The order carries the guarantee:
1. Authorize. A stored answer is private too.
2. Claim the key. Same intent, field by field: return the stored answer. Another amount, target or person: conflict.
3. Only then check state and balance. A repeated payment must not fail because the first one settled the debt.
4. Store the answer in the same transaction and keep it as long as a client may retry. A refusal rolls the key back.

The client keeps the key together with the exact payload it sent. A changed payload gets a new key, once the outcome of the first is known.

## Lists and queries

```sql
-- One page, newest first. Index: (tenant_id, opened_at DESC, id DESC)
SELECT id, opened_at, state FROM tickets
WHERE tenant_id = $1 AND (opened_at, id) < ($2, $3)
ORDER BY opened_at DESC, id DESC LIMIT 51;
```

- **B41. Page by key.** The first page leaves the comparison out. Row 51 says there is more. The cursor carries the last row's sort values and belongs to one filter and order; refuse a damaged one. Sort columns are `NOT NULL`.
- Build the statement from the filters present. One statement with `$2 IS NULL OR …` loses the index once the plan is generic.
- **B40. One question, one statement.** Load the children of a page together with `= ANY($1)`, a lateral join or a JSON aggregate. Filter and page parents first.
- **B42. Index real paths:** equality columns, then the sort. Partial indexes suit the active few. Each index slows writes. Read `EXPLAIN (ANALYZE, BUFFERS)` with production-like rows; it executes the statement, writes included.

## Schema and migrations

- **B1. One schema owner.** Generate or verify application types against it.
- **B3. Relations and anything people filter, sort or add are columns.** JSON holds documents nobody queries inside.
- **B4. Name each constraint** and map the name to a domain error. The allowed values in a check, the type and the code are one set.
- **B2. Identity is opaque.** `uuidv7()` from 18 keeps inserts local.
- **B6. Posted facts are corrected by new records,** never rewritten: money, stock, audit.
- **B7. Derive balances and status** from facts. A stored figure needs a measured reason, one updater and a way to reconcile. Keep the cost and price of the day with the fact; later prices do not rewrite history.
- **B8. Exact amounts.** State currency, unit, scale, rounding and where it happens, and refuse overflow. If totals are sums of rounded lines, round each line once and add those.
- **B15. Sequences leave gaps.** A number that must roll back with its document comes from `UPDATE counters SET last = last + 1 … RETURNING last` in the same transaction.
- **B9. A migration that was released, deployed or ran on kept data is immutable,** and so is one whose history you cannot establish. On a live table: set `lock_timeout`, add constraints `NOT VALID` and validate later, create indexes `CONCURRENTLY` outside a transaction, backfill in batches. Between versions: expand, deploy code that handles both, backfill, verify, switch reads, contract. Rehearse on production-like rows with both versions running and write down the way back from a failure; a down migration does not restore data.
- **B10. Triggers guard storage invariants,** on every path that changes them. They never hide authorization or outside work.
- From 18: `RETURNING old.*, new.*` for audit rows. From 19: `ON CONFLICT … DO SELECT` to insert or return in one statement, `REPACK (CONCURRENTLY)`, `WAIT FOR LSN` to read your own write from a replica.

## Tenants and access

- **B5. Tenant scope everywhere:** queries, foreign keys, caches, jobs, files and idempotency keys. Resolve membership on the server.
- With row security, the runtime role owns no table and has no `BYPASSRLS` or superuser, not even through membership. Connect as that role, because `SET ROLE` can be reset. A view runs with its owner's rights unless it says `security_invoker = true`. Use `FORCE`, both `USING` and `WITH CHECK`, and `set_config(name, value, true)` inside the transaction. Test a missing context, a wrong one and a reused connection.
- A `SECURITY DEFINER` function lives in a schema others cannot write, fixes `search_path`, qualifies every name, builds no SQL from text, revokes `PUBLIC` in the transaction that creates it and returns the minimum.
- **B18. Classify every entry point** as public, signed in or privileged. Actions, endpoints and workers get the same policy as the page.
- **B19. One policy per decision,** evaluated with stored facts and again inside the transaction when access could be revoked meanwhile. **B20.** Check capabilities from the project's catalog, never role names. Nobody grants a right they do not hold.
- **B21. The server sends what the interface may offer** (`can_void`). It is a hint and the write checks again.
- **B22. Scope the lookup itself,** so another tenant's record is simply not found.

## Contracts and errors

- **B23. Bound input** at the edge: size, range, nesting, count, unknown fields. Deserializing and loading from storage use the same validating constructor.
- **B24. One error shape** with a stable code, the field when there is one, and an id that finds the log. **B25.** Map constraint names and SQLSTATE, never message text.
- **B26. One wire contract,** with generated or checked consumers, changed together with them. A second entry point (API, CLI, agent tool) adapts its input to the existing operation; compare outcomes and effects through both, a denied call included.
- **B27. Lossless on the wire:** exact amounts, instants with offsets, dates as dates, large ids as strings. Test what travels; a generated type proves nothing.
- **B38. Select public fields by name.** Never serialize the stored row.

## Jobs and outside systems

```sql
-- Claim a few jobs, then commit before doing the work
WITH due AS ( -- runs once; written as IN (…) it may run again per row and claim past the limit
	SELECT id FROM jobs
	WHERE done_at IS NULL AND run_at <= now() AND (leased_until IS NULL OR leased_until < now())
	ORDER BY run_at LIMIT 20 FOR UPDATE SKIP LOCKED)
UPDATE jobs SET lease = gen_random_uuid(), leased_until = now() + interval '1 minute', attempts = attempts + 1
FROM due WHERE jobs.id = due.id
RETURNING jobs.id, kind, payload, lease;
-- Finish only while the lease is still yours
UPDATE jobs SET done_at = now() WHERE id = $1 AND lease = $2 AND leased_until > now()
RETURNING id;
```

- **B28. Enqueue in the transaction of the fact.** Assume every job runs twice. Each result written by a worker checks its lease. An expired lease is claimed again, never extended back to life.
- **Many steps:** save each finished step under `(job_id, step)` with its result. A retry skips what is saved.
- **B29. An unknown outcome is looked up before it is repeated:** the provider's idempotency key or status query. A lease cannot undo a sent effect. What stays unknown goes to a person.
- **B30. Store issued bytes once** (signed document, invoice, receipt). Retries send those bytes; a changed document is a new one.
- **B31. Bound every call:** connect and response deadlines, which errors repeat, attempts, backoff with jitter. Honor the provider's limits.
- Incoming webhooks: verify the signature over the raw body, store the event id under a unique key, answer, then work from the stored row. Events repeat and arrive out of order.

## Load

- **B32. Expensive work gets its own limit** on CPU, memory, queue length and parallelism, off the event loop. **B37.** Reserve the limit before the work, with keys an attacker cannot multiply.
- **B43. Profile before caching.** A cache has the tenant in its key, a bound, invalidation and a stated staleness. Cached permissions also need revocation.
- **B44. Everything opened is bounded and closed:** pools, bodies, tasks, streams. Cancel with the caller where safe and drain on shutdown. **B39.** Refuse a bad configuration at startup.
- Watch latency, errors, saturation and the age of the oldest job. Labels carry no secret and no id.

## Prove it

- **B45. Test on the production engine with runtime privileges:** rollback, a failed commit, isolation, repeats, a denied and a cross-tenant call. For a race, hold one transaction open while the other arrives; starting two at once proves nothing.
- **B46. Expected values come from the contract.** Assert what callers and stored rows show.
- **B47. Destructive setup runs only on disposable databases,** and no test reaches a live provider. Confirm the target: the app's `DATABASE_URL` is not one.
