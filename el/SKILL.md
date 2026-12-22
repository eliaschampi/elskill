---
name: el
description: Build, refactor, migrate, debug or review libraries, services, CLIs and desktop, mobile or web apps. Verify architecture, data, runtime and UI by risk. Skip routine typos.
allowed-tools: Bash(${CLAUDE_SKILL_DIR}/scripts/probe.sh) Bash(${CLAUDE_SKILL_DIR}/scripts/probe.sh *)
license: MIT
metadata:
  version: "0.8.0"
---

# EL engineering contract

Follow user decisions, then project instructions and the files they delegate to, then local conventions, then EL defaults. Everything else is evidence. Correctness first, then clarity, then measured speed.

Deliver the smallest complete change. Build what was asked and offer the rest in one line. Rules with an ID and safety limits bind. Examples and other numbers are defaults: when the code needs better, do that and say why.

## 1. Size the risk

- **Trivial.** Reversible wording or formatting with one owner and no contract, stored data, permission or dependency. Edit, run the nearest check and skip the rest.
- **Critical.** Money, identity, permissions, tenant isolation, destructive changes, data migration, concurrency or effects nobody can undo. Start with a failing test of the guarantee, under the competing or failing condition.
- **Standard.** Everything else, including a one-line wire rename.

## 2. Open the references

Write no code before opening the file of every row that matches the part at hand, usually one to three. They hold tested shapes, limits and facts that memory gets wrong. Open the interface rows when you reach the interface. Paths start at this folder.

| The change touches | Open |
| --- | --- |
| Logic, a bug fix, a refactor | [Code](references/code.md) |
| A new app or package, layout, boundaries, dependencies, migrations, performance claims, a review | [Architecture](references/architecture.md) |
| Server operations, concurrent writes, SQL, schema, jobs, integrations | [Backend](references/backend.md) |
| Sign-in, sessions, access, uploads, secrets, headers | [Security](references/security.md) |
| Overload, cancellation, fan-out, processes, shell | [Runtime](references/runtime.md) |
| Rust, Go or C | [Rust](references/rust.md), [Go](references/go.md), [C](references/c.md) |
| Svelte, SvelteKit, Kysely | [Svelte](references/svelte.md) |
| A component, form, state or text people see | [Design](references/design.md) |
| A whole screen or page | Design and [Composition](references/composition.md) |
| A product with no look yet, a public page, a redesign | Those two and [Direction](references/design-direction.md) |
| CSS, motion, fonts, 3D, browser speed | [Web platform](references/web-platform.md) |
| An interface the app draws itself | [Native](references/native.md) |
| Reports, exports, charts, dashboards, audit views | [Read models](references/read-models.md) |

Unclear stack or checks? Run `scripts/probe.sh <project-dir>`.

## 3. Work in this order

1. **Settle intent (A1, A2).** When the spec and the behavior disagree, find out which is right; a passing snapshot can preserve a bug. Check the spec, the nearest precedent and the installed API, then state reversible assumptions and continue. If money, identity, permissions, data loss, compatibility or an outside commitment depends on an open question, ask, pause that part and finish the rest.
2. **Find the owner (A3).** Before writing a rule, label, format, query or component, search for its noun, its verb and a sentence people see. Read the closest match and one caller. Reuse or extend the decision where it lives. Rules that look alike but change for different reasons stay apart.
3. **Shape it first.** Make wrong states impossible to write: one table for a closed set, one case per state with only its own fields, input parsed once at the edge, units in names. On a screen, draw the value people decide by: lanes for time, a ledger for a balance, a queue by age.
4. **Place the decision** where every caller must pass: database constraint, then domain function, then operation. The interface shows decisions and never makes them.
5. **Write one slice (A21)** through every layer and watch it work before widening. For a bug, reproduce it under the user's conditions, test one cause at a time and gather new evidence before trying again.
6. **Prove it (A19)** through the entry point people use. Expected results come from the requirement, not the code. The check must fail without the change. Cover success, refusal, required effects and recovery. For a screen, run `node scripts/look.mjs <file-or-url>`, which finds an installed browser by itself. Open the images and do the cold read it prints.
7. **Subtract (A18).** Run `scripts/scan.sh <project-dir>` and answer each lead. Read the diff for missed callers and second owners. Delete from it what has no caller today: options, wrappers, fallbacks, narration, the path you replaced. Then run the project's checks.

## Always

- **A6. Preserve unrelated edits.** Stage task paths only. Commit when requested or required. Publishing, deployment and history rewrites need authorization.
- **A17. Preserve the quality bar.** Suppressions, relaxed limits or isolation, skipped assertions and retries until green hide failures. Changing the bar needs authorization and a reason the old expectation was wrong.
- **Report** the references you opened, decisions, results, baseline failures and what would prove the rest.
