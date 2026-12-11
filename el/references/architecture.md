# Architecture rules

Rules A4-A5, A8-A16, A20, A22-A25. The core rules (A1-A3, A6-A7, A17-A19, A21) live in SKILL.md.

## Contents
- Ownership map
- Structure rules
- Slice and handoff
- Decide, bound, measure
- Review protocol
- Gates

## Ownership map

| Responsibility | Owner | Boundary |
| --- | --- | --- |
| Referential integrity, uniqueness, row predicates | Database constraints | Friendly prechecks cannot replace concurrent enforcement |
| Pure calculations, domain transitions | Domain functions, validated types | No HTTP, UI, or storage dependency; client-only tools may own local computation |
| Authorization | Policy at the trusted operation | A UI capability is only a hint to a caller |
| Input syntax and bounds | Trust-boundary parser | Storage-dependent facts stay transactional |
| Use-case orchestration | Existing handler, action, or application service | Owns atomicity and effects; no pass-through layers |
| Wire representation | Existing schema or contract | Generate or verify consumers; expose only intended fields |
| Derived data | Query, view, or reactive derivation | Persist projections only with a need and a consistency strategy |
| Tenancy, secrets, transactions, limits | Shared infrastructure boundary | Prevent bypass with types, privileges, or checks |
| Presentation and interaction | Existing design system and UI | Authorization and server-backed invariants stay on the server |

## Structure rules

- **A4. Match the repository.** File names and folder layouts are conventions, not prerequisites. New app or reorganized docs/folders: read structure.md.
- **A8. Split at a reason to change.** When a shared helper starts branching on who called it, try changing one caller's policy. If the other must stay fixed, return each policy to its owner and share only the mechanism they still need. A private function can separate calculation from I/O inside the existing module.
- **A9. Try removing the abstraction.** Which caller would regain a decision, ordering constraint or resource lifetime? Inline a private wrapper if only forwarding disappears. Shape a dependency around the operation its consumer uses. A reader should be able to depend on lookup without implementing writes.
- **A10. Hide complexity behind the caller's operation.** Keep sequencing and recovery private. Test through that interface. For interchangeable implementations, run the same cases for absence, failure and promised effects. A fake that overwrites duplicates cannot establish that a store rejects them. If a variant cannot honor the promise, narrow the shared contract or expose the differing capability explicitly.
- **A11. Choose the smallest pattern that covers today's cases.** Use a branch or exhaustive match for a closed set of variants. Introduce a strategy when an existing caller needs to supply behavior independently. For either shape, change one real variant and trace which callers would need edits. Reuse the project's existing mechanism when it passes that test.
- **A12. Complete the cutover.** When only the implementation changes, keep the public contract available to existing and new callers. Replace the old logic behind it. For material refactors or migrations compare observable results on the same inputs before and after, accounting for intended differences. Land structural steps apart from behavior changes so each carries its own proof: unchanged results for a structural step, a check that failed before it for a behavior change. A fix removes the incorrect behavior from selectable paths.
  - When retiring a contract, update its callers and remove the old entry point in the same change if all supported uses can migrate together. For clients, jobs or data on another release cycle, trace how they reach it, including configuration or persisted names where relevant. Exercise a representative old caller or input against the replacement.
  - Apply a shrinking set of checked exceptions only to a path designated for retirement. Give it an owner and a removal condition backed by deployment or data evidence for the last supported use.
- **A13. One authoritative write path.** Required local effects share its transaction. Independent external effects need explicit delivery semantics and durable handoff; an in-process event is not durable delivery.
- **A14. Turn guarantees into checks.** Narrowest useful type, constraint, privilege, lint, contract check, or behavioral test. Cover every construction and bypass path (a private constructor does not protect a type whose deserializer skips it). Cover affected finite contract cases exhaustively when cheap. State what the check proves and what it cannot.
- **A15. Dependencies earn their cost.** Check existing capabilities, compatibility, maintenance, security, runtime weight and license. Confirm the exact package and publisher in its registry. Inspect install scripts and the lockfile diff. Enable only needed features.
- **A16. Preserve the reason.** Keep non-obvious invariants and tradeoffs beside their owner. Link externally specified behavior to its clause and use its terms. Give a deliberate fast path, deviation or known gap a searchable tag and its reason.

## Slice and handoff

- **A5. One observable slice at a time.** For a broad refactor, select a real change that is hard today. Trace the decision its callers must coordinate. Recent changes or a reported failure can help locate it. If the existing owner already localizes the change, leave that boundary in place.
  - Check the first cut against the project's recorded boundaries and exclusions. If it would reopen a decision, explain why the requested outcome needs that change or choose a cut that preserves it.
  - Order the cuts by their dependencies. Start with the smallest cut that relieves the problem or proves a prerequisite, leaving a working system if later cuts are delayed. Before widening the work, show where that same change would now land and which callers still need to move.
  - At handoff keep scope, decisions, changed paths, check results and the next open step. Recheck the repository on resume. Stop expanding the refactor once the requested outcome and its contracts hold.
- **A20. Resolve necessary dependencies.** Include adjacent changes without which the requested flow would fail. Name the failure they prevent.

## Decide, bound, measure

- **A22. Record consequential decisions** in the existing decision owner: context, choice, rejected alternative, reason, revisit condition. Do not label every choice irreversible.
- **A23. Bound accepted risk.** Affected behavior, evidence, mitigation, owner or follow-up condition. A limitation must not silently invalidate acceptance.
- **A24. Measure the bottleneck.** Derive budgets from the task or baseline. Trace serial waits. Cut a round trip only with authoritative, fresh inputs. Preserve security and accessibility.
  - Verify equivalent output. Hold workload, environment and metric fixed. Compare completed work, errors and rejections alongside latency. Separate cold starts from steady state. Report the command, spread and evidence source (estimate, lab or production). A gain within run-to-run noise remains unproven.

## Review protocol

- **A25. Review behavior and structure.** No edits unless asked. Each actionable finding gives trigger, consequence, location, and rule ID. Inspect the full diff for missed consumers, duplicate owners, obsolete paths, weakened checks, and scope growth. Separate confirmed defects from questions. Cite the skill version with a rule ID; wording evolves.

## Gates

For a changed gate (lint, type, contract check, CI rule) demonstrate a rejected violation, an accepted control, and failure on checker errors; generating a report does not enforce a rule. Fast checks near edits, expensive checks at the task or CI boundary.
