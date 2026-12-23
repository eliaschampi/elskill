# Architecture

For new apps and packages, layout, boundaries, dependencies, refactors, migrations, performance claims and review.

## Contents
- Give each decision one owner
- Lay it out by capability
- Grow when something hurts
- Refactor and migrate
- Dependencies
- Turn rules into checks
- Measure
- Review
- Documents

## Give each decision one owner

| Decision | Owner | Not enough |
| --- | --- | --- |
| Uniqueness, references, allowed values, no overlap | Database constraint | A check before the write |
| Calculations, transitions, policies | Pure function or validated type | The rule repeated in a handler or component |
| Who may do it | Policy called inside the operation | A hidden button |
| Valid input | Parser at the edge | Checks spread through the code |
| Steps, transaction, effects | One operation per use case | A layer that only forwards |
| What travels | One contract with generated or checked consumers | Two hand-written types |
| Derived figures | Query, view or derivation | A stored copy nobody reconciles |

- **A8. Split at a reason to change,** not at a line count. When a shared helper starts asking who called it, return each policy to its owner and share only the mechanism.
- **A9. Try removing the abstraction.** Which caller would regain a decision, an ordering rule or a lifetime? If only forwarding disappears, inline it.
- **A10. Hide sequencing behind the caller's operation.** Interchangeable implementations pass the same cases for absence, failure and promised effects. A fake that overwrites duplicates cannot prove that a store rejects them. Readers depend on lookup alone. A variant that cannot keep a promise narrows the contract instead of pretending.
- **A11. Use the smallest pattern that covers today's cases.** An exhaustive branch for a closed set. A strategy only when a current caller supplies behavior.
- **A13. One write path** per fact. Local effects share its transaction. An in-process event is not durable delivery.

## Lay it out by capability

Keep an existing project's accepted layout. A new one starts with a working flow and names what the product does:

```text
src/
  main            wires configuration, adapters and lifetimes, once per executable
  orders/         one capability
    order         types and pure rules; imports no database, transport or widgets
    place         one operation: authorize, decide, commit
    store         its queries
    place.test
  billing/
  http/           parses requests, calls operations, maps results
  db/             pool, transaction helper, migrations
```

- Dependencies point toward the rules: entry point, operation, domain.
- A capability exposes operations. Others call those or a published read model, never its tables. When two import each other, find the decision that needs both and give it one owner.
- Change history shows cohesion better than size. Files that always change together belong together. A file that changes for unrelated reasons holds two things.
- Begin with functions in one file. Folders, interfaces and packages arrive with the second reason to change.
- One command runs every check for people, agents and CI.

## Grow when something hurts

Start with one deployable and one database. They keep transactions, refactors and tests cheap.

Do the arithmetic before drawing boxes: requests per second at the peak, rows after three years, bytes per row, the share of the largest customer. One PostgreSQL primary on ordinary hardware commits thousands of small transactions and answers tens of thousands of indexed reads per second. Below that, a second system adds ways to fail and no capacity. Most slowness comes from the shape of a query or a contended row.

Each step below needs its signal, measured or observed.

| Signal | Next step | Not yet |
| --- | --- | --- |
| One change touches many folders | Move the decision to one owner | A shared package |
| A second program needs the rule | A package with enforced dependency direction | A service |
| A request waits on a slow or unreliable system | A row in the same transaction, a worker, a status people can see | A broker |
| Many steps must survive a crash | One row per finished step, resumed from the last | A workflow platform |
| Reads of one figure dominate | An index, then a projection with an owner and a repair path | A cache nobody invalidates |
| One tenant slows the others | Limits, queues and pools per tenant | A database for each |
| A part needs its own scale, isolation or release | A separate process with a versioned contract | Splitting the rest |

## Refactor and migrate

- **A5. One observable slice.** Choose a real change that is hard today. Make the smallest cut that relieves it and leaves a working system. Show where that change lands before widening. If its owner already contains it, leave the structure alone. Respect recorded decisions, or say why the outcome needs one reopened. Keep internal rewrites, public API breaks and visual-identity changes in separate cuts unless the user bundles them. A new look needs their yes (D2). Stop expanding once the requested outcome and contracts hold.
- **A12. Finish the cutover.** When only the implementation changes, keep the public contract and its capability intact behind it. Land structure apart from behavior: unchanged results prove the first, a check that failed before proves the second. Move every caller and delete the old path in the same change when they ship together. For libraries, APIs, jobs or stored data with external consumers on another release cycle, a symbol with no local caller is not dead code: trace how consumers reach it, verify at least one real consumer or contract suite against the new code before closing the cutover, and name the evidence that retires compatibility. A list of exceptions may only shrink.

## Dependencies

- **A15. Make each one earn its cost.** First check the platform, the standard library and what is installed. Then the exact package and publisher in the registry, known vulnerabilities, compatibility, maintenance, license, weight, install scripts and lockfile diff. Enable only the features used. A second tool for the same concern needs a distinct constraint or a cutover plan.

## Turn rules into checks

- **A14. Enforce what matters** with the narrowest type, constraint, privilege, lint or test, on every path that can bypass it. A private constructor does not protect a type whose deserializer skips it.
- Good first checks: dependency direction, generated contracts (`git diff --exit-code` after regenerating), literal colors outside the token owner, migration lint, secrets, a budget tied to a measured baseline.
- A changed gate must reject a violation, accept a control and fail when the checker itself breaks.

## Measure

- **A24. Measure the bottleneck.** Take the budget from the task or the current baseline, never from another product. Hold workload, environment and metric fixed, and compare the output, completed work and errors as well as latency. Separate cold from steady. Report the command and the spread; a gain within the noise is unproven. No gain comes from skipping a permission, a fresh fact or accessibility.

## Review

- **A25. Review behavior and structure.** Edit only if asked. Each finding gives the trigger, the consequence, the location and the rule. Read the whole diff for missed consumers, second owners, orphaned paths, weakened checks and growth without a caller. Separate confirmed defects from questions. Cite the EL version with a rule ID. For a design that is hard to undo, give a fresh agent only the design document and the code: it first writes what it understands, and a wrong summary is a finding.

## Documents

- **A16. Keep the reason beside its owner:** invariants, tradeoffs, the external clause being followed, a deliberate gap with a searchable tag.
- **A22. Record a consequential decision** where decisions already live: context, choice, rejected alternative, reason, and what would reopen it.
- A new product states who it serves, the job it does and the signal of success in its spec or README. The first slice moves that signal.
- AGENTS.md or CLAUDE.md holds what the code cannot show: commands, exclusions, owners that are hard to find. Descriptions of the folder tree cost context and do not help. One file is the owner; others import it.
- A status note records the revision, command, result, limits and next step. Check the repository again before resuming. Link to a rule instead of restating it.
