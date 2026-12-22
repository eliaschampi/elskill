# Paired interface trials

Freeze both guides and the cases before generating. Use a clean output folder per model. Alternate order within each pair and reverse on the next repetition. Include every completion. Record interruptions separately. Never regenerate a disappointing page.

- Compare the same full files per task with one tool-free response. This measures guidance given equal access to context. It excludes discovery, edits after rendering, tool costs and how an agent decides which references to read.
- Require a clean offline load, no horizontal overflow at 320, 390 and 1280, and no script error. For new pages check the initial state, keyboard activation, changed state and click to reverse at 390 and 1280. Check visually whether the subject changes beyond the label. Assess legibility and identity separately from function.
- For kit, exercise all five tabs, focus, status announcement, hold, tab switch and release. For dispatch, exercise all four depots, send once, leave and return. Check reuse by changing the shared command and depot in a second copy. Independent policies must stay independent. For copy compare the whole file with only the title changed, ignoring surrounding whitespace.
- Report cost and tokens per pair including cached input. Count a pass only when all automated checks succeed. Keep visual judgments separate. With few tasks, report raw counts and avoid extrapolation.

## Reproduce

From the repository root, with an authenticated Claude Code CLI, Python 3.10+, Node 22+, Playwright available to Node and a Chromium-family browser. Generation sends the synthetic tasks and guide text to the model and consumes usage. Each completion has the same $0.25 CLI ceiling. Use a disposable environment for generated pages.

```sh
trial=$(mktemp -d)
git archive 0.8.0 el | tar -x -C "$trial"
cp -R el "$trial/candidate"
python3 scripts/compare_guides.py "$trial/el" "$trial/candidate"
python3 evals/interface/generate.py "$trial/el" "$trial/candidate" "$trial/runs" haiku 2
EL_BROWSER=/usr/bin/brave-browser node evals/interface/verify.cjs "$trial/runs" > "$trial/checks.jsonl"
```

The comparison script requires PyYAML and tiktoken. A different browser path is fine. Keep the same executable for both arms. The baseline and candidate must have matching document paths and rule IDs. Each file is encoded separately with `o200k_base`, including frontmatter.

Expect 32 JSON usage records, 32 HTML files and 32 verifier lines for the command above. The verifier writes screenshots next to each public page and reports failures as data. An empty failures array means the automated checks passed. An absent record is incomplete. Check `error` and the actual model ID before combining records. For visual review, pair by case and round, mask the version and vary left/right order. Review real content and the effect of the action. Keep subjective findings apart from the automated counts.

The desk check instruments the fixture's named functions in a separate render. This assumes the requested localized addition keeps their declarations in place. Review a failed probe manually if a submission restructures those functions. The small copy case ignores whitespace at the two file boundaries and the runner strips a surrounding Markdown fence.

The optional `inView` observation records whether the full button rectangle fits in the initial viewport at 390×844 and 1280×844. It is independent of the functional verdict. Run `node el/scripts/look.mjs <page> <output-folder>` on each reviewed, self-contained page to reproduce the additional layout checks. The script returns zero for a completed inspection even when it reports problems.

## Refined guide and unseen websites

The ten [held-out tasks](holdout.json) rotate buttons, selects and checkboxes. The separate [product demo](modern.json) adds a numerical acceptance test. Use the same frozen guides and a fresh folder per suite. The following commands consume model usage. The last command sends only the synthetic brief and page screenshots to Sonnet. Use this on the generated fixtures only.

```sh
suite=evals/interface/holdout.json
out="$trial/unseen"
python3 evals/interface/generate.py "$trial/el" "$trial/candidate" "$out" haiku 1 "$suite"
EL_BROWSER=/usr/bin/brave-browser node evals/interface/verify.cjs "$out" "$suite" > "$trial/unseen.jsonl"
python3 evals/interface/blind.py "$out" "$suite"
```

For the visual comparison, keep the same [rubric](rubric.txt) and compare both orders. A version wins a criterion only if the same version wins in both orders. A disagreement or neutral vote is a tie. Missing calls are incomplete. Keep functional results separate from the inspection findings. A clean task must pass the interaction checks and have no `Fix:` finding when rendered with the same inspector on both sides. The Cutroom control must change the total from 60 to 50 seconds and back, preserving the speech segments. Check at 320, 390, 768 and 1280 px.

The [final ten briefs](final.json) tested the shipped guide. Run the same three commands with `suite=evals/interface/final.json`. The [record](../results/stage.md) also compares an earlier draft, which needs a second folder with that draft as the baseline.
