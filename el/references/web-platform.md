# Web platform: modern, light, fast

Check the project's browser targets before taking on a dependency (D48).

## Tokens

Use existing roles first. For a new theme map primitives to semantic roles, then component aliases. Remap roles for dark mode, raising elevated surfaces in lightness. Start with spacing and alignment (D18), then borders or surface changes. Reserve shadows for floating layers. See the [CSS starting point](../assets/theme.css) only when creating a token owner. Check contrast on actual backgrounds in every supported theme.

## Platform features

Before reimplementing a control or layout, check the native option (dialog, popover, subgrid, container queries, anchor positioning). Verify the specific feature against supported browser versions using current MDN or Baseline data. Test the oldest supported target. Keep content and controls usable without enhancements. Gate optional CSS with `@supports` and scripts with feature detection. Exercise the fallback.

## Motion

Name the change motion explains, its cost and how often it runs. Keep one focal moment when the surface warrants it.

| Duration | Use |
| --- | --- |
| 100-150ms | Immediate feedback |
| 150-300ms | Routine state change |
| 300-500ms | Layout, overlay, view transition |
| 500-800ms | A deliberately authored focal entrance |

Exit faster than entry. Use exponential ease-out for arrivals. Reserve subtle spring or bounce for a deliberate effect. Give tools and reading surfaces fast feedback without page-load choreography.

- Reach past transform and opacity when the transition means something: shared-element and view transitions for continuity, bounded blur or backdrop for focus and depth, masks and `clip-path` for reveal. Keep those regions small and isolated.
- Keep content visible in the default state so a failed script never hides the page. Do not casually animate `width`, `height`, `top`, `left`, or margins; use transforms, FLIP, or grid techniques. Apply `will-change` only during a known animation.
- Hover moves a child, never the hovered element or its neighbors: a target that shifts under the pointer flickers at its edge. Delay optional hover reveals on entry only, so leaving stays immediate.
- `prefers-reduced-motion`: fewer and gentler, not none. Drop spatial movement; keep the opacity, color, and state changes that carry meaning. Pause any non-essential loop when off-screen or hidden; never autoplay sound.
- **3D, shaders and scroll scenes.** Honor a requested effect. Where the choice is open, prototype the lightest technique that shows the intended relationship. If the user reserves the choice, compare support and cost and wait for their selection. Apply A2 to unresolved constraints.
- Frame the subject so the key relationship reads at rest. Let keyboard and touch change one state shared by the scene and its fallback. Force renderer initialization to fail, then simulate loss mid-task. Change a control in each case and inspect the result. A working slider over a blank canvas fails. Preserve the selected state and the next action.
- Initialize near the viewport, render on change when possible and release resources on teardown. Trace frame times on a representative device against the project budget (A24). Aim for 50–60 fps on a mid-range device. Simplify if frames drop or input stalls.
- Judge motion from a recording or frame sequence, in normal and reduced-motion modes and for entrance and exit separately; one screenshot cannot show it.

## Performance

Measure before and after, on a real mid-range phone and a throttled network; fix the biggest bottleneck first. Published Core Web Vitals "good" thresholds are a floor, not a target: LCP under 2.5s, INP under 200ms, CLS under 0.1. A project budget measured from its own baseline wins (A24).

- **Fonts:** system stack or one variable family; subset with `unicode-range`; load only the weights and axes used; `font-display: swap` (or `optional`); preload only the critical file; metric-matched fallback (`size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`) so the swap does not shift layout.
- **Images:** AVIF or WebP, `srcset` plus `sizes`, explicit dimensions or `aspect-ratio` (CLS), lazy-load below the fold only, never the LCP image, quality around 80-85.
- **CSS and DOM:** flat DOM; `content-visibility: auto` and `contain` on long or independent regions; drop unused CSS; batch DOM reads before writes; virtualize very long lists.
- **JS:** split by route, remove unused dependencies, defer non-critical scripts, move heavy computation to a worker, break up long tasks. Do not add a dependency for what CSS or HTML expresses.
- **Network:** paginate, compress, cache, one CDN origin for static assets; remove unused third-party scripts; prefetch likely next pages.
