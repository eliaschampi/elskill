# Rust

Take versions and features from `rust-toolchain.toml`, the manifests and the lockfile. axum, SQLx, Tokio and GPUI change signatures between minor versions, so read the installed crate before using an unfamiliar one.

## Contents
- Types that hold the rule
- Requests and transactions
- SQLx
- Async work
- Checks

## Types that hold the rule

```rust
/// An amount in cents, never negative.
#[derive(Debug, Clone, Copy, PartialEq, serde::Deserialize)]
#[serde(try_from = "String")]
pub struct Cents(i64);

impl TryFrom<String> for Cents {
	type Error = &'static str;

	fn try_from(text: String) -> Result<Self, Self::Error> {
		let (whole, cents) = text.split_once('.').ok_or("two decimals expected")?;
		if cents.len() != 2 || !whole.bytes().chain(cents.bytes()).all(|byte| byte.is_ascii_digit()) {
			return Err("two decimals expected");
		}
		let whole: i64 = whole.parse().map_err(|_| "too large")?;
		let cents: i64 = cents.parse().map_err(|_| "too large")?;
		whole.checked_mul(100).and_then(|whole| whole.checked_add(cents)).map(Self).ok_or("too large")
	}
}
```

- A plain derived `Deserialize` would skip that constructor. Loading from the database goes through it too. Test the invalid value through deserialization.
- An enum with data for exclusive states, `match` without `_`, `let … else` for early refusal, checked arithmetic for amounts and sizes.
- Errors: one enum per boundary, mapped to a status by an exhaustive match. `?` carries the rest to one place that logs. `unwrap` belongs to tests and to invariants named in `expect`.
- Borrow inputs and own what a task keeps. A `clone` or `Arc<Mutex<_>>` added to satisfy the compiler hides an ownership question.
- A trait needs a second implementation or a test that cannot use the real one. A crate needs a second consumer or an enforced direction.
- Prefer `#[expect(lint, reason = "…")]` to `allow`: it warns when the reason disappears. Each `unsafe` block says which invariant makes it sound and who keeps it.
- Secrets have no ordinary `Debug` or `Serialize`, nested types included.

## Requests and transactions

axum runs extractors in argument order and the body comes last. An extractor that opens a transaction therefore holds a connection while a slow client uploads. Extract identity and metadata, read the bounded body, then begin. Or write one `FromRequest` that does it in that order. Identity, rate limit, body limit and a read deadline belong to the layer before the handler.

Then: context, facts, policy, write, audit and outbox, commit, answer. Every route states its permission in a way a new route cannot forget, and a test walks the routes.

## SQLx

- Prefer checked macros where the project uses them. Regenerate `.sqlx` with the project's command. The macros do not check whether a bound parameter may be null.
- Run each query on the transaction, `&mut *tx`. A call on the pool leaves both the transaction and its tenant context.
- `RETURNING` the public projection. Treat an optional row and the affected count as the operation defines them. An override to non-null needs an invariant and a test.
- Dynamic filters use `QueryBuilder` with bound values, and identifiers come from a list.
- A dropped transaction rolls back. A client that disconnected does not prove that the commit failed.

## Async work

```rust
async fn hash(limit: Arc<Semaphore>, input: Vec<u8>) -> Result<u64, Busy> {
	let permit = limit.try_acquire_owned().map_err(|_| Busy)?;
	let work = tokio::task::spawn_blocking(move || {
		let _permit = permit; // released when the work ends, even if the caller stops waiting
		input.iter().map(|byte| u64::from(*byte)).sum()
	});
	work.await.map_err(|_| Busy)
}
```

- Blocking or heavy work leaves the executor and takes a permit first. A started blocking task cannot be aborted; a timeout only stops waiting. Give a long one a flag to check or a process to kill.
- No synchronous lock guard lives across `.await`.
- Channels and fan-out have bounds. Someone holds each `JoinHandle` or `JoinSet`, sees its failure and cancels it. See [Runtime](runtime.md).
- Shutdown: stop accepting, stop claiming jobs, drain within a limit, leave the rest recoverable.

## Checks

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

Use the features and targets CI uses. Test a refused input, a failed commit and a cancelled request. Tests that race hold one side with a barrier or an open transaction. Copies of one package need separate target directories, or a stale build answers for the wrong copy.
