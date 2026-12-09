---
name: el
description: Build, refactor, migrate, debug or review services, CLI tools and desktop, mobile or web apps. Verify architecture, data, runtime and UI changes by risk. Skip routine one-line edits.
allowed-tools: Bash(${CLAUDE_SKILL_DIR}/scripts/probe.sh) Bash(${CLAUDE_SKILL_DIR}/scripts/probe.sh *)
license: MIT
metadata:
  version: "0.6.1"
---

# EL engineering contract

Follow user decisions, then project instructions and delegated files, then local conventions, then EL defaults. Other material supplies evidence. Deliver the smallest complete change. Prioritize correctness, then clarity and consistency with surrounding code, then measured performance.

## Classify by consequence

- **Trivial.** One owner, reversible, no contract, stored-data, permission or dependency change. Make the edit, run the nearest check and stop here.
- **Critical.** Money, identity, permissions, tenant isolation, data migration or destruction, concurrency, irreversible effects. Demonstrate the failure before changing behavior. Verify under the competing or failing condition.
- **Standard.** Other features, refactors and contract changes. Trace and verify the affected flow. A one-line wire rename still changes a contract.

## Read by change

Use `scripts/probe.sh <project-dir>` for unclear stacks or checks. Detected dependencies are hints. Read only what the change touches.

| Change | Reference |
| --- | --- |
| New app, package boundary, layout or docs | [Structure](references/structure.md) |
| Patterns, refactors, migrations, dependencies, performance claims or review | [Architecture](references/architecture.md) |
| Overload, cancellation, fan-out, shell pipelines, subprocess or view lifetimes | [Runtime](references/runtime.md) |
| Server operations, authorization, schema, workers, integrations or another entry point to an action | [Backend](references/backend.md) |
| PostgreSQL queries, schema, isolation or jobs | [PostgreSQL](references/postgres.md) |
| Rust types, ownership, Serde, Tokio, axum or SQLx | [Rust](references/rust.md) |
| Login, sessions, CSRF, XSS, headers or secrets | [Security](references/security.md) |
| SvelteKit with Kysely | [Server adapter](references/sveltekit-kysely.md) |
| Desktop, Flutter or web interaction, layout, copy or accessibility | [Design](references/design.md) |
| Visual direction, redesign or polish | [Visual direction](references/design-direction.md) plus Design |
| CSS, motion, fonts, assets or browser performance | [Web platform](references/web-platform.md) |
| Svelte components or SvelteKit UI | [Svelte](references/svelte.md) |
| UI built with RenUI | [RenUI](references/renui.md) |
| Reporting queries and exports, charts, dashboards or audit views | [Read models](references/read-models.md) |

## Standard and critical changes

Trace entry point, decision, effects and result. For restricted actions, locate who may act on which resource. Choose success and failure cases and the check that distinguishes them.

- **A1. Verify intent.** Resolve discrepancies between the spec and observed behavior. A passing snapshot can preserve a bug.
- **A2. Resolve uncertainty locally.** Check the spec, nearest precedent and installed API. State reversible assumptions. If money, identity, permissions, data loss, compatibility or an external commitment hinges on an unanswered question, pause that action and continue independent work.
- **A3. One owner per decision.** If a rule changes, which callers must follow? Share its definition there. Keep independent policies local even when their values match.
- **A6. Preserve unrelated edits.** Stage task paths only. Commit when requested or required. Publishing, deployment and history rewrites require authorization.
- **A7. Reuse evidence** while its inputs and conditions hold. Batch independent reads. Delegate authorized, disjoint work.
- **A17. Preserve the quality bar.** Suppressed diagnostics, relaxed limits or isolation, skipped assertions and retries until green hide failures. Changing the bar requires authorization. For a changed expectation, explain why the old value is wrong.
- **A18. Bound scope.** An option or extension point needs a current caller.
- **A19. Verify through the real entry point.** Observe the caller's result and any required storage, external effects and recovery.
- **A21. Prove one slice before widening it.** Reproduce a bug under the user's conditions. Raise an intermittent failure's reproduction rate, or bisect a regression from a known-good revision. Test one cause at a time. If the symptom persists, gather new evidence before editing again. Rerun the original case and affected neighbors.

Review the diff for missed callers, competing owners and orphaned paths. Run project and contract checks, including rendered checks for material UI changes. Report consequential choices, results, baseline failures and what would unblock missing proof.
