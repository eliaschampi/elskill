# EL 0.9.0 refined guide, unseen pages

This draft was replaced before release. See the [stage guide](stage.md) for the shipped version.

## Results

| Measure | 0.8.0 | Refined 0.9.0 |
| --- | ---: | ---: |
| Passed interaction checks | 10 | 10 |
| No measured findings | 9 | 9 |
| Both checks passed | 9 | 9 |
| Control in initial phone viewport | 8 | 10 |
| Control in initial desktop viewport | 10 | 10 |
| Input including cache | 126,181 | 114,030 |
| Output including reasoning | 86,500 | 69,600 |
| Total tokens | 212,681 | 183,630 |

| Visual preference | 0.8.0 wins | 0.9.0 wins | Tie or disagreement |
| --- | ---: | ---: | ---: |
| Quality | 5 | 2 | 3 |
| Originality | 4 | 3 | 3 |

Each version column below gives the combined browser verdict and total tokens for one generation. The two preferences come from separate model calls with the order reversed. See the [usage records](refined-usage.csv) and [individual votes](refined-votes.csv).

| Task | 0.8.0 | Refined 0.9.0 | Quality | Originality |
| --- | ---: | ---: | --- | --- |
| backpack | Pass · 20,042 | Finding · 17,786 | 0.8.0 | 0.8.0 |
| commons | Pass · 25,687 | Pass · 18,443 | Tie | Tie |
| commute | Pass · 18,837 | Pass · 17,048 | 0.8.0 | 0.9.0 |
| editorial | Pass · 20,507 | Pass · 18,540 | 0.9.0 | 0.9.0 |
| folktale | Pass · 20,436 | Pass · 18,273 | Tie | 0.8.0 |
| kettle | Pass · 26,810 | Pass · 23,227 | 0.8.0 | 0.8.0 |
| memory | Pass · 19,533 | Pass · 15,369 | Tie | Tie |
| mural | Pass · 21,369 | Pass · 18,363 | 0.8.0 | Tie |
| parking | Pass · 20,812 | Pass · 16,384 | 0.9.0 | 0.8.0 |
| watering | Finding · 18,648 | Pass · 20,197 | 0.8.0 | 0.9.0 |

## Method

On 2026-12-22, two pilot exercises about blinds and sound informed a shorter brief for the refined guide. They are excluded here. We froze the guide and the [visual rubric](../interface/rubric.txt) before asking Claude Sonnet 5.6 for ten [new briefs](../interface/holdout.json). It received no guide or earlier solutions. All ten briefs from the first response are included, alternating version order and rotating buttons, selects and checkboxes.

The baseline is tag `0.8.0`. Candidate SHA-256 values for the changed references are `02cb5b53ad5b379daa43ca24435446291629e53bddb0ac1afdd8f584f9b926ab` (Design), `a9c9221b4f9aacc10bbb87d02593410308c2ade0ef0160ac44f1b437c1913641` (Composition) and `6ef1a924251fdd7ed8217b4b523f0c3fcb74cb88e7eb9a6f3f6c3ae5e2058b1c` (Direction). No subsequent change to candidate instructions. Reading the entire guide with o200k_base fell from 19,194 to 18,224 tokens. The entry and these three references fell from 5,724 to 4,754. The generation prompts also include Code and Web platform.

Claude Haiku 5.5 produced one HTML completion per arm, same synthetic task and tools disabled. We resumed only calls with no model response after a usage limit. We never replaced a completed page or vote. Totals cover generation only. The pilot, task authoring and image scoring have separate costs. Actual usage will vary with reasoning, the model and the tools used.

The primary quality criterion combines all [browser checks](../interface/README.md) with zero measured findings from the same look.mjs. A pattern prompt alone is advisory. Sonnet 5.6 viewed anonymous screenshots in both orders without access to source, guide identity or usage. Only consistent preferences count. This measures one model's judgment, not independent human preference. The generator and judge share a vendor and the judge model also authored the requests. Sparse wins on ten tasks are descriptive. No live agent corrections, field usage or real devices were tested.

## Interpretation

The refined version saved 13.66% of generation tokens overall and used less on nine of ten tasks. The median fell from 20,471.5 to 18,318. Estimated generation cost fell from $0.04609 to $0.03953. Cache usage affects this estimate. The watering page used more tokens. The browser checks tied, and the blind judge favored 0.8.0 more often on both visual criteria. This is evidence for lower usage on these tasks, with no demonstrated general visual advantage.

The inspector flagged contrast in the baseline watering example and the refined backpack example. A passing inspection missed a header covering part of the introductory text on the refined commute page at phone width. Many pages still used similar editorial layouts and cream backgrounds. The first-viewport screenshots also penalize material below the fold. Independent human review is still missing.

## Additional modern launch site

The [Cutroom brief](../interface/modern.json) was added separately after the initial freeze, using the same unchanged guides. It is excluded from the ten-task totals. The judge preferred 0.9.0 for both visual quality and originality in both orders. Its editor appeared earlier and the change in duration was easier to see. Generation used 33,739 tokens versus 36,507, down 7.58%.

Both versions preserved 12, 18 and 20 seconds of speech. Trimming pauses and undoing changed 60 to 50 to 60 seconds at 320, 390, 768 and 1280 px. Neither passed every inspection. The refined page had low-contrast numbering, some truncated mobile labels and unsupported launch and export claims. The earlier version had low-contrast captions and a small link. This is a visual prototype, with no audio processing or registration.
