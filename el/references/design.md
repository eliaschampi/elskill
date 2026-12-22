# Design

For screens people work in: structure, states, forms, words and access. Keep the project's design system unless the brief replaces it. A whole screen also needs [Composition](composition.md); a product with no look of its own yet, a public page or a redesign also needs [Direction](design-direction.md).

## Contents
- Start from the work
- Lay out a working screen
- Give every state a next step
- Forms and saves
- Build from the system
- Access
- Words
- Look at the result

## Start from the work

Before any layout, write down who does this, how often, what they compare and what they decide. The relationship in the data picks the form, and [Composition](composition.md) has the forms. Without that answer everything becomes cards and tiles.

## Lay out a working screen

1. **Header:** title, scope in force (branch, period), one primary action, the rare ones in a menu.
2. **Summary,** only if it answers the screen's question: two to four figures from the server.
3. **Filters,** with the active ones visible and kept in the URL. Lists, figures, exports and writes use the applied values, never a filter still being typed.
4. **One result set,** paged, with its own states.
5. **Actions on their object:** page, section, row or dialog (**D14**).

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

- **D2. Extend the design system** through its public components, variants and tokens (**D3**). No second kit or icon set, no private selectors, no default changed for one screen. After changing a shared token or component, look at another screen that uses it.
- **D34. Reuse without repurposing.** If the render shows a gap, add a variant for the new role instead of changing what other screens use.
- **D32. A surface has a role.** Group with space first. A card is one item or task and never holds another card. Elevation means a layer.
- **D4. Color carries meaning** with text or shape beside it. The brand color never stands for success or danger.
- **D8. Everything visible works and is true.** No dead controls, invented figures or decorative status.
- **D50. Untrusted content renders as text** or passes a sanitizer, and links accept known schemes only.
- **D38. Menus, dialogs and pickers use a proven primitive.** Try them at the edges of the window.

## Access

- **D39. Native elements first.** Links go, buttons act, labels name, headings structure, tables have headers. **D42.** Nothing interactive inside something clickable.
- **D40.** Icon buttons and dialogs have names, repeated actions name their row, informative images have alternatives, errors are tied to inputs and important changes are announced once.
- **D41.** Everything works by keyboard, in visual order, with visible focus. Focus enters a dialog, stays there and returns where it was.
- **D37. Combine the stresses:** a narrow window with enlarged text, the longest name in the table, a resize in the middle of the task.
- Web floor, [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/): text contrast 4.5:1, large text and controls 3:1, text at 200%, no sideways scroll at 320 px, targets of 24 px. A finished or cancelled row gets a quieter color that still passes, not `opacity`.

## Words

- **D43. Use the reader's language and terms.** Buttons name the result: "Void receipt", not "Accept".
- **D44. An error says what happened and what to do.** No blame, no internals; an id support can search.
- **D46. One owner formats** money, dates, plurals and units. Never turn an exact amount into a float to print it.
- **D45. Help states a limit or a consequence** before the action, never the label again. The interface speaks to the person using it, not about how it was built.

## Look at the result

Run `node scripts/look.mjs <file-or-url>`, open the images, fix what it measures and do the cold read it prints. Repeat with real content: the longest label, zero rows, one, hundreds, an error. Finish the task with the keyboard alone. Remove color: the order of importance holds. Fix blocked tasks and false states across the flow before polishing one view.
