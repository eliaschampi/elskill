# elskill

Use `$el` for engineering changes across libraries, services, command-line tools and desktop, mobile or web apps. Start from what a caller needs to do. Follow that operation to the code that owns the decision, then verify the result through the same entry point.

EL starts with the risk of the change. A local wording change that preserves the contract gets the nearest relevant check. A change to payments, authorization, concurrent writes or data migration calls for a failing test first and evidence under the conditions that can break it. For a new product, EL starts with one working path a user can exercise.

## Install

From the repository root, run the command for your setup.

```bash
./install.sh
./install.sh --opencode --gemini
./install.sh --target /path/to/project/.agents/skills
```

| Command | Destination |
| --- | --- |
| `./install.sh` | Claude Code in `~/.claude/skills` and Codex in `$CODEX_HOME/skills`, defaulting to `~/.codex/skills`. OpenCode also reads `~/.claude/skills`. |
| `./install.sh --opencode --gemini` | The default destinations plus OpenCode in `${XDG_CONFIG_HOME:-~/.config}/opencode/skills` and Gemini CLI and Antigravity CLI in `~/.gemini/skills`. Either flag can be used on its own. |
| `./install.sh --target DIR` | Only the supplied skills directory. Use the path your agent reads, such as the shared `~/.agents/skills` that Codex, OpenCode and Antigravity CLI also read. |

The Bash installer creates an `el` symlink to this checkout, reuses an existing correct link, and preserves conflicting entries. Keep the checkout in place while the link is in use. You can also copy the `el` directory into your agent's skills directory. The skill works without Python or a separate skill pack.

## Use

Select EL in your agent or invoke it by name. Give it the behavior you want and any constraints the implementation must preserve.

```text
Use $el to build the first working reservation flow. A customer should be able
to pick an available time, book it, and receive confirmation.
```

```text
Use $el to consolidate two report implementations. Compare their rows and totals
on the same fixtures, including empty periods, and preserve the export format.
```

[SKILL.md](el/SKILL.md) is the whole contract on one page. Its [routing table](el/SKILL.md#2-open-the-references) sends each kind of change to one to three references, and the agent opens only those.

When extending a product, point to a similar task. EL follows that interaction through feedback and recovery. Matching tasks share the flow. Tasks that only look alike can use the same controls while keeping their rules separate.

For a new identity, describe the audience, the decision and the real content. EL chooses an archetype from the subject (interactive stage, editorial sequence, live tool or catalogue) rather than one fixed template. Shared design systems keep their existing identity and remain rebrandable. Only a new system without an identity starts from restrained neutrals. Disruptive refactors separate internal rewrites from public API cutovers, browser-floor raises and visual-identity changes.

In **EL 0.10.2**, [replay a model decision](el/references/code.md#write-tests-that-can-fail) without sending its effects. For [interactive motion](el/references/web-platform.md#who-controls-time), decide whether the gesture sets a frame or selects a destination.

### Scripts

The agent runs these when the contract asks for them. They only read the project, and you can run them yourself.

| Script | Answers | Needs |
| --- | --- | --- |
| `sh el/scripts/probe.sh <project-dir>` | Which stack is this, which instructions apply and how is it checked? | POSIX shell |
| `sh el/scripts/scan.sh <project-dir> [base]` | Where does this diff repeat a definition or a sentence, lower a check, hide an error or keep an old path? | Git |
| `node el/scripts/look.mjs [--system] <file-or-url> [out-dir]` | What does the page look like on a phone and a laptop, what is measurably wrong (including 3:1 field boundaries) and which template signs does it carry? It flags text over images or gradients and field boundaries it cannot measure for manual review. Pass `--system` inside an existing design system or tool to omit marketing-template prompts. | Node 22 and a Chromium-family browser |

A lead from `scan.sh` or a template sign from `look.mjs` is a question to answer, not a verdict. For a page behind a sign-in, set `EL_COOKIE="name=value"`; for a browser in an unusual place, set `EL_BROWSER`.

### Rule IDs

For review findings, cite the relevant rule and repository revision. The rule groups are architecture (`A1`–`A25`), backend (`B1`–`B47`), and design (`D1`–`D50`). An ID keeps its meaning across releases.

#### Retired rule IDs

These stopped being separate rules in 0.8.0. Their numbers are not used again.

| ID | Where to look now |
| --- | --- |
| `A4` | [Layout](el/references/architecture.md#lay-it-out-by-capability): an existing project keeps its accepted layout |
| `A7` | Dropped. It described how agents already work |
| `A20` | The contract's first line: the smallest complete change |
| `A23` | A16, A22 and the final report |
| `D5` | D2 |
| `D7` | A3 |
| `D28` | [Svelte](el/references/svelte.md): one transport per resource |
| `D30` | [Web platform, Speed](el/references/web-platform.md#speed) |
| `D31` | [Design direction](el/references/design-direction.md) |
| `D33` | [Web platform, Motion](el/references/web-platform.md#motion); spacing, radius and elevation in D2 |
| `D35` | A18 |
| `D36` | D3 |
| `D47` | A24 |
| `D48` | A15 |
| `D49` | [Web platform, Speed](el/references/web-platform.md#speed) |

## Verify the package

Use Python 3.10 or later and install the development dependency in a virtual environment. Node 22.18 or later runs the browser and service checks; without Node or a Chromium-family browser those tests are skipped.

```bash
python3 -m pip install -r requirements-dev.txt
python3 scripts/check.py
python3 -m unittest discover -s tests -v
sh el/scripts/lint.sh
bash -n install.sh
node --test evals/controls.test.mjs
```

These commands check metadata, relative links, reference routing, rule IDs, context budgets, installer behavior, the three scripts and the verifiers of the service exercises. The SQL in [backend.md](el/references/backend.md) runs against a real server with competing sessions. Give it a disposable PostgreSQL 18 or later, or put `initdb` on `PATH`:

```bash
EL_PG='host=localhost user=postgres password=postgres' python3 evals/shapes/test_backend_sql.py
```

To compare agent behavior, run the [service and screen exercises](evals/scenarios.md#services-and-screens), the [C, Go and Rust exercises](evals/scenarios.md#executable-boundary-cases) or the [other scenarios](evals/scenarios.md#cases). The [paired interface trials](evals/interface/README.md) compare behavior and reading cost on fixed inputs. See the [0.9.0 trial](evals/results/stage.md), its earlier [refined](evals/results/refined.md) and [first](evals/results/0.9.0.md) drafts and [0.8.0 development record](evals/results/0.8.0.md) for methods and limits.

## License

EL is released under the [MIT License](LICENSE). The [source notes](SOURCES.md) credit the material that informed the guidance and link to its licenses.
