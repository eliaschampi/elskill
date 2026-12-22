# Svelte and SvelteKit

Read the installed majors first: `svelte`, `@sveltejs/kit`, `typescript`. Examples use Svelte 5 and Kit 2; the last section lists what Kit 3 changes. Keep the project's transport: actions and loaders, or its typed API client, never both for one resource.

## Contents
- State
- Load and actions
- Kysely
- A form that survives
- Lists and late answers
- Dialogs
- Syntax to prefer
- SvelteKit 3
- Prove it

## State

| Information | Owner |
| --- | --- |
| Person, tenant, shared context | `locals` on the server, layout load for pages, invalidated when any of them changes |
| Page data | The route's `load` |
| Filter, order, page, open tab | The URL |
| Draft | The form component, one instance per record |
| Anything computable | `$derived` |
| Socket, timer, observer, canvas | `{@attach …}` or `$effect`, with cleanup |

- `$effect` never copies state into state. Use `$state.raw` for server data you replace and `$state` for a draft you edit.
- Props are read, not mutated. A `$derived` may be assigned for an optimistic value and returns to its source when that changes. Do that only for a change people can undo, one write at a time.
- On the server, a module variable is shared by everyone. Keep people's data in `locals` or context.

## Load and actions

The route translates HTTP. The operation in `$lib/server` authorizes, decides and writes.

```ts
export const load: PageServerLoad = async ({ locals, params }) => ({
	order: await readOrder(locals.db, locals.actor, params.id)
})

export const actions: Actions = {
	cancel: async ({ locals, params, request }) => {
		const input = parseCancel(await request.formData())
		if (!input.ok) return fail(400, { values: input.values, errors: input.errors })
		const result = await cancelOrder(locals.db, locals.actor, params.id, input.value)
		if (!result.ok) return fail(409, { values: input.values, errors: { form: result.message } })
		return { cancelled: result.id }
	}
}
```

- Every `load`, action and endpoint authorizes. A layout check does not stop a direct POST.
- What `load` returns reaches the browser. Select the fields by name.
- Start independent reads together. Call `await parent()` only after them, or never.
- `redirect` and `error` work by throwing. Keep them outside `try`, or rethrow with `isRedirect` and `isHttpError`.
- Refresh narrowly: `depends('app:orders')` in the load, `invalidate('app:orders')` after the change.

## Kysely

- Pass `trx` to every query in the transaction. The outer `db` inside the callback escapes it.
- Add each filter only when it is present. Page by key with one row comparison:

```ts
let query = db.selectFrom('orders').select(['id', 'opened_at', 'state']).where('tenant_id', '=', tenant)
if (state) query = query.where('state', '=', state)
if (after) query = query.where(({ eb, refTuple, tuple }) => eb(refTuple('opened_at', 'id'), '<', tuple(after.at, after.id)))
return query.orderBy('opened_at', 'desc').orderBy('id', 'desc').limit(51).execute()
```

- Load children in the same statement with `jsonArrayFrom` from `kysely/helpers/postgres`.
- `pg` returns `numeric` and `bigint` as strings. Keep money exact; `Number()` is only for counts. A `date` column becomes a local `Date` and can move a day: register `types.setTypeParser(1082, (day) => day)`.
- Generated types come from the migrations. SQL rules are in [Backend](backend.md).

## A form that survives

```text
editing -> submitting -> saved    -> closed, or a new draft with a new key
                      -> refused  -> editing, values and errors kept
                      -> unknown  -> check the result, or repeat the same key and payload
```

```svelte
<script lang="ts">
	import { enhance } from '$app/forms'
	import type { SubmitFunction } from '@sveltejs/kit'

	let { form } = $props()
	let key = crypto.randomUUID() // belongs to this payload; look up an unknown outcome before sending an edited one
	let saving = $state(false)

	const submit: SubmitFunction = ({ formData, cancel }) => {
		if (saving) return cancel()
		saving = true
		formData.set('requestKey', key)
		return async ({ result, update }) => {
			if (result.type === 'success') key = crypto.randomUUID()
			try {
				await update()
			} finally {
				saving = false
			}
		}
	}
</script>

<form method="POST" action="?/pay" use:enhance={submit} oninput={() => (key = crypto.randomUUID())}>
	<label>Amount <input name="amount" inputmode="decimal" value={form?.values?.amount ?? ''} required /></label>
	{#if form?.errors?.form}<p role="alert">{form.errors.form}</p>{/if}
	<button disabled={saving}>{saving ? 'Charging…' : 'Charge'}</button>
</form>
```

- Wrap an editor in `{#key record.id}` so each record gets a fresh draft. Never key by a value that changes while typing.
- A refresh that fails after a save is a refresh problem. Say it was saved.
- Store a draft only when privacy allows, scoped to person and tenant, with cleanup. Never a password or a card.

## Lists and late answers

- `load` parses the filters and returns them, so the page shows the scope that was applied. Changing a filter starts again from the first page.
- For your own requests, build the address in `$derived`, pass `getAbortSignal()` to `fetch` inside the reactive read, and drop an answer whose address is no longer current.
- Patch a list after a mutation only with the full row and unchanged order, totals and page. Otherwise invalidate.

## Dialogs

Use the project's wrapper, or native `<dialog>`. It needs a name, one way out shared by Escape, backdrop, button and Back, and it asks before dropping a dirty draft. Unmount after the closing animation. A failed save must leave it closable.

## Syntax to prefer

Runes are the only mode for new code. `{@attach}` replaces `use:`, which warns since 5.62; there, write `{@attach (node) => enhance(node, submit).destroy}`. `class={[base, { active }]}` replaces `class:`. `createContext` types a context. `{#snippet}` replaces slots. `<svelte:boundary>` contains a failing region, on the server too since 5.53. Markup can declare its own values since 5.56.

`await` in components and remote functions (`query`, `form`, `command`) are still experimental. Use them only where the project already turned them on; a remote form's input takes `{...form.fields.amount.as('text')}`, not a `name`. TypeScript 7 checks `.svelte` files only with `@sveltejs/ts-content-mapper` listed in `contentMappers`.

## SvelteKit 3

On 2.x keep the 2.x APIs. When asked to move, run `npx sv migrate sveltekit-3` from the latest 2.x. What older knowledge gets wrong:

- **Config** lives in `sveltekit({ … })` inside `vite.config`. `svelte.config.js` is not read. Needs Node 22.17, TypeScript 6 and Vite 8.
- **Imports:** `#lib` from `package.json` replaces `$lib`, with file extensions. `$app/state` replaces `$app/stores`, `$app/env/{private,public}` replaces `$env`, `resolve()` and `asset()` replace `base` and `assets`.
- **Navigation:** `goto(url, { shallow: true, state })` replaces `pushState`, with `replace: true` for `replaceState`; `refreshAll` replaces `invalidateAll`.
- **Server:** CSRF is always on, with `csrf.trustedOrigins` for exceptions and `paths.origin` behind a proxy. `handleError` also receives expected errors. `redirect` outside the site needs `{ external: true }`. Cookie `path` defaults to `/`. Use `Response.json()`. Any `server` directory outside routes is private.
- **Forms:** enhanced forms receive the status given to `fail`.

## Prove it

Run the flow in a browser: submit with Enter, twice, with an error, with the network cut, with an expired session, while navigating away, and with two people in one server process. Call the action directly without permission. Check focus and draft after closing and reopening. The type checker proves none of these.
