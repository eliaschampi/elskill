# Design rules (D1-D50)

Interaction, presentation, accessibility. Preserve the existing design system.

## Contents
- Which rules apply
- Establish direction
- Foundation (D1-D8, D50)
- Task and structure (D9-D18)
- Forms and async work (D19-D30)
- Visual craft (D31-D38)
- Accessibility and language (D39-D49)
- Verify the rendered result

## Which rules apply

| Change | Rules |
| --- | --- |
| Wording, labels, messages | D43-D46 |
| Styling within the existing system | D2-D5, D31-D38 |
| Page, list, table, navigation | D1-D18, D27-D30, D39-D42 |
| Report, dashboard, chart, activity view | D6, D10, D13-D15, read-models.md |
| Form, dialog, mutation | D1-D8, D14, D17, D19-D29, D39-D42 |
| Dependency, heavy asset, slow screen | D47-D49 |
| Showing user, model, or third-party content | D50, security.md |
| New visual language or redesign | Establish direction, D31-D38, design-direction.md |

Check browser support before reimplementing a primitive in JavaScript (web-platform.md). Use native toolkit controls, semantics and input conventions on native targets.

## Establish direction

Inspect the target and a working neighbor with real content, device and network constraints. Follow the brief on preserving, extending or replacing the visual language. Test a new direction on one screen (design-direction.md).

**Operate defaults.** Compare with the best tools operators know. Show the rows, labels and figures needed for a frequent decision in one pass. Feature a summary only when it answers the page's question. Use color for state, selection and data. Check action and recovery at working density.

## Foundation

- **D1. Give task state a stable owner.** Preserve selection and drafts across split-pane and detail layouts. Derive computable values from their inputs. Keep focus and animation local and release view subscriptions on disposal.
- **D2. Extend the design system.** Prefer its public components, utilities, semantic tokens; no competing kit for one screen.
- **D3. Respect public styling boundaries.** Use public variants and theme inputs. Extend the owner for a missing capability. Never target private selectors or widget internals.
- **D4. Make color meaningful.** Pair status color with text or shape; use semantic foreground/background pairs. Brand color never redefines success, danger, or other feedback.
- **D5. One icon language.** The installed set, consistent stroke and size, narrow imports. Hide decorative icons from assistive tech; controls still need names.
- **D6. Respect the authority boundary.** The server authorizes and validates writes. Client checks use native constraints or shared validation. Render server-owned figures, status, periods and permissions from typed facts. For a provisional preview, reuse the pure calculation locally when all inputs are available. For private or changing server facts, coalesce requests and discard stale replies. Client-only calculations stay local.
- **D7. Reuse state owners.** Contract types, transport, notifications, navigation, formatting, brand, and session each have an existing home. Locale, currency, and time zone come from product context.
- **D8. Ship working affordances.** Every visible action performs its promised task. No decorative controls, fabricated metrics, invented testimonials, or empty future routes.
- **D50. Render untrusted content as text.** Sanitize markup before rendering it, including in embedded web views. Allowlist URL schemes and validate deep-link destinations before dispatch (security.md).

## Task and structure

- **D9. Make the next action obvious.** Use familiar controls for the primary task. For reported friction, try the smallest interaction change. Repeat the task before and after, including keyboard use. Distinguish observed steps, errors or recovery from expected benefits.
- **D10. Design transitions.** Initial load, empty, no results, partial results, permission limits, validation, submission, success, failure, offline/timeout, stale data. Each state names the next useful action.
- **D11. Explain prerequisites.** Use server-provided capabilities and reasons. Hide irrelevant or sensitive actions; disable with an explanation when discovery helps the task.
- **D12. Name destructive consequences.** Identify the object and the irreversible effect. Choose confirmation or undo by reversibility and risk; color alone is not confirmation.
- **D13. Set density by the decision.** For frequent work, keep the evidence an operator reads together visible in one scan. Test spacing and grouping with realistic volumes and labels.
- **D14. Recompose a group when it grows.** Place each action at its scope (page, section, row or dialog). A needed control with no home signals a missing group. Give the view one primary action. Keep it and frequent actions visible as rare ones move into a menu. Split long forms by task and keep errors discoverable across sections, tabs or steps.
- **D15. Order columns by the decision.** Lead with one identifying field, then the values that drive the next action. Give each field compared, sorted or scanned down the rows its own labeled column. A second identifier belongs in its own column if needed for comparison, otherwise in detail with occasional lookups. End-align figures, show sort order and preserve headers at narrow widths. Hide a column while a visible filter fixes its value for every row, then restore it. Page or virtualize growing results. Use lists for recognition and cards for self-contained items.
- **D16. Preserve identity.** Stable row keys, clear selection and status, action names that identify their target. Essential actions never hide behind hover alone.
- **D17. Match the container to the work.** Creating or editing a record alone gives no reason to open a modal. Edit a local value inline. Use a dialog for a short interruption, a page for deep links, line items or long forms. For a large collection, a search picker shows the selected item.
- **D18. Fit layout to content.** Establish reading order, alignment and responsive groups with real labels and values. Use few alignment edges and at least twice the inner gap between groups. Start-align working content. Center only standalone blocks such as empty states.

## Forms and async work

- **D19. Give each draft a lifecycle.** Initialize once per identity, keep recoverable failures, reset after success or deliberate discard. Match the installed dialog lifecycle, including exit animation and focus restoration.
- **D20. Prevent duplicates without trapping the user.** Guard concurrent submissions and show progress. Any restriction on dismissal during a critical operation needs a bounded wait and recovery; failure must not leave an unclosable modal. Closing the UI does not prove server cancellation.
- **D21. Keep errors near their owner.** Field errors on controls, operation errors in the form, values retained, messages associated programmatically. Separate submission failure from a later refresh failure.
- **D22. Support keyboard submission.** A real form, sensible Enter, focus on the first invalid field or an error summary. Clear stale errors when corrected without erasing useful feedback early.
- **D23. Reconcile authoritative results.** Patch locally only when the response preserves filters, sort, aggregates, and pagination; otherwise invalidate the affected query through its owner. Never blind-append to a filtered page.
- **D24. Preserve retry identity.** An idempotency key belongs to one immutable submission intent. Reuse it after an ambiguous response; a changed payload gets a new intent and key. Reconcile an unknown result before offering another irreversible operation.
- **D25. Protect drafts across interruption.** Follow product privacy rules on restoration after navigation, reauthentication or process death. Keep secrets and other tenants’ drafts out of shared storage.
- **D26. Match controls to their promise.** A checkbox contributes to a submitted form; a switch changes an immediate setting. Persistent problems get persistent feedback; transient success may use notifications.
- **D27. Load data at its owner.** Route loaders, actions, or the existing query layer. Key requests by route, tenant, filters, identity; cancel or discard stale responses so old results never overwrite a newer view.
- **D28. Reuse the transport boundary.** Resource calls stay on the existing client or framework actions, preserving cancellation, typed errors, authentication, request context. No raw requests scattered through components.
- **D29. Recover explicitly.** Handle reauthentication with a safe internal return path, denials, field errors, rate limits, conflicts and network loss. Distinguish failed writes from unknown outcomes. Statically check presentation handlers for closed error-code unions. Provide a safe runtime fallback for newer wire codes.
- **D30. Choose web rendering per surface.** Keep SSR or prerendering for public reading and discovery where appropriate. Isolate browser-only components so interactive work can coexist with SSR.

## Visual craft

- **D31. Make hierarchy intentional.** Typography, proportion, spacing, and content establish identity. Avoid habitual gradients, glass, icon grids, and metric cards unless the brief justifies them; honor an explicitly requested style.
- **D32. Give surfaces a role.** Group with spacing and alignment. A card distinguishes an item or task. Never nest cards for decoration. Reserve elevation for actual layers.
- **D33. Keep geometry and motion coherent.** System spacing, radius, elevation, and timing tokens. Motion explains state or continuity, respects reduced motion, never delays input or comprehension.
- **D34. Reuse before inventing.** Look for an existing token, variant, primitive, or neighboring pattern. Extract a shared primitive only when consumers share a visual responsibility.
- **D35. Simplify without removing capability.** Cut props, branching, duplicated controls, decoration, while keeping contrast, feedback, discoverability, accessibility.
- **D36. Scope styles to their owner.** Use a subtree theme or low-specificity CSS. Check an unrelated view after changing a shared default.
- **D37. Adapt to the available window and input.** Choose layout by content width and text scale. A narrow window may still have a keyboard. Resize mid-task and finish with the same input method.
- **D38. Make overlays robust.** Established primitives for positioning, clipping, stacking, scrolling, focus. Test near viewport edges and under zoom.

## Accessibility and language

- **D39. Native semantics first.** Links navigate, buttons act, labels identify inputs, headings describe structure, tables expose headers. ARIA supplements correct behavior; it does not repair a clickable generic element.
- **D40. Name controls accessibly.** Associate help and error text, label icon-only actions, useful image alternatives. Convey state beyond color; announce important async changes without repetition.
- **D41. Verify focus.** Every action works by keyboard with visible focus. Focus enters a dialog, stays inside a modal, returns sensibly on close. Pick an initial target suited to every input device (a heading can avoid raising the mobile keyboard). Honor standard dismissal except a justified, bounded critical operation.
- **D42. Preserve interaction semantics.** No controls nested inside a clickable card. Menu roles only for real menus. Keyboard alternatives for pointer-only gestures.
- **D43. Write in the product's language.** Concrete verbs and objects, consistent domain terms, direct consequences. Product copy follows the product's locale.
- **D44. Make errors actionable.** State the problem and the recovery, without blame or internals. Unexpected failures may show a safe support reference, never stack traces or secrets.
- **D45. Explain consequences in help text.** State constraints before submission, especially irreversible ones. Never repeat the label as its description.
- **D46. Centralize formatting.** Locale-aware helpers for dates, plurals, units, exact money. Preserve identifier strings and business time semantics; never convert exact decimals to floats just to render.
- **D47. Measure user-facing cost.** Check loading, input delay, frame timing, layout stability and shipped size on a representative target. Trace missed frames to work on the UI or rendering thread before moving it.
- **D48. Justify dependencies.** Weigh shipped bytes and accessibility alongside A15. An accessible primitive can remove substantial custom behavior.
- **D49. Remove unnecessary work.** No request waterfalls, repeated context loads, oversized assets, unused imports. Split expensive features at useful boundaries; excessive chunking or lazy-loading critical content can hurt.

## Verify the rendered result

Exercise the task and recovery on a shipped target. Inspect accessibility names, roles and focus, and capture layout, contrast and motion. For platform defects record the failing configuration (OS, window, text scale or input) and check a working control.

On the web use [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) unless the project requires stricter. Check rendered text contrast (4.5:1 normal, 3:1 qualifying large text), non-text UI contrast (3:1), text resize to 200%, reflow at 320 CSS px for vertical scrolling, visible unobscured keyboard focus, and pointer targets of at least 24 by 24 CSS px or an applicable exception. On native targets check the platform's text scaling, accessibility settings and target-size guidance.

Fix blocked tasks, misleading state and inaccessible paths across the flow before polishing one view. Then trace each inconsistency to its narrowest owner. A missing token, one-off component, mismatch between comparable flows and local defect call for different fixes. Use existing accessibility and visual checks. Report only captures inspected and interactions exercised. Identify missing evidence.
