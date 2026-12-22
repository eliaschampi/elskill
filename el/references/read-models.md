# Read models

For screens that read more than they write: reports, charts, dashboards, exports, activity and audit views. Facts stay in [Backend](backend.md); screens follow [Design](design.md).

## Decide first

| Question | Answer needed |
| --- | --- |
| Who asks, and what will they decide with it? | No reader, no report |
| What is each figure made of? | Rows the reader can open. A total nobody can open is a defect |
| Which period? | One owner for the business zone and its bounds; queries receive bounds |
| How much data? | Rows per period at the size the product must serve, and a budget for the first page |
| Who may read it? | The permission that already reads those facts, in the same scope |

## Read side

1. **Add where the data lives.** One statement per block returns rows grouped, ordered and filled for empty periods. The server maps, the client draws. Nobody sums in a handler or a browser. Blocks that must agree read one snapshot.
2. **Send data, not prose.** Exact figures with units, states as keys, a difference as its own type (balanced, short by, over by). Never a sign or word the client must parse.
3. **One predicate per period.** Detail, day and month use the same one, and a test proves that they add up to each other.
4. **The comparison travels along:** the same figure for the previous equal period comes from the server.
5. **Store an aggregate last.** First the index the plan needs, then a query that starts from the small side, then a row written when a period closes for good, then partitions. Never a counter the application maintains.
6. **Measure at real volume** with the production role and a generic plan, and record both.
7. **An export runs the report's own query,** bounded, with cells protected from spreadsheet formulas, and leaves a record when the data is sensitive.

## Activity and audit

- Actions are a closed set. Each has one sentence built from typed data, so an action without its wording fails a check.
- Record who, in which role, when, in which scope and about what. No secrets. Privileges make it append-only.
- Index the three questions people ask: this tenant, this person, this object.
- **"Not done" is derived.** What was opened and not closed, or sent and not received, comes from one query and disappears when the fact arrives. No task table, no "mark as done".

## Screen

- The answer first, then filters in the URL, then one table, then the detail. Exceptions are visible without scrolling.
- A chart answers the question in its title, sits above the table of the same data, and its marks open their rows. Few per page.
- A period lists every unit, empty ones included. A missing day reads as missing, not as zero.
- Money and counts follow D15; stale figures show their time (D10).

## Prove it

Totals agree across levels. A reader of one scope sees only its rows at every level and in the export. Page and blocks meet the budget at volume.
