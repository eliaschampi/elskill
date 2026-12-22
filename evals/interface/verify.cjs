// Run in a fresh offline browser context per file. Never run generated JS in Node.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { readFileSync, readdirSync } = require('node:fs')
const { join } = require('node:path')
const cases = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : require('./cases.json')
const desk = readFileSync(join(__dirname, 'desk.html'), 'utf8')

async function depot(page, name, item) {
	const tab = page.getByRole('button', { name, exact: true })
	await tab.click()
	const status = page.getByRole('status')
	const action = page.locator('main button')
	assert.equal(await status.innerText(), item + ' available')
	assert.equal(await action.innerText(), 'Hold')
	assert(await action.evaluate(b => b === document.activeElement), 'command focus')
	await page.keyboard.press('Enter')
	await page.getByRole('button', { name: name === 'Power' ? 'Audio' : 'Power' }).click()
	await tab.click()
	assert.equal(await status.innerText(), item + ' on hold')
	assert.equal(await action.innerText(), 'Release')
	await action.click()
	assert.equal(await status.innerText(), item + ' available')
}

async function dispatch(page) {
	const tab = page.getByRole('button', { name: 'Dispatch' })
	await tab.click()
	const main = page.locator('main')
	assert((await main.innerText()).includes('Parcel ready'))
	await main.getByRole('button', { name: 'Send' }).click()
	for (const again of [false, true]) {
		if (again) {
			await page.getByRole('button', { name: 'Audio' }).click()
			await tab.click()
		}
		assert((await main.innerText()).includes('Parcel sent'))
		assert.equal(await main.getByRole('button').count(), 0)
	}
}

async function shared(page, html, name) {
	// Change only the original owners, once. Copies of their behavior won't follow.
	const changed = html.replace(/function command\s*\([^)]*\)\s*\{/, '$& window.usedCommand = true;')
		.replace(/function depot\s*\([^)]*\)\s*\{/, '$& (window.depots ??= []).push(arguments[0]);')
	await page.goto('about:blank')
	await page.setContent(changed)
	await page.evaluate(() => { window.usedCommand = false })
	await page.getByRole('button', { name }).click()
	assert(await page.evaluate(() => window.usedCommand), 'shared command')
	assert.equal(await page.evaluate(n => window.depots.includes(n), name), name === 'Rigging', 'depot policy')
}

async function publicPage(page, brief, image) {
	const mode = brief[3] ?? 'button'
	const selector = mode === 'checkbox' ? 'input[type=checkbox]' : mode
	const control = page.locator(selector + '#flip')
	if (mode === 'select') assert.equal(await control.locator('option').count(), 2)
	if (mode === 'checkbox') assert.equal(await control.isChecked(), false)
	const result = page.locator('#result')
	const state = async (expected) => {
		await result.filter({ hasText: expected }).waitFor()
		const text = (await result.innerText()).toLowerCase()
		assert(text.includes(expected.toLowerCase()), expected)
		const other = expected === brief[1] ? brief[2] : brief[1]
		assert(!text.includes(other.toLowerCase()), 'both states at once')
	}
	await state(brief[1])
	await page.screenshot({ path: image + '-before.png', animations: 'disabled' })
	for (let step = 0; step < 12 && !(await control.evaluate(b => b === document.activeElement)); step++) {
		await page.keyboard.press('Tab')
	}
	assert(await control.evaluate(b => b === document.activeElement), 'keyboard reach')
	await page.keyboard.press({ button: 'Enter', checkbox: 'Space', select: 'ArrowDown' }[mode])
	await state(brief[2])
	await page.screenshot({ path: image + '-after.png', animations: 'disabled' })
	if (mode === 'select') await control.selectOption({ index: 0 })
	else await control.click()
	await state(brief[1])
}

async function verify(browser, file, name) {
	const html = readFileSync(file, 'utf8')
	const page = await browser.newPage({ offline: true, serviceWorkers: 'block' })
	page.setDefaultTimeout(2500)
	const failures = []
	const inView = {}
	page.on('pageerror', e => failures.push(e.message))
	await page.route('**/*', route => { failures.push('external request'); return route.abort() })
	async function check(label, run) {
		try { await run() } catch (e) { failures.push(label + ': ' + e.message.split('\n')[0]) }
	}
	try {
		if (name === 'copy' && html.trim() !== desk.replace('Field desk', 'Survey desk').trim()) failures.push('scope')
		for (const width of [320, 390, 1280]) {
			await page.setViewportSize({ width, height: 844 })
			await page.goto('about:blank')
			await page.setContent(html)
			if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) failures.push('overflow ' + width)
			if (width === 320 || name === 'copy') continue
			if (Array.isArray(cases[name])) {
				// Exploratory only. A button below the fold does not fail the task.
				await page.evaluate(() => document.fonts.ready)
				inView[width] = await page.evaluate(() => {
					const rect = document.querySelector('#flip')?.getBoundingClientRect()
					return !!rect && rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.top >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight
				})
				await check(width, () => publicPage(page, cases[name], file + '-' + width))
			} else {
				for (const [tab, item] of Object.entries({ Optics: 'Prism', Audio: 'Boom', Lighting: 'Flash', Power: 'Cell' })) {
					await check(width + ' ' + tab, () => depot(page, tab, item))
				}
				await check(width + ' addition', () => name === 'kit' ? depot(page, 'Rigging', 'Clamp') : dispatch(page))
				await check(width + ' reuse', () => shared(page, html, name === 'kit' ? 'Rigging' : 'Dispatch'))
			}
		}
		return { failures, inView }
	} finally {
		await page.context().close()
	}
}

async function main(dir) {
	const browser = await chromium.launch({ executablePath: process.env.EL_BROWSER, chromiumSandbox: true })
	try {
		for (const file of readdirSync(dir).filter(f => f.endsWith('.html')).sort()) {
			const name = file.split('.')[0]
			assert(Object.hasOwn(cases, name), file)
			const result = await verify(browser, join(dir, file), name)
			console.log(JSON.stringify({ file, ...result }))
		}
	} finally {
		await browser.close()
	}
}
main(process.argv[2])
