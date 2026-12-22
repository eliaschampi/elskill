# Design direction

For a new identity, public page or redesign. [Design](design.md) governs behavior and access. Method informed by pbakaus/impeccable (Apache-2.0).

## Scope

Follow the brief. Refine within the identity, extend with existing tokens, or replace only the named surface. Preserve tasks and content. Direct boldness where it helps:

| Surface | Lead with | Protect |
| --- | --- | --- |
| Persuade | Offer, evidence, working action in the first view | Trust |
| Operate | The fact that drives the decision | Familiar controls, speed, recovery |
| Read | A distinctive opening | A quiet reading column |
| Experience | The work itself | Unobstructed access to it |

## Stage a new identity

Habit turns every brief into one article: small label, sentence for a title, gray paragraph, button, then the subject in a card on cream or near-black. A new public page is a stage instead. Commit to it in the first line of the CSS, then keep to that line:

`/* draw: the thing, its long axis, what changes. canvas: whose color, oklch(). title: 1 to 4 words */`

- **Draw** the thing itself, recognizable and large, never a chart in a card. What differs, moves or accumulates in it takes the longest axis. Name every part with its figure and leave room for the text. Parts touch or overlap only as they do in life. What holds in both states stays drawn.
- **Canvas** is the most vivid color physically on the thing or its place, over the whole view: OKLCH lightness 0.7–0.88, chroma above 0.09, ink under 0.25. Paper is not a reason for cream, nor evening for black. A second color from the subject marks the active part.
- **Title** names the thing and is the largest text. No introduction follows it. Letters come from the subject's signs, tools or packaging. Serif is for books.
- **Facts** hold everything the brief states, both sides next to each other, in the first view. The control transforms the drawing and marks the active side. The other side keeps its place and full contrast.
- **Say only what the brief says.** No invented quotes, reasons, features or places. One control with one label, and a state line that reads as a sentence.

Start from this file:

```html
<main class="stage"><!-- add "wide" when the subject is wider than tall -->
	<header><p>Who speaks</p><h1>Name the thing</h1></header>
	<div class="control"><!-- the control, then its state --></div>
	<figure class="drawing"><!-- marks in % of this area, reaching its edges --></figure>
	<table class="facts"><!-- a column per side, a row per fact --></table>
</main>
```

```css
.stage { min-height: 100svh; display: grid; gap: 20px 40px; padding: clamp(16px, 4vmin, 40px); background: var(--canvas); color: var(--ink); grid: "title" auto "control" auto "drawing" minmax(280px, 1fr) "facts" auto / minmax(0, 1fr) }
.stage h1 { margin: 0; font-size: clamp(2.25rem, 11vmin, 6.5rem); line-height: 1; text-wrap: balance; overflow-wrap: anywhere }
.stage header { grid-area: title; display: grid; gap: 12px } .stage header p { margin: 0 }
.control { grid-area: control }
.facts { grid-area: facts; align-self: end; width: 100%; border-collapse: collapse; overflow-wrap: anywhere }
.drawing { grid-area: drawing; position: relative; min-width: 0; margin: 0 }
@media (min-width: 800px) {
	.stage { grid: "title drawing" auto "control drawing" auto "facts drawing" 1fr / minmax(0, 2fr) minmax(0, 3fr) }
	.wide { grid: "title control" auto "drawing drawing" minmax(0, 1fr) "facts facts" auto / minmax(0, 1fr) auto }
}
```

On a phone turn the axis, since a fixed `viewBox` only shrinks. Anything more follows below on the same canvas. Spend the code on the drawing: a few shapes, one transition, about 120 lines in all. Label sample data. Swap in another product's name: if the page still fits, draw something else.

## Set the system

- Outside a stage, choose restrained neutrals with an accent. Tools always do. Define only used roles across surfaces, text, actions, focus, selection, borders, statuses and data. Use OKLCH ramps with less chroma at extremes. Tint quiet ink toward its surface. Dark mode needs its own steps.
- Tools and reading use one family. Match display type to the material and language. Test the actual headline and glyphs. Use licensed local files or system faces. Tabular figures for data.
- Body 16 px, floor 14, functional text at least 11. Body leading 1.5–1.7, headings 1.05–1.25. Lines 45–75 characters. Tracking at least -0.04em. Space in 4 px steps, more above headings than below.
- Match selection, caret, focus, underline, scrollbar, placeholder and native controls to the palette.

## Audit the render

Use A19. Correct defects. Treat template signs as questions. Keep established patterns that work. Remove interchangeable decoration, repeated labels, empty slogans and effects unrelated to state. Does the subject still stand out?

Test every theme, longest and empty content, including 320 px and intermediate widths. Keep text selectable and legible. Compare before and after with motion reduced. Show the result for human judgment.

Record new visual language, component roles and open choices in `DESIGN.md`. Link the single token owner without copying values.
