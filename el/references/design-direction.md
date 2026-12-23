# Design direction

For a new visual identity, public page or redesign. [Design](design.md) governs tasks, states and access. Method informed by pbakaus/impeccable (Apache-2.0).

## Scope

The brief wins, explicit style choices included. Refine inside an existing identity, extend with its tokens, or replace only the named surface while preserving tasks and content.

| Surface | Lead with | Protect |
| --- | --- | --- |
| Persuade (landing, pricing) | Offer, proof and working action in the first view | Trust |
| Operate (app, admin, tool) | The fact that drives the decision | Familiar controls, speed, recovery |
| Read (docs, article) | A distinctive opening | A quiet reading column |
| Experience (portfolio, exhibit) | The work itself | Unobstructed access |

- **Existing app or tool (`Operate`):** refine inside existing tokens and controls; creativity belongs to how the deciding data is represented ([Composition](composition.md)), not a new skin.
- **Shared design system or component library:** keep the identity it already has (D2) and make it rebrandable. Grounds and neutral ink follow the brand seed, or stay neutral, the same way in light and dark. Only a library with no look yet starts from restrained neutrals. Primitives carry no page-level ornament.
- **New public identity (`Persuade`, `Experience`, `Read` opener):** derive an original visual point of view from the subject rather than reusing one fixed template.

## Direct a new identity

Commit to the direction in the first line of the CSS before writing layout or styles:

`/* direction: archetype, subject motif, palette source, typography */`

Choose the archetype that fits the job; never force every brief into one mold:

| Archetype | When to use | Structure |
| --- | --- | --- |
| Interactive stage | Visitors understand by manipulating one concrete object or comparison | Start from [stage.html](../assets/stage.html). Draw the subject large on a vivid color taken from it, place the control beside its visible effect and keep the deciding facts in view |
| Editorial sequence | The offer unfolds through argument and proof ([Composition](composition.md)) | Promise and working action in the first view, followed by evidence sections that vary scale and density |
| Live tool or specimen | Trying the artifact itself is the pitch | Open directly into the working artifact with quiet chrome |
| Catalogue or exhibition | Visitors browse and compare items | Disciplined rhythm, honest specimens and direct filtering or action |

- **Material over clichés.** Draw colors, letters and line weight from the subject's real tools, signage, place or packaging. Refuse unmotivated category clichés and knee-jerk escapes (generic cream with terracotta, near-black with one neon, violet gradient hero) unless the brief or material genuinely calls for them. Never ban valid color families or typography by dogma.
- **Color strategy.** Pick deliberately: restrained (tinted neutrals plus one accent; the usual start for a tool with no look yet), committed (one dominant hue owning a major region), or full (three to four named roles). Pale, dark and saturated grounds are all valid when the subject and contrast earn them.
- **Typography.** Pick a voice suited to the subject and covering every glyph the language needs (sans, serif, slab or mono). Tools and reading use one family. Use licensed local files or system faces. Test the real headline and body copy. Keep wrapping natural with `overflow-wrap: break-word`; reserve `anywhere` for unspaced tokens, hashes or URLs.
- **Truth and swap test.** State only real or clearly labeled sample facts (D8). Put another product's name and text on the layout: if it fits unchanged, sharpen the subject-specific motif.

## Set the system

- Primitives feed semantic roles (`canvas`, `surface`, `raised`, `ink`, `muted ink`, `action`, `focus`, `selection`, `border`, `success`, `warning`, `danger`, `data`). Components read roles only.
- Build OKLCH ramps with lower chroma near white and black to avoid sRGB clipping and hue shifts. Give dark mode its own calibrated steps, never a mechanical inversion.
- Measure: body 16 px (floor 14 px; functional text at least 11 px), leading 1.5–1.7 for body and 1.05–1.25 for headings, lines of 45–75 characters, tracking no tighter than -0.04em, tabular numerals for data, 4 px spacing base, more space above a heading than below it.
- Modern comes from craft, not ornament. Type steps of 1.125–1.2 for dense work and 1.25–1.333 for reading and marketing. Shadows have an offset and a soft blur. Color owns a region or marks one thing. Restraint needs a point of view too: gray text on white and a grid of identical cards is no decision.
- Match what the browser draws to the palette: selection, caret, focus ring, underline, scrollbar, placeholder and native controls.

## Audit the render

Run `node scripts/look.mjs <file-or-url>` (pass `--system` inside an existing design system, dashboard or component kit: cards, chips and labels stop counting as signs, color habits still do). Fix measurable defects first, including the contrast that identifies each control and any gradient or image surface flagged for a manual check. When a look existed before, put the same screens of the last release beside the new ones and explain every difference. Treat remaining pattern prompts as questions; keep any pattern the task or system earns.

Test every theme, rebranded brand hues (for libraries), 320 px and intermediate widths, longest and empty content, and `prefers-reduced-motion` while keeping state-carrying fades. Show the result for human judgment.

Record a new visual language, component roles and open decisions in `DESIGN.md`, linking the single token owner without copying values.
