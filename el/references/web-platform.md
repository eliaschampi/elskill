# Web platform

For CSS, motion, fonts, 3D and browser speed. Use the platform before a library, and test the oldest browser the product supports.

## Contents
- Native first
- Tokens
- Motion
- 3D and scroll scenes
- Speed

## Native first

**The project's declared browser floor binds** (Baseline target, browserslist, README or analytics). Raising it is a compatibility change (A2) requiring explicit authorization.

Support as of December 2026. *Wide* works across modern targets without fallback. *New* reached the last major engine on the date shown: whenever the project's floor is older, write the working baseline first and layer the new feature behind `@supports` or a feature test. A library must never leave essential controls (menus, selects, tooltips, dialogs) broken on supported engines. *Partial* is an extra nothing depends on. Check MDN when the date matters.

| Need | Use | Support |
| --- | --- | --- |
| Modal | `<dialog>` with `showModal()`, `inert` | Wide |
| Menu, hint, light dismiss | `popover`; `popover=hint`, `closedby` | New 2025-01; New 2026-12 |
| Open them without script | `commandfor` and `command` on a button | New 2025-12 |
| Keep a popup beside its control | CSS anchor positioning | New 2026-12 |
| React to the space of a component | Container size queries, subgrid, `:has()` | Wide |
| Style by a container's value | Container style queries | New 2026-05 |
| Animate from `display: none` | `@starting-style`, `transition-behavior` | New 2024-08 |
| Continuity between states; between pages | View transitions | New 2025-10; New 2026-12 |
| Motion tied to scroll | Scroll-driven animations | New 2026-10 |
| Stagger by position | `sibling-index()` | New 2026-08 |
| A field that grows with its text | `field-sizing: content` | New 2026-06 |
| Skip work off screen | `content-visibility: auto` | New 2025-09 |
| Light and dark, mixed colors | `light-dark()`, `color-mix()`, OKLCH | Wide |
| Colors derived from one | Relative color; `contrast-color()` | New 2024-09; New 2026-04 |
| Styles limited to a part of the page | `@scope`; cascade layers | New 2026-03; Wide |
| Dates and zones in script | `Temporal` | New 2026-12 |
| Release resources at the end of a block | `using` | New 2026-12 |
| Styled `<select>`, `if()`, `interpolate-size`, masonry lanes, `corner-shape` | | Partial |

```css
/* The trigger sets anchor-name: --trigger. With several menus, limit it with anchor-scope on their common parent. */
.menu { position: fixed; inset: auto var(--edge) var(--edge); }
@supports (position-area: block-end) {
	.menu { inset: auto; position-anchor: --trigger; position-area: block-end span-inline-end; position-try-fallbacks: flip-block; }
}
```

## Tokens

Use the project's roles. For a new owner, primitives feed semantic roles and components read only the roles; start from [theme.css](../assets/theme.css). Dark mode remaps roles and gets lighter as surfaces rise. In OKLCH, chroma beyond what the screen can show shifts the hue, so lower it near white and black. Unlayered CSS beats every layer: give library styles a layer and product rules their own.

## Motion

Say what change the motion explains. If there is none, leave it out.

| Duration | Use |
| --- | --- |
| 100 to 150 ms | Feedback under the finger |
| 150 to 300 ms | A state changes |
| 300 to 500 ms | A panel, a layout, a view transition |
| 500 to 800 ms | One authored entrance, rarely |

- Leave faster than you arrive. Ease out on arrival. Working screens answer at once and never play an entrance.
- Animate transform and opacity. For size changes use a view transition or grid rows, not `width`, `height` or `top`.
- Content is visible at rest, so a failed script never hides it. Hover moves a child, never the element under the pointer.
- `prefers-reduced-motion` removes travel and keeps the fade or color that carries meaning. In a library, never place `* { transition-duration: 0s !important }` inside `@layer`: layered `!important` overrides unlayered consumer CSS and strips meaningful fades. Loops stop off screen. Sound never starts alone.
- Judge a recording, entering and leaving, in both motion modes.

## 3D and scroll scenes

Honor a requested effect. When the choice is open, prototype the lightest technique that shows the relationship. If the person wants to choose, show the differences and wait. The subject reads while still. Scene and fallback share one state that keyboard and touch can change. Make the renderer fail at start, then lose it halfway: the chosen state and the next action must survive. Start near the viewport, draw on change, release on leaving, and simplify when a mid-range phone drops below 50 frames per second.

### Who controls time?

- **Scrub.** Input selects the pose. For N frames use `round(clamp(p, 0, 1) * (N - 1))`. Test thresholds on the input before rounding. Hold the last visible frame before the next shot. Reverse, resize and return to the same position.
- **Select.** Input chooses a destination. Retarget from the visible pose. Choose C during A → B and ignore B’s late completion. Focus, label and picture must agree.
- **Play.** Derive picture and labels from media time. Pause and seek together.

Stop midway, reverse and restore a later view. Restore state without firing effects. Reduced motion also suppresses one-shot effects. Guard the trigger itself, including flashes. Keep the end state visible. A scrubbed delivery preview cannot deliver an order. Keyboard, reduced motion and fallback stills share the same landmarks.

## Speed

Measure on a mid-range phone with a slow network, before and after, and fix the largest cost first. Floor: LCP 2.5 s, INP 200 ms, CLS 0.1.

- **Fonts:** one variable family or the system stack, subset, only the axes used, the critical file preloaded, `font-display: swap` and a fallback adjusted with `size-adjust`.
- **Images:** AVIF or WebP, `srcset` and `sizes`, explicit dimensions, lazy only below the fold and never for the largest one.
- **Server first:** render public pages on the server and hydrate only what reacts. Start requests together rather than in a chain.
- **Script:** split by route, import narrowly, move heavy work to a worker and yield between chunks of long tasks.
- **Long pages:** page or virtualize, contain independent regions, read layout before writing it.
- **Third parties:** remove first, then delay. Each one needs an owner.
