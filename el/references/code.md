# Code

For any change that adds or moves logic. Language files add only what is particular to them.

## Find before writing

The usual defect is a second copy. Search three ways: the noun in the data (`ticket`, `customer_id`), the verb a caller would use (`settle`, `owed`) and a sentence or number people see. Names differ, so open the closest match and one of its callers. Change a generated file through its source.

| You found | Then |
| --- | --- |
| The same question answered | Call it |
| Most of the answer | Extend it where it lives, for every caller |
| Equal values with a different reason to change | Keep both, each named after its reason |
| Something nobody calls, or that breaks the current rule | It is no precedent |

**Reuse the decision, batch the data.** Calling `totalOf(ticket)` for each row of a list also repeats its queries. Load what the page needs in one statement and pass it to the function that decides.

## Shape the data first

**A closed set is one table.** Labels, order, transitions, filters and exports read it. Adding a case is one line plus the errors the compiler shows you.

```ts
export const STATES = {
	received: { label: 'Received', open: true, next: ['repair'] },
	repair: { label: 'In repair', open: true, next: ['ready'] },
	ready: { label: 'Ready to collect', open: false, next: [] },
} as const satisfies Record<string, { label: string; open: boolean; next: readonly string[] }>
export type State = keyof typeof STATES
```

A branch over the set handles every case by name. An unknown value is an error, never the last label. The database check, the type and the table must accept the same values.

**A state is one case with only its own fields.** `{ loading, error?, data? }` allows eight combinations and most are false.

```ts
type Load<T> = { is: 'loading' } | { is: 'failed'; why: Failure } | { is: 'ready'; data: T; at: Date }
```

**Input is parsed once.** One function at the edge returns a type that can only hold valid values. Nothing past it checks again.

**Numbers carry their unit** in the name or type: `amountCents`, `timeoutMs`. Money is integer minor units or decimal, rounded once at a point the business names. An instant, a calendar date and a business time zone are three different things; "today" needs the zone.

**Repeated lookup gets an index.** Build a map once instead of searching a list inside a loop.

## Write the function

Read facts, decide, write, answer. Keep the decision a pure function, so its cases test in microseconds.

```ts
export function collect(db: Db, actor: Actor, id: TicketId): Ticket {
	authorize(actor, 'ticket.collect')
	return atomic(db, () => { // one transaction that locks what it decides on
		const ticket = getTicket(db, actor.shop, id)
		const collected = leaveShop(ticket, owedOn(db, ticket)) // pure: the next ticket, or a refusal
		saveTicket(db, collected)
		return collected
	})
}
```

- Refuse early. The main path stays at one level of indentation.
- A comment that announces a section is a function waiting for that name.
- A boolean argument that selects behavior is two functions.
- Name what it answers, in the product's words. If only `process`, `handle`, `data` or `manager` fits, the responsibility is still unclear.
- Comment the reason, the unit or the clause it follows. Leave out what changed and what the next line does.

## Say no clearly

- An expected refusal is one of a closed set of codes. One place maps codes to the transport.
- An unexpected failure travels to one boundary that logs the cause and answers without details. Another release may send a code you do not know: show the general message.
- Catch only to retry, translate, add context or release something. An empty list or a default in place of a failure is a false statement.
- A state that cannot happen gets an assertion, not a fallback.

## Get speed from the shape

- One question, one round trip. Filter, sort, add and page where the data lives.
- Cost follows what the screen shows, never what the table holds.
- Everything that can grow has a limit and a stated behavior at that limit: input, lists, queues, retries, waits, caches, parallel work.
- Start independent waits together, with a cap.
- A cache comes last. It needs a measured cost, an owner that invalidates it and the tenant in its key.
- In a hot loop, keep data contiguous, avoid allocating per item and cross slow boundaries in batches. Measure before and after.

## Write tests that can fail

- Drive the operation callers use. Work out expected values by hand from the requirement.
- For model or service decisions, replay sanitized replies through the real parser and policy offline, writes disabled. Check proposed effects and refusals (unknown ID, tie). Try A → B → A in one process to expose leaked state. Recheck authority before live writes.
- Make an intermittent failure repeat, or bisect from a version that worked. After the fix, rerun the original case and its neighbors.
- Break the rule once and watch the test fail.
- Try just below, at and just above each limit, then empty, ties, a repeat, the wrong person, and two at once where order matters.
- Generate cases for conversions and state machines: a round trip returns the original, parts add up to the total, no sequence reaches a forbidden state.
- Use the real database and your own modules. Replace only what you do not own: network, clock, randomness. Wait for an event, never for an amount of time.

## Subtract

Volume predicts decay. Run `scripts/scan.sh`, read the diff as its next maintainer and delete from it:

- a pass-through wrapper, an unused internal option, an interface with one implementation
- a check the type already makes, a fallback for an impossible state (keep fallbacks required by supported targets)
- comments that retell the code
- the internal path your change replaced, with its copy, flags and tests—never public package exports or external contracts without a cutover plan (A12)
