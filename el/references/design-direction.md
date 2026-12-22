# Design direction

For a first look, a public page, a redesign or "make it less generic". [Design](design.md) still governs tasks, states and access. Method inspired by pbakaus/impeccable (Apache-2.0), in EL's own words.

## Contents
- Know how far to go
- Derive the look
- Set the system
- Audit in a second pass
- Keep it and judge it

## Know how far to go

The brief wins, explicit style choices included. **Refine** inside the current identity, **extend** it with its own tokens, or **replace** only the named surface and keep its content and tasks. "Bolder" means one decisive move inside the named target. "Quieter" still needs a point of view.

| Surface | It succeeds when | Boldness goes to |
| --- | --- | --- |
| Persuade: landing, pricing | The offer is clear and the real action works on the first screen | Composition, type, subject |
| Operate: tool, admin | Frequent work gets faster and errors recover | The form the data takes; the frame stays quiet |
| Read: docs, article | The reader keeps reading | Frame and openers; the column stays calm |
| Experience: portfolio, exhibit | The work is what people remember | The work itself |

## Derive the look

For a look that is new or being replaced; refining starts from the existing tokens. Write these five lines in your plan before any markup. With web access, first look at three products people praise for this same job: borrow a relationship from each, never the skin.

1. **Scene.** Who looks, where, in which light, and what they must do on the first screen.
2. **The page anyone would make** for this category: its layout, its palette, its letters. Name it, then refuse it. Refuse the usual escapes as well: cream with a serif and terracotta, near-black with one neon, newspaper hairlines with italic serif and mono labels, flat ink colors with hard shadows. Use one only when the brief asks.
3. **Material.** Take colors, letters and lines from this subject's own name, place, tools, packaging or paperwork. Write the source beside each choice. A choice without a source is a default: go back.
4. **The deciding value, drawn.** List what differs between the items and pick what people decide by: time, amount left, distance, price, risk. Write four ways to draw it, each with your guess of how many designers in a hundred would choose it; the guess exposes your habit. Build the least expected one that still makes the decision faster, large, with the action on it, as [Composition](composition.md) says. This drawing is the page. Cards that print the value as text are not a drawing.
5. **Swap test.** Put another product's name and text on it. If it still fits, return to step 3.

A ferry's page could be its tide curve with each departure on it. A seed shop could sell from a year drawn as sowing rows. Yours comes from your subject, not from these.

Build that idea on one real screen with real content. Label sample data as sample. Never invent prices, customers, results or capabilities.

## Set the system

- **Color.** Choose the strategy first: restrained (tinted neutrals and one accent), committed (one color owns a third or more), full (three or four named roles) or drenched (the surface is the color). Tools start restrained. Color fills a region or marks one thing; it is not sprinkled. Light or dark follows the scene. Define roles: canvas, raised, ink, quiet ink, action, focus, selection, border, success, warning, danger, data. Build ramps in OKLCH with less chroma near white and black. Quiet text on a colored surface takes that surface's hue. Dark themes get their own steps, not an inversion.
- **Type.** Tools and reading use one workhorse family or the system stack. A display face needs a reason in the subject and every glyph the language uses. The faces that appear first in your mind appear first in everyone's: try the real headline in three less expected ones. Serve a licensed file from the project. Without one, a system stack still has character: `Bahnschrift, "DIN Alternate"` industrial, `Optima, Candara` humanist, `Rockwell, "Roboto Slab"` slab, `"Avenir Next", Corbel` geometric.
- **Measure.** Body 16 px, never under 14; functional text never under 11. Leading 1.5 to 1.7 for body, 1.05 to 1.25 for headings. Lines of 45 to 75 characters. Tracking no tighter than -0.04em. Tabular numerals for data.
- **Space.** A 4 px base, more space above a heading than below it, unequal areas for unequal importance.
- **What the browser draws** also follows the palette: selection, caret, focus ring, underline, scrollbar, placeholder, native controls.

## Audit in a second pass

Run `node scripts/look.mjs <page>`. It measures defects, lists the template signs it finds and prints the cold read. Remove each sign and look again. Restore it only if the page now says less.

| If you see | Then |
| --- | --- |
| Three equal cards, or tiles that survive without their labels | Show the comparison, order or action behind them |
| A small label above every heading, numbered sections, pills | Delete them; let the headings speak |
| A status that never changes: "Live", a green dot, a version | Delete it |
| Text about how the page works or was made | Write to the visitor or delete it |
| Gradient, glow, glass, grid or noise backdrop, colored side stripe | Take it off and compare |
| An icon in a tinted square over each title | Keep the title |
| Everything centered and the same size | Align to one edge and let size follow importance |
| Reveals on scroll, cards that lift | Keep motion that explains a change |
| Slogans, "not X but Y", strings of dashes | One plain sentence a customer would say |

## Keep it and judge it

Record a new visual language in `DESIGN.md`: the material, the roles, when to use each component and what is still open. Token values live in one token file; `DESIGN.md` names that file and repeats no value.

Also look at 320 px and at the widths between 390 and 1280, in every theme, with the longest and the emptiest content. The drawing must still read on the smallest one. A cold read shows whether a composition communicates. Whether it is beautiful needs a person, so show it.
