# Design direction

Use with design.md for visual direction. Preserve the design system except where the brief replaces it. For browsers see web-platform.md. Informed by pbakaus/impeccable (Apache-2.0), rewritten.

## Contents
- Refine, extend, or replace
- Mode sets the ambition
- Derive the world
- Color strategy
- Type
- Craft floor
- Tells of no decision
- Subtract first
- Persist and judge

## Refine, extend, or replace

- **The brief wins.** Honor explicit style choices. Inspect the incumbent even without a design doc. **Refine** within its identity. **Extend** with its tokens and components. **Replace** the named surface's identity while keeping its content, tasks and constraints. Use public theme inputs and check an unchanged neighbor (D2, D3, D36).
- **For a new direction or replacement**, find one thing the product can show better than a familiar layout. Build that difference on one real screen. Keep it if people can see the intended relationship or complete the task more easily without losing access or recovery. For an exhibit, the experience itself can be the goal.
- **"Bolder" on a section:** touch only the named target. Amplify what the system already owns (its motif, its type scale at full strength) to the conviction its neighbors reach; one decisive move, then quiet everything around it. Skeleton test: strip the copy; does the bare structure still say what the section is? **"Quieter":** fewer weights, flatter surfaces, tinted neutrals, shorter motion. Restraint still needs a point of view; generic quiet is gray text on white and a grid of identical cards.

## Mode sets the ambition

Choose the mode from the surface, not the product (a tool's landing page is Persuade; a fashion house's docs are Read).

| Mode | Visitor | Ambition shows as | The world may lend |
| --- | --- | --- | --- |
| Persuade (landing, pricing, campaign) | Decides and acts | Full commitment: the opening makes the offer intelligible and desirable, exposes the real working action (a search, a slot picker, add to cart; not a link elsewhere), and shows something only this product can prove | Ground, type, structure |
| Operate (app, dashboard, admin, tool) | Completes a task | Make frequent work easy and errors recoverable | Type, palette, density; let the task guide changes to layout, navigation, and controls (D9) |
| Read (docs, article, changelog) | Understands | The frame carries the world (masthead, rail, ground, openers, how code and tables are set); the column stays calm: reading face, real contrast, 60-75ch, mono only for code | The frame, never the reading order |
| Experience (portfolio, gallery) | Is inside the work | The artifact leads from the first viewport; the interface recedes | The carrier |

Ask product questions only when evidence leaves them open: Persuade (who must act, what they should believe, which proof exists); Operate (task, key states, frequency); Read (the reader's question, structure); Experience (what leads).

For Operate surfaces, apply the [working-screen defaults](design.md#establish-direction).

## Derive the world

For Persuade, Experience, a Read frame, or a replacement:

1. **Ground it.** One line each: the product's unique mechanism; the audience's real scene (who, where, under what light); its cultural home; what this first surface must prove. Name the page this category always ships and its predictable opposite; both are the rut.
2. **Find a reference the audience recognizes.** A publication, sign, package, or notation may suggest how to organize the content. Start with the brief's direction when it supplies one. Explore alternatives only while a consequential visual choice remains open.
3. **Choose by resonance.** Fuse at most two and name one signature move concretely ("service health drawn as a transit map", "a schedule set in a timetable's column rhythm"). A world that shows up only as a color scheme has not found its move.
4. **Test the idea.** Swap in an unrelated product's name and content. If the composition still works unchanged, look for a stronger link to the product.
5. **Spend boldness once.** Give the signature move room. Keep supporting controls familiar.
6. **Truth binds claims, not demonstrations.** In greenfield work author illustrative content at full fidelity, label it synthetic, and list what to replace. Never invent prices, customers, benchmarks, or capabilities (D8).

## Color strategy

Choose the strategy before the colors: **Restrained** (tinted neutrals plus one accent), **Committed** (one saturated color owns 30-60% of the surface), **Full palette** (3-4 named roles), **Drenched** (the surface is the color). Persuade and Experience may take the bolder ones; Operate's floor is Restrained. Color commits at region scale, not as scattered accents. Light or dark follows the scene sentence from step 1, never the category.

Build roles, not swatches: canvas and raised surfaces, ink and secondary ink, action, focus, selection, borders, success, warning, error, info, data series. Ramps in OKLCH: vary lightness, reduce chroma near white and black. On a colored surface derive secondary text from that surface's hue, never gray; prefer explicit colors to stacked alpha, which makes contrast depend on what sits behind. Tint neutrals toward the hue only when it creates cohesion. Dark themes get explicit elevation steps and lower chroma; never invert. Data needs lightness, shape, or label as well as hue.

## Type

- **Operate and Read** favor a system stack or one workhorse variable family. **Persuade and Experience** can borrow a display face from the subject's era, trade or culture. Justify the choice with a real headline and the glyphs the audience needs. Self-host an open-license display face.
- **Hierarchy.** Combine weight, spacing and tone with a tighter type scale for dense work (1.125–1.2) or a wider one for reading and marketing (1.25–1.333, optionally fluid).
- **Web type:** body 16px (floor 14), functional text never under 11px, body leading 1.5-1.7 (wider measure needs more), headings 1.1-1.25, measure 45-75ch, display at most 6rem and long headlines smaller, tracking no tighter than -0.04em, wide tracking only on short uppercase labels, never all-caps or justified body.
- **Web wrapping:** `text-wrap: balance` on headings and short centered blocks, `text-wrap: pretty` on body (both progressive).
- **Light on dark:** slightly more leading and tracking, one weight step up. Paragraph rhythm by spacing or first-line indent, not both. Tabular numerals for data.

## Craft floor

Check the built render, batched in one look.

- **Contrast** per design.md; secondary text on color tinted from the surface.
- **Depth:** shadows carry an offset and a soft blur; a zero-offset colored halo is decoration.
- **Spacing:** tight groups, generous separation, more above a heading than below, a 4px-base scale (an 8-only scale misses the middle steps), `gap` for siblings. Read computed values. Squint test: primary, secondary, and groups still read in order.
- **Browser surfaces:** theme what you did not draw, from the palette: `::selection`, `caret-color`, `accent-color`, `scrollbar-color`, `:focus-visible` ring, underline thickness and offset, tabular numerals, `::placeholder`. Theme native controls; do not replace them. It is the cheapest signal a page was built, not assembled.
- **States and content:** hover, focus, disabled, loading, error, empty, with real content. Content is visible at rest: reveals enhance, never gate. Accessibility and focus order follow the visual sequence.
- **Copy:** the product's language, plain and active, controls name their action. Avoid em-dash overuse, buzzwords, aphoristic cadence.

## Tells of no decision

Keep a familiar treatment when the brief, identity or task earns it. Check what each default would obscure.

- **Structure.** If removing the labels leaves interchangeable icon cards, a hero and three boxes, or identical metric tiles, use the product's actual comparison, sequence or working action to organize the page.
- **Surface.** Cream and italic serif, neon on black, glass, gradients, glows, accent rails and decorative grids can mask a missing hierarchy. Try the page without them. Keep data marks for real information.
- **Type and motion.** Question decorative monospace, repeated uppercase kickers, blanket reveals and hover lifts. Use one coherent icon set. Give motion a specific state or relationship to explain.

## Subtract first

Remove a decorative treatment and repeat the task. Keep the comparison, status, frequent actions and accessible cues available. For a new restrained surface, start flat with one type family, three or four sizes and two or three weights. Add a component variant for a recurring role the existing set cannot express.

## Persist and judge

**Persist.** If a new visual language lacks an owner, record roles, type, elevation, components, usage and open decisions in `DESIGN.md` (A3). Keep every token value, sizes and ratios included, in its existing owner or a new token file; DESIGN.md names that owner and repeats no value. Generate platform themes from that owner when targets share roles.

**Inspect the running surface** in its supported themes. On web, sample compact, medium and wide viewports (for example 390, 768 and 1280 px) and the layout transitions between them. On native, use the target window or simulator with enlarged text, safe areas and the on-screen keyboard where applicable.

1. **Blur it:** the primary action and the three most important things stay identifiable.
2. **Remove color:** the hierarchy survives in grayscale.
3. **Stress it:** longest label, empty list, one row and hundreds, an error.
4. **Compare** variants only if the choice is still open. Use a sketch or focused render that exposes the difference. Claim a speed gain only if timed on the task.
5. **Subtract:** remove one more decoration; if the screen still reads as complete, it was not needed.

These show a composition communicates; whether it is beautiful still needs a person looking at it.
