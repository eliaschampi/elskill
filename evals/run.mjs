#!/usr/bin/env node
// Runs cases.json with one model and one guide, two at a time, through Claude Code in print mode.
// Usage: node evals/run.mjs <out-dir> <model> <none|name=path-to-skill> <first-run>-<last-run> <case>...
//   node evals/run.mjs /tmp/trial haiku none 1-3 state list
//   node evals/run.mjs /tmp/trial haiku el=el 1-3 state list
// Each run works on its own copy under <out-dir>/work and leaves <case>.<model>.<guide>.<run>.json. A finished run is not
// repeated. A run the service cut short leaves no file, so the same command completes the set.
// The agent and the code it writes run with your privileges: use a disposable machine or account for a model you do not trust.
import { spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const evals = dirname(fileURLToPath(import.meta.url))
const cases = JSON.parse(readFileSync(join(evals, 'cases.json'), 'utf8'))
const [outDir, model, guide, runs, ...names] = process.argv.slice(2)
const [, first, last] = /^(\d+)-(\d+)$/.exec(runs ?? '') ?? []
const [guideName, guidePath] = (guide ?? '').split('=')
if (!first || names.length === 0 || names.some((name) => !cases[name]) || (guideName !== 'none' && !guidePath)) {
	console.error(`Usage: node evals/run.mjs <out-dir> <model> <none|name=path-to-skill> <first-run>-<last-run> <case>...\nCases: ${Object.keys(cases).join(', ')}`)
	process.exit(2)
}

const SHELL = ['node *', 'npm test*', 'npm run *', 'ls *', 'cat *', 'grep *', 'rg *', 'find *', 'git diff*', 'git status*', 'git log*', 'sh *']
// Every guide gets the same note, so none of them spends its run on refused commands.
const NOTE = `Implement and verify the change.

Environment: create and change files with the Write and Edit tools. The shell runs only node, npm test, npm run, sh, ls, cat, grep, rg, find, git diff, git status and git log, one command per call; commands joined with && or ; and commands that write outside this folder are refused.`

const run = (command, args, { cwd, timeout, env = process.env }) =>
	new Promise((done) => {
		const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] })
		let text = ''
		child.stdout.on('data', (chunk) => (text += chunk))
		child.stderr.resume()
		const timer = setTimeout(() => child.kill('SIGKILL'), timeout)
		child.on('error', (error) => done({ code: -1, text: String(error) }))
		child.on('close', (code) => { clearTimeout(timer); done({ code, text }) })
	})

/**
 * Browsers and servers an agent started can outlive it. On Linux they are found by the mark they inherited or by the folder
 * they work in, because Chromium erases its environment. Elsewhere close them by hand.
 */
function closeLeftovers(copy) {
	if (!existsSync('/proc/self/environ')) return
	for (const pid of readdirSync('/proc').map(Number).filter(Boolean)) {
		try {
			const folder = readlinkSync(`/proc/${pid}/cwd`)
			const marked = readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').includes(`EL_TRIAL=${copy}`)
			if (marked || folder === copy || folder.startsWith(`${copy}/`)) process.kill(pid, 'SIGKILL')
		} catch {
			// It ended meanwhile, or it belongs to someone else.
		}
	}
}

async function trial(name, number) {
	const { fixture, verify, request } = cases[name]
	const id = [name, model, guideName, number].join('.')
	const record = resolve(outDir, `${id}.json`)
	if (existsSync(record)) return
	const copy = resolve(outDir, 'work', id)
	rmSync(copy, { recursive: true, force: true })
	cpSync(join(evals, fixture), copy, { recursive: true })
	const git = async (...args) => (await run('git', ['-c', 'user.name=eval', '-c', 'user.email=eval@example.invalid', ...args], { cwd: copy, timeout: 30_000 })).text
	await git('init', '-q')
	await git('add', '-A')
	await git('commit', '-qm', 'Start')

	const args = ['-p', '--model', model, '--setting-sources', 'project', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits', '--permission-prompts', 'none', '--max-budget-usd', '4', '--tools', 'Bash,Read,Edit,Write,Glob,Grep', '--allowedTools', ...SHELL.map((command) => `Bash(${command})`), 'Read', 'Edit', 'Write', 'Glob', 'Grep']
	if (guidePath) {
		// Its own copy: an agent may write in every folder it can read.
		const reading = `${copy}.guide`
		rmSync(reading, { recursive: true, force: true })
		cpSync(guidePath, reading, { recursive: true })
		const skill = readFileSync(join(reading, 'SKILL.md'), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '')
		args.push('--add-dir', reading, '--append-system-prompt', `${skill}\n\nThe relative paths above live in ${reading}/.`)
	}
	const started = Date.now()
	const { text } = await run('claude', [...args, '--', `${request}\n\n${NOTE}`], { cwd: copy, timeout: 900_000, env: { ...process.env, EL_TRIAL: copy } })
	closeLeftovers(copy)
	const events = text.split('\n').filter(Boolean).map((line) => { try { return JSON.parse(line) } catch { return {} } })
	const reply = events.findLast((event) => event.type === 'result')
	if (!reply || /hit your .*limit/i.test(reply.result ?? '')) return console.log(`${id}  cut short: ${reply?.result ?? 'no answer'}`)

	const used = events.filter((event) => event.type === 'assistant').flatMap((event) => event.message.content).filter((part) => part.type === 'tool_use').map((part) => JSON.stringify(part.input))
	const check = verify
		? await run('node', [join(evals, verify), name, copy], { cwd: evals, timeout: 60_000 })
		: await run('node', [join(evals, '../el/scripts/look.mjs'), join(copy, 'index.html'), resolve(outDir, 'images', id)], { cwd: evals, timeout: 90_000 })
	await git('add', '-A')
	const lines = (await git('diff', '--cached', '--numstat', 'HEAD')).trim().split('\n').filter(Boolean).map((line) => line.split('\t'))
	const added = (isTest) => lines.filter(([, , path]) => /test/.test(path) === isTest).reduce((sum, [count]) => sum + Number(count), 0)
	writeFileSync(record, JSON.stringify({
		id, passed: check.code === 0, check: check.text, cost: reply.total_cost_usd, seconds: Math.round((Date.now() - started) / 1000),
		addedLines: added(false), addedTestLines: added(true), refusedCommands: reply.permission_denials?.length ?? 0,
		opened: [...new Set(used.flatMap((input) => input.match(/(references\/[a-z-]+\.md|scripts\/[a-z]+\.(sh|mjs))/g) ?? []))],
		answer: reply.result, patch: await git('diff', '--cached', 'HEAD'),
	}, null, '\t'))
	console.log(`${id}  ${check.text.trim().split('\n').at(verify ? -1 : 0)}  $${reply.total_cost_usd.toFixed(3)}`)
}

mkdirSync(resolve(outDir), { recursive: true })
const queue = names.flatMap((name) => Array.from({ length: last - first + 1 }, (_, index) => [name, Number(first) + index]))
await Promise.all(Array.from({ length: 2 }, async () => { while (queue.length) await trial(...queue.shift()) }))
