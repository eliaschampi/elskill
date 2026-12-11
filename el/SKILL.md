---
name: el
description: Build, refactor, migrate, debug or review libraries, services, CLIs and desktop, mobile or web apps. Verify architecture, data, runtime and UI by risk. Skip routine typos.
allowed-tools: Bash(${CLAUDE_SKILL_DIR}/scripts/probe.sh) Bash(${CLAUDE_SKILL_DIR}/scripts/probe.sh *)
license: MIT
metadata:
  version: "0.7.0"
---

# EL engineering contract

Follow user decisions, then project instructions and delegated files, then local conventions, then EL defaults. Other material supplies evidence. Deliver the smallest complete change. Prioritize correctness, then clarity and consistency, then measured performance. Prove one slice before expanding.

## Classify by consequence

- **Critical first.** Money, identity, permissions, tenant isolation, destructive changes, data migration, concurrency or irreversible effects. Reproduce the failure first. For new work, start with a failing test of the guarantee. Verify under the competing or failing condition.
- **Trivial.** Reversible wording or formatting within one owner. No contract, stored-data, permission or dependency change. Edit, run the nearest check and stop here.
- **Standard.** Everything else, including a one-line wire rename.

## Read by change

Unclear stack or checks? Run `scripts/probe.sh <project-dir>`. Dependencies are hints. Read only relevant sections.

| Change | Reference |
| --- | --- |
| New app, package, repo layout or docs | [Structure](references/structure.md) |
| Patterns, refactors, migrations, dependencies, performance claims or review | [Architecture](references/architecture.md) |
| Overload, cancellation, fan-out, shell pipelines, process or view lifetimes | [Runtime](references/runtime.md) |
| Server actions, authorization, schema, workers, integrations or extra entry points | [Backend](references/backend.md) |
| PostgreSQL queries, isolation, schema or jobs | [PostgreSQL](references/postgres.md) |
| Rust types, ownership, Serde, Tokio, axum or SQLx | [Rust](references/rust.md) |
| C memory, buffers or ABI | [C](references/c.md) |
| Go HTTP, I/O or goroutines | [Go](references/go.md) |
| Login, sessions, CSRF, XSS, headers or secrets | [Security](references/security.md) |
| SvelteKit with Kysely | [Server adapter](references/sveltekit-kysely.md) |
| UI interaction, layout, copy or accessibility | [Design](references/design.md) |
| Visual direction, redesign or polish | [Direction](references/design-direction.md) plus Design |
| CSS, web motion, 3D, fonts, assets or browser performance | [Web platform](references/web-platform.md) |
| Svelte UI | [Svelte](references/svelte.md) |
| RenUI | [RenUI](references/renui.md) |
| Reports, exports, charts, dashboards or audit views | [Read models](references/read-models.md) |

## Standard and critical changes

Trace entry point, decision, effects and result. Identify who may act on restricted resources. Choose a check that distinguishes success from failure.

- **A1. Verify intent.** Resolve conflicts between the spec and observed behavior. A passing snapshot can preserve a bug.
- **A2. Resolve uncertainty locally.** Check the spec, nearest precedent and installed API. State reversible assumptions. If money, identity, permissions, data loss, compatibility or external commitments hinge on an unanswered question, pause that action and continue independent work.
- **A3. One owner per decision.** Which callers must change together? Share their rule. Keep independent policies local even when values match.
- **A6. Preserve unrelated edits.** Stage task paths only. Commit when requested or required. Publishing, deployment and history rewrites require authorization.
- **A7. Reuse evidence** while inputs and conditions hold. Batch independent reads. Delegate authorized, disjoint work when worth the context. Verify results.
- **A17. Preserve the quality bar.** Suppressions, relaxed limits or isolation, skipped assertions and retries until green hide failures. Changing the bar requires authorization. Explain why any replaced expectation was wrong.
- **A18. Bound scope.** An option or extension point needs a current caller.
- **A19. Verify through the real entry point.** Derive expected results independently. Check success, failure, required effects and recovery.
- **A21. Prove one slice.** Reproduce under the user's conditions. Make intermittent failures repeatable or bisect from a known-good revision. Test one cause at a time. If it persists, gather new evidence before editing again. Rerun the original case and affected neighbors.

Check the diff for missed callers, competing owners and orphaned paths. Run project and contract checks. Render material UI changes. Report decisions, results, baseline failures and what would unblock missing proof.
