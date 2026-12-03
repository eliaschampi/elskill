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
| Authorization | Server policy over authoritative facts | UI capabilities describe access; every mutation rechecks |
| Input syntax and bounds | Trust-boundary parser | Storage-dependent facts stay transactional |
| Use-case orchestration | Existing handler, action, or application service | Owns atomicity and effects; no pass-through layers |
| Wire representation | Existing schema or contract | Generate or verify consumers; expose only intended fields |
| Derived data | Query, view, or reactive derivation | Persist projections only with a need and a consistency strategy |
| Tenancy, secrets, transactions, limits | Shared infrastructure boundary | Prevent bypass with types, privileges, or checks |
| Presentation and interaction | Existing design system and UI | Authorization and server-backed invariants stay on the server |

## Structure rules

- **A4. Match the repository.** File names and folder layouts are conventions, not prerequisites. New app or reorganized docs/folders: read structure.md.
- **A8. Organize by cohesive responsibility.** Extend the existing owner first. Split when independent responsibilities or change patterns justify it, not to satisfy a file-length number.
- **A9. Justify each abstraction.** What knowledge does it hide? If removed, where does the complexity return? Do its consumers share a reason to change? A second adapter supports an interface, and so can a present security, resource, or test boundary. A test double isolates real nondeterminism or I/O; it is not a reason to add a wrapper.
- **A10. Prefer deep modules.** Look at what callers must know to use an operation correctly. Hide shared decisions, ordering, failure handling or resource lifetimes behind a small interface. A function can be that interface. Test through the interface callers use and keep its implementation private.
- **A11. Least machinery that meets the contract.** Existing owner, then project primitive, then platform, then installed dependency, then focused new code. Reject speculative layers, mirrored DTOs, option bags, empty features, duplicate auth/state/UI/HTTP systems.
- **A12. Complete the cutover.** When only the implementation changes, keep the public contract available to existing and new callers. Replace the old logic behind it. For material refactors or migrations compare observable results on the same inputs before and after, accounting for intended differences. Land structural steps apart from behavior changes so each carries its own proof: unchanged results for a structural step, a check that failed before it for a behavior change. A fix removes the incorrect behavior from selectable paths.
  - When retiring a contract, update its callers and remove the old entry point in the same change if all supported uses can migrate together. For clients, jobs or data on another release cycle, trace how they reach it, including configuration or persisted names where relevant. Exercise a representative old caller or input against the replacement.
  - Apply a shrinking set of checked exceptions only to a path designated for retirement. Give it an owner and a removal condition backed by deployment or data evidence for the last supported use.
- **A13. One authoritative write path.** Required local effects share its transaction. Independent external effects need explicit delivery semantics and durable handoff; an in-process event is not durable delivery.
- **A14. Turn guarantees into checks.** Narrowest useful type, constraint, privilege, lint, contract check, or behavioral test. Cover every construction and bypass path (a private constructor does not protect a type whose deserializer skips it). Cover affected finite contract cases exhaustively when cheap. State what the check proves and what it cannot.
- **A15. Dependencies earn their cost.** Existing capability, compatibility, maintenance, security, runtime weight, license. Before installing, confirm the exact package name and publisher in its registry (suggested names can be missing or squatted), and review install scripts and the lockfile diff. Enable only needed features. Follow project approval rules; do not re-ask for authorized routine choices.
- **A16. Preserve the reason.** Document non-obvious invariants, tradeoffs, and constraints beside their owner. Code that implements an external specification or regulation links the clause it implements and uses its terms. A deliberate fast path, deviation, or known gap carries a searchable tag and its reason where it lives (`FIXME:`, `OPTIMIZATION:`). No comments that narrate code, no mandatory boilerplate headers.

## Slice and handoff

- **A5. One observable slice at a time.** For a broad refactor, select a real change that is hard today. Trace the decision its callers must coordinate. Recent changes or a reported failure can help locate it. If the existing owner already localizes the change, leave that boundary in place.
  - Check the first cut against the project's recorded boundaries and exclusions. If it would reopen a decision, explain why the requested outcome needs that change or choose a cut that preserves it.
  - Order the cuts by their dependencies. Start with the smallest cut that relieves the problem or proves a prerequisite, leaving a working system if later cuts are delayed. Before widening the work, show where that same change would now land and which callers still need to move.
  - At handoff keep scope, decisions, changed paths, check results and the next open step. Recheck the repository on resume. Stop expanding the refactor once the requested outcome and its contracts hold.
- **A20. Resolve necessary dependencies.** Implement adjacent behavior the flow requires and say why. Optional ideas go to the existing backlog, not the diff.

## Decide, bound, measure

- **A22. Record consequential decisions** in the existing decision owner: context, choice, rejected alternative, reason, revisit condition. Do not label every choice irreversible.
- **A23. Bound accepted risk.** Affected behavior, evidence, mitigation, owner or follow-up condition. A limitation must not silently invalidate acceptance.
- **A24. Measure the bottleneck.** Record workload, environment, metric, baseline, and command before claiming improvement. Derive budgets from needs or measured baselines (security and accessibility requirements apply without one). Label estimate, lab result, or production evidence.

## Review protocol

- **A25. Review behavior and structure.** No edits unless asked. Each actionable finding gives trigger, consequence, location, and rule ID. Inspect the full diff for missed consumers, duplicate owners, obsolete paths, weakened checks, and scope growth. Separate confirmed defects from questions. Cite the skill version with a rule ID; wording evolves.

## Gates

For a changed gate (lint, type, contract check, CI rule) demonstrate a rejected violation, an accepted control, and failure on checker errors; generating a report does not enforce a rule. Fast checks near edits, expensive checks at the task or CI boundary.
