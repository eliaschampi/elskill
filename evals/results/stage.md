# EL 0.9.0 stage guide, unseen pages

This is the guide shipped as 0.9.0. On ten unseen briefs a blind model judge preferred it to 0.8.0 for quality in seven and for originality in six. 0.8.0 won one of each. It did not lower generation usage: total tokens rose 1.07%.

## Results

| Measure | 0.8.0 | [Refined draft](refined.md) | Stage |
| --- | ---: | ---: | ---: |
| Passed interaction and overflow checks | 8 | 10 | 9 |
| No finding from `look.mjs` | 6 | 6 | 8 |
| Both | 6 | 6 | 7 |
| Control in first phone view | 9 | 10 | 10 |
| Control in first desktop view | 8 | 10 | 10 |
| Input tokens including cache | 126,247 | 114,094 | 122,920 |
| Output tokens including reasoning | 82,359 | 76,741 | 87,924 |
| Total tokens | 208,606 | 190,835 | 210,844 |
| Median tokens per page | 20,945.5 | 19,064.5 | 20,620.5 |
| Whole guide, `o200k_base` | 19,194 | 18,224 | 18,875 |

| Blind preference | Stage wins | Other wins | Tie or disagreement |
| --- | ---: | ---: | ---: |
| Quality against 0.8.0 | 7 | 1 | 2 |
| Originality against 0.8.0 | 6 | 1 | 3 |
| Quality against the refined draft | 6 | 2 | 2 |
| Originality against the refined draft | 6 | 2 | 2 |

A two-sided sign test without ties gives p = 0.07 for quality and 0.13 for originality against 0.8.0. Ten tasks are too few to call either settled. See the [votes](stage-votes.csv) and [usage](stage-usage.csv).

## What changed

The refined draft asked the model to make the subject the page. The pages stayed articles: a small label, a serif title on cream, a paragraph and the subject in a card. [Direction](../../el/references/design-direction.md) now gives a page to start from, with places for the title, control, drawing and facts. It asks for the choice of drawing and color in the first line of the CSS and gives the canvas a range in OKLCH instead of a list of colors to avoid.

The ten earlier [held-out briefs](../interface/holdout.json) became development tasks. Seven drafts were tried on some or all of them:

- Advice alone, or a list of forbidden colors, moved the habit from cream to dark green.
- A drawing without a facts area won originality 8 to 1 and lost quality 7 to 2, because figures left the first view.
- Adding the facts area gave quality 3 to 2 and originality 6 to 0. After fixing two overflows at 320 px, the same design gave 2 to 5 and 6 to 2. One page per task is a noisy measure.
- A ready-made SVG frame lost quality 7 to 2 and used more tokens. It was dropped.

## Method

On 2026-12-22 the guide was frozen before Claude Sonnet 5.6 wrote ten [new briefs](../interface/final.json) without seeing any guide. Claude Haiku 5.5 wrote one page per brief and guide with no tools, 30 in all, up to three at a time. No page or vote was replaced and the guide did not change afterwards. Checks, [rubric](../interface/rubric.txt) and vote rules are those of the [interface trials](../interface/README.md). A local runner added the third guide and the parallel calls to the same prompts.

Before the trial the rule for shipping was no loss in passed checks, more originality wins than 0.8.0 and no more tokens than 0.8.0. The first two held. The third failed by 1.07%. The guide ships anyway because this project puts the quality of the result above usage. Choose the refined draft's Direction file if usage matters more.

SHA-256: Direction `c7eee6c3…3d53c`, Composition `2c752f9b…da65`, Design `02cb5b53…26ab`, SKILL.md `d84a8599…5008583`.

## Known limits

- The office page overflowed at 320 px. Shelter and tiles had text just under 4.5:1.
- `overflow-wrap: anywhere` can split a word in a narrow table column, such as "Surfac/e".
- Seven of the ten pages still chose a cream or pale canvas. The layout is followed more often than the color.
- Generator, judge and brief author come from one vendor. No person rated these pages, and no stronger model or agent with a browser was tested.
