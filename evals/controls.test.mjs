// Each verifier accepts the starting project with its control copied over it, and rejects the starting project alone.
// Run: node --test evals/controls.test.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

const evals = import.meta.dirname
const cases = Object.entries(JSON.parse(readFileSync(join(evals, 'cases.json'), 'utf8'))).filter(([, { verify }]) => verify)

for (const [name, { fixture, verify }] of cases) {
	test(name, (t) => {
		const project = mkdtempSync(join(tmpdir(), 'el-control-'))
		t.after(() => rmSync(project, { recursive: true, force: true }))
		const judge = () => spawnSync('node', [join(evals, verify), name, project], { encoding: 'utf8' })

		cpSync(join(evals, fixture), project, { recursive: true })
		const start = judge()
		assert.notEqual(start.status, 0, start.stdout)

		cpSync(join(evals, dirname(fixture), 'control'), project, { recursive: true })
		const repaired = judge()
		assert.equal(repaired.status, 0, repaired.stdout + repaired.stderr)
	})
}
