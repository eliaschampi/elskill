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

Use the [routing table](el/SKILL.md#read-by-change) to select only the guidance a change needs. [C](el/references/c.md) covers memory and ABI boundaries, [Go](el/references/go.md) covers HTTP, streams and goroutines, and [Rust](el/references/rust.md) covers ownership, typed boundaries and async services. Apply [runtime checks](el/references/runtime.md) across languages for overload, cancellation and process lifetimes.

For a redesign, name what can change and what must stay familiar. EL can explore a new visual direction on one screen while preserving established tasks. For an interactive 3D scene, test that the viewer can still make a selection and see the result when rendering fails.

When the stack or checks are unclear, the read-only probe identifies manifests, instruction files and likely commands.

```bash
sh el/scripts/probe.sh /path/to/project
```

For review findings, cite the relevant rule and repository revision. The rule groups are architecture (`A1`–`A25`), backend (`B1`–`B47`), and design (`D1`–`D50`).

## Verify the package

Use Python 3.10 or later and install the development dependency in a virtual environment.

```bash
python3 -m pip install -r requirements-dev.txt
python3 scripts/check.py
python3 -m unittest discover -s tests -v
sh el/scripts/lint.sh
bash -n install.sh
```

These commands check metadata, relative links, reference routing, rule IDs, context budgets, installer behavior, and probe hints. To compare agent behavior, run the [C, Go and Rust exercises](evals/scenarios.md#executable-boundary-cases) or the [catalogue and other scenarios](evals/scenarios.md). See the [0.7.0 trial record](evals/results/0.7.0.md) for results and limits.

## License

EL is released under the [MIT License](LICENSE). The [source notes](SOURCES.md) credit the material that informed the guidance and link to its licenses.
