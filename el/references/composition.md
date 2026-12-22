# Composition

For a whole screen or page: which form the information takes, how to draw it true and what leads. [Design](design.md) covers states, forms and access.

## Finish one sentence

"In one second a person sees that …": a gap, an overlap, a limit, an order, a change. When nothing finishes it, a line of text is enough.

Then name the two demands that fight on this screen, such as *every appointment visible* and *the next action obvious*. Look for the form that gives both in full. Half of each is the template.

## Choose the form

Habit offers a grid of cards, a row of metric tiles, a list of dates and a dialog per record. Take the form of the need:

| People need to | Form | It stays true when |
| --- | --- | --- |
| See what fills time and what collides | Lanes | Start and length share one scale, now is a line behind the names, idle time keeps its width, a collision takes a second row |
| Compare records on the same fields | Table led by the deciding columns | Figures end-align, the sort shows, no value is cut |
| Know who is next | Queue | The wait is printed large and sets the order |
| Know how many are left | Units | One mark per item, the taken ones as outlines; past about 60 use a bar |
| Know how close a limit is | Scale | It starts at zero, the limit is marked, an excess is drawn past it |
| See which is larger | Bars | They start at zero, are sorted and carry the value at the tip |
| See what changed and when | Line | The event is marked on it, one series is strong, names sit at the line's end |
| Follow a balance | Ledger | Printed lines add up to the printed total, which comes last and largest |
| See where things are | Plan | Proportions and orientation match the real place, and the place is the button |
| Mark many people on many days | Matrix | Empty cells show and are filled in place |
| Enter the same record all day | One entry line | The keyboard is enough, the last entries stay in view, focus returns to the start |
| Find one among thousands | Search first | Results appear while typing |
| Notice what is wrong | Exceptions first | The normal is folded away and counted |
| Judge a case | Evidence beside the decision | Both stay in view |

- Position and length say more than color. One thing wears the accent: the one your sentence is about.
- Labels sit on the marks. A legend sends the eye away.
- A name is never cut. When it does not fit the mark, fold away what is already over, turn the axis, or put the name beside the mark. A longer axis inside a scroll area comes last, and it opens at now.
- A mark people can use is a real button with its text. The same facts read as a list for whoever cannot see the drawing. A scroll area with no control inside takes `tabindex="0"`, a role and a name, or the keyboard never reaches the rest.

Lanes need no library:

```html
<ol class="lane" style="--steps: 60; --rows: 2"><!-- 08:00 to 13:00 in steps of 5 minutes -->
	<li class="now" style="--from: 32" aria-hidden="true"></li><!-- first, so it stays behind the names -->
	<li style="--from: 24; --length: 12"><button>10:00 Ana Ruiz</button></li>
	<li style="--from: 30; --length: 6; --row: 2"><button>10:30 Leo Paz</button></li><!-- collides with the one above -->
</ol>
```

```css
.lane { display: grid; grid-template-columns: repeat(var(--steps), minmax(10px, 1fr)); grid-template-rows: repeat(var(--rows, 1), auto); overflow-x: auto; margin: 0; padding: 0; list-style: none }
.lane > li { grid-row: var(--row, 1); grid-column: calc(var(--from) + 1) / span var(--length, 1); margin-block: 6px }
.lane button { width: 100%; min-width: 24px; height: 100%; min-height: 24px; text-align: start }
.lane > .now { grid-row: 1 / -1; margin-block: 0; border-inline-start: 2px solid }
```

## Compose the screen

- **One element leads,** by area or by type: twice the next on a working screen, four times the usual text on a public page. The rest shares two sizes.
- **The shape speaks first.** Cover the headings: the form alone still says what kind of information this is.
- **Equal boxes only for equal things.** Uneven importance gets uneven space.
- **A working screen borrows little** from its subject: letters, color, density and one signature. Navigation and controls stay the ones people already know.
- **A public page is a sequence.** The first view gives the offer and the action. Each section answers the next question a visitor has in about forty words, with its evidence beside it: price, photograph, schedule, proof. Change scale from one to the next and stop when the questions end.
- **Recompose for the phone.** Keep the leading element, turn the axis, put the action within reach of the thumb. Shrinking is not composing.

## Let someone read it cold

You know too much about your own screen. For a public page or a main screen, give the images and nothing else to a fresh agent. Otherwise answer from the images before you reread the brief. `look.mjs` prints the questions. Compare the answers with your sentence: a wrong one is a defect of the page, never of the reader. Fix the largest and ask a new reader.
