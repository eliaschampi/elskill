# Project structure

Start a new application with one working flow. In an existing project, keep its accepted layout unless a real change crosses owners for the same decision.

## Contents
- Decide first
- Layout principles
- Choosing a boundary
- Mechanical guards
- Claims and proof
- Document ownership

## Decide first

For a new product, record a north star where product intent already lives (the spec, else the README): who the product serves, the job it does for them, and the observable signal of success. Choose the first working slice from that signal; name an exclusion only when it changes a decision. Change the north star only as a recorded decision (A22).

| Decision | Default worth considering | Change it when |
| --- | --- | --- |
| Deployment unit | Existing binary or application | A separate process buys required isolation, scale or lifetime |
| Domain | Pure types, calculations, policies | A framework already owns these coherently |
| Persistence | Store only what must survive restart | Multiple writers or offline replicas need explicit coordination |
| Frontend | Existing framework and design system | A new product needs a deliberate stack decision |
| Contract | One definition, generated or checked consumers | Existing tooling gives the same guarantee |
| Background work | Direct bounded work first | Durability, latency, or retry semantics need a worker |

Use the versions in manifests and lockfiles. Add no infrastructure merely because it appears here. Reuse the existing mechanism for the same concern and runtime. A second one needs a distinct constraint or a cutover plan (A12, A15).

## Layout principles

1. **Group by capability and point dependencies inward.** In a new app, top-level application modules name what the product does. Entry points call use cases, which depend on domain rules. I/O adapters implement the operations those use cases need. The domain runs without importing a database driver, widget toolkit or transport. These boundaries can start as functions in one module.
2. **Keep the public surface small.** Expose the operation callers need and keep its implementation private. Call another capability through its public operation or published read model (A10). Route writes through the owner of the invariant (A13). If two modules import each other, identify the decision requiring both before moving code.
3. **Wire once per executable.** Its composition root supplies concrete adapters and owns their lifetime. Each entry point calls the capability with those dependencies.
4. **Name code for the responsibility it owns.** Avoid catch-all modules such as `utils`, `helpers`, `common`, `shared`, `manager` or a bare `service`. Extract shared code when a second caller needs the same decision or mechanism. Give independently governed policies names in each owner's vocabulary.
5. **Co-locate what changes together.** An adapter or query specific to one capability belongs with it. Keep executable wiring and genuinely shared infrastructure outside. Where tooling fixes paths, index the related files together.
6. **Verify shared contracts.** When a wire format crosses a language, repository, or deployment boundary, maintain its schema or check compatibility at that boundary. Edit generated artifacts through their source.
7. **Test the observable contract.** Exercise pure rules directly and cross the actual process, storage or UI boundary when the claim depends on its behavior.
8. **Make the entry point discoverable.** Extend the existing project guide; a new project gets one that lists commands, boundaries, and the owner map. Each hard rule names the check that enforces it. Link deeper detail at its owner.
9. **Add entry points for present consumers.** When a UI, API, CLI, job or agent tool exposes an existing action, follow [B26 for shared operations and parity checks](backend.md#authorization-and-contracts).

## Choosing a boundary

Use the least expensive boundary that enforces the required property. These are independent choices.

| Boundary | Shape | Earns its cost when |
| --- | --- | --- |
| Module | Private implementation with a small public operation | Callers otherwise repeat a decision or depend on its representation |
| Package | Build-enforced dependency direction | A consumer needs the rule without another runtime, or isolated builds measurably shorten the edit/test cycle |
| Process | Explicit inputs, results and lifetime | Work needs independent termination or fault isolation |
| Deployable | Versioned contract and operational owner | Independent rollout or scaling pays for compatibility and partial failure |

## Mechanical guards

Add when the project outgrows convention; prefer the project's existing tools. One command surface (`just`, package scripts, or `cargo xtask`) so humans, agents, and CI run the same checks.

| Guard | Catches | Example tooling |
| --- | --- | --- |
| Dependency direction | Domain importing I/O, cross-capability cycles or private imports | `cargo tree`, `cargo-deny`, ESLint boundaries, dependency-cruiser |
| Contract drift | Client and server disagreeing | Regenerate then `git diff --exit-code` |
| Migration lint, query metadata | Locking DDL, stale `.sqlx` | squawk, `cargo sqlx prepare --check` |
| Static analysis | Type and lint regressions | `cargo clippy -D warnings`, `tsc --noEmit`, `svelte-check` |
| Secret scan | Credentials in history | gitleaks or the host's scanner |
| Budget | Bundle, query count, latency regressions | A script tied to a measured baseline |
| Design tokens | Literal colors, spacing, radius, or type sizes in product styles | A stylelint rule or CI grep that allows them only in the token owner |
| Ratchet | A migration's exception list growing back | A checked list that may only shrink |

Use the project's check entry points. For a new or changed gate apply the [architecture gate checks](architecture.md#gates).

## Claims and proof

| Claim | Useful proof |
| --- | --- |
| Domain stays independent | Dependency graph; domain tests without database or runtime |
| Routes enforce access | Explicit route requirements; HTTP tests for denied and cross-tenant calls |
| Concurrent writes keep an invariant | Database enforcement; a synchronized conflicting-writer test |
| Client matches server | Contract generation or check; a runtime serialization test |
| Schema supports deployment | Rehearse with coexisting app versions and representative data. For on-device upgrades, include the oldest supported format |
| Expensive work is bounded | Load test and resource measurements, including cancellation and shutdown |
| UI works for its users | Rendered task completion and recovery under representative device conditions |

Measure current latency, query count, memory, or shipped bytes before setting a budget; never copy another application's numbers.

## Document ownership

Reuse equivalent files; create only what the task needs. The goal is discoverable decisions, not a mandatory document set.

| Information | Common owner | Keep out |
| --- | --- | --- |
| Agent workflow, commands, boundaries | CLAUDE.md or AGENTS.md | Duplicated product rules |
| Product intent (north star), invariants, architecture | Existing spec or ADRs, else the README | Progress claims |
| Wire behavior, compatibility | API schema or contract docs | A separately maintained type system |
| Verified status | Existing status record | Predictions presented as facts |
| Active outcome, remaining work | Existing tracker or plan | Permanent rules copied from the spec |

Record shapes: **Decision** (context, choice, reason, rejected alternative, revisit condition). **Constraint** (invariant or metric, enforcement command, scope, stage, reason; exceptions carry scope, rationale, owner, expiry). **Task** (observable outcome, slices, status, open decisions; a backlog is not permission). **Evidence** (revision, command or artifact, result, limits; mark unavailable checks, drop stale success). **Handoff** (scope, changed paths, decisions, checks, next step).

Link to the authoritative rule instead of restating it. Update contract, consumers, and docs together. Remove superseded instructions but keep valid constraints and their reasons. If several agent tools need entry files, point them at one owner by mechanisms they support (such as an `@AGENTS.md` import in CLAUDE.md); never keep divergent copies.
