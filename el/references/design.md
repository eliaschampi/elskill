# Design

Keep the project's system unless the brief replaces it. See [Composition](composition.md) for screens and [Direction](design-direction.md) for original work.

## Contents
- Start from the work
- List layout
- Across screens
- Give every state a next step
- Forms and saves
- Build from the system
- Access
- Words
- Look at the result

## Start from the work

Identify user, frequency, comparison and decision. Trace A3’s closest flow through action, feedback and recovery. Preserve terminology, shortcuts and focus order unless broken or explicitly replaced.

## List layout

1. **Header:** title, scope in force (branch, period), one primary action, the rare ones in a menu.
2. **Summary,** only if it answers the screen's question: two to four figures from the server.
3. **Filters,** with the active ones visible and kept in the URL. Lists, figures, exports and writes use the applied values, never a filter still being typed.
4. **One result set,** paged, with its own states.

## Across screens

- **Actions on their object:** page, section, row or dialog (**D14**).
- **D9. Make the next action obvious** and short to reach, by keyboard too. Repeated work deserves shortcuts, a sensible default and focus that lands where typing continues.
- **D13. Density follows the decision.** Everything read together fits one view. Compare with the tools experts use all day, not with a marketing page.
- **D15. Order columns by the decision.** One identifying field first, then the values that drive the action. Each field people compare or sort has its own labeled column. A second identifier gets its own column when it is compared, otherwise it lives in the detail. End-align figures, show the sort, keep headers when narrow. Hide a column while a filter fixes its value for every row.
- **D16.** Rows keep stable keys, selection and names. No essential action appears only on hover.
- **D17. Match the container to the work.** Edit one value in place. A dialog does one short thing and shows before and after when a balance changes. Long forms, grouped by task, line items and anything worth a link get a page. An error in a closed tab or step is announced from the open one. Many options need a search picker.
- **D18. Few alignment edges,** twice as much space between groups as inside them. Start-align working content.
- **D1. Selection, scroll and drafts survive** opening a detail and coming back.

## Give every state a next step

**D10.** Design these before the happy path looks finished:

| State | Shows |
| --- | --- |
| First load | The shape of the content, at its final size |
| Empty, first time | What will live here and the action that starts it |
| No results | The filters in force and how to clear them |
| Partial result | What is missing, so nobody takes it for the whole |
| Refresh failed | The old data, its time and a retry. Never "now" |
| Not allowed | What is missing and who can grant it, or nothing if it is sensitive (**D11**) |
| Failed | What happened, whether anything was saved, what to do |
| Unknown outcome | A check of the result before offering the action again |

## Forms and saves

- **D19. A draft starts once per record** and ends on success or a deliberate discard. New server data never overwrites typing.
- **D20. One submission at a time,** with progress and a way out. Closing the screen does not cancel the work on the server.
- **D21. Errors sit on their field,** the rest at the top of the form. Values stay, focus goes to the first problem (**D22**: Enter submits, in a real form).
- **D23. After a save, trust the server.** Patch the list only when filter, order, totals and page stay true; otherwise reload that query. Say "saved" even when the refresh after it fails.
- **D24. A retry repeats the same key and payload.** An edited payload is a new intent with a new key, sent once the outcome of the first is known.
- **D27. Drop late answers.** A response applies only if its route, tenant and filters are still the current ones.
- **D6. Figures, statuses, periods and permissions come from the server.** A preview may reuse the same pure function when it has every input.
- **D12. Name what will be lost.** Prefer undo when the action can be reversed, confirmation when it cannot or when it reaches many records.
- **D25.** Restore drafts after a new sign-in or a crash if privacy allows, scoped to the person and tenant, never with a password or payment data. **D26.** A checkbox belongs to a form; a switch acts at once. **D29.** Expired session, conflict, limit and lost network each have a path back. A problem that lasts is not a toast.

## Build from the system

- **D2. Extend the design system** through its public components, variants and tokens (**D3**). No second kit or icon set, no private selectors, no default changed for one screen. After changing a shared token, default or component, check another screen and theme that use it. Simplify without losing contrast, feedback, discoverability or access. The default look of a published system is part of its contract: seeds, type scale, radii and density change only when the person asked for a new look and approved a before-and-after.
- **D34. Share by behavior.** Reuse the flow for matching tasks and states. For visual similarity alone, share primitives. Compose locally. Add a variant only for a proven gap within the same contract.
- **D32. A surface has a role.** Group with space first. A card is one item or task and never holds another card. Elevation means a layer.
- **D4. Color carries meaning** with text or shape beside it. The brand color never stands for success or danger. Their filled buttons, side by side, at rest and on hover, must differ at a glance. Another hue is not proof (aim for 0.2 in OKLab). If the brand is red or green, move the status color and add an icon.
- **D8. Everything visible works and is true.** No dead controls, invented figures or decorative status. Keep only what the task needs.
- **D50. Untrusted content renders as text** or passes a sanitizer, and links accept known schemes only.
- **D38. Menus, dialogs and pickers use a proven primitive.** Try them at the edges of the window.

## Access

- **D39. Native elements first.** Links go, buttons act, labels name, headings structure, tables have headers. **D42.** Nothing interactive inside something clickable.
- **D40.** Use visible labels as accessible names. Icon buttons and dialogs have names, repeated actions name their row, informative images have alternatives, errors are tied to inputs and important changes are announced once.
- **D41.** Everything works by keyboard, in visual order, with visible focus. Focus enters a dialog, stays there and returns where it was.
- **D37. Combine the stresses:** a narrow window with enlarged text, the longest name in the table, a resize in the middle of the task.
- Web floor, [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/): text contrast 4.5:1, large text 3:1, and 3:1 for what identifies a control or its state: a field's outline, a checkbox, the focus ring. Dividers and card edges have no minimum, so keep them quiet. Text at 200%, no sideways scroll at 320 px, targets of 24 px. Check secondary text and text on tinted or gradient surfaces. Use a passing color for finished or cancelled rows, never `opacity`.

## Words

- **D43. Use the reader's language and terms.** Buttons name the result: "Void receipt", not "Accept".
- **D44. An error says what happened and what to do.** No blame, no internals; an id support can search.
- **D46. One owner formats** money, dates, plurals and units. Never turn an exact amount into a float to print it.
- **D45. Help states a limit or a consequence** before the action, never the label again. The interface speaks to the person using it, not about how it was built.

## Look at the result

Use A19 with long labels, zero, one and hundreds of real rows, and errors. Complete the task by keyboard. Check hierarchy without color. Compare the actual object before, after and on reversal. A changed label alone proves little. Fix blocked tasks and false states first.
