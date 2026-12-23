#!/usr/bin/env node
// el look: opens a page in an installed Chromium browser and shows what people get.
// Usage: node look.mjs [--system] <file.html | url> [out-dir]
// Pass --system (or EL_SYSTEM=1) inside an existing design system or tool to hide layout prompts such as equal cards and pills.
// Needs Node 22 and Chrome, Chromium, Brave or Edge (or EL_BROWSER). Uses an empty temporary profile, never yours.
// EL_COOKIE="name=value; other=value" opens a page behind a sign-in with a development session.
// Writes PNGs at 390 and 1280 px, plus the dark theme when the page has one, and lists what it measured.
// Exit 0 after rendering, with or without findings. Exit 2 when it cannot render.
import { spawn } from 'node:child_process'
import { accessSync, constants, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const BROWSERS = [
	'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'brave-browser', 'microsoft-edge',
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
	'/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
]
const VIEWS = [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1280, height: 800 }]
const TALLEST = 2000
const PATIENCE = 60_000

const QUESTIONS = `Cold read. Open the images and answer before you reread the brief or the code. For a public page or a main screen, let a fresh agent answer from the images alone.
1. What is this, who is it for, and what should that person do first?
2. What do you see first, second and third?
3. What drives the decision? What feels specific to this product?
4. Which other product could use this page unchanged?
5. What could go with nothing lost? What is cut, faint or far from what it describes?
A wrong answer is a defect of the page. Fix the largest and look again.`

function stop(message) {
	console.error(`look: ${message}`)
	process.exit(2)
}

function findBrowser() {
	const runs = (path) => {
		try {
			accessSync(path, constants.X_OK)
			return true
		} catch {
			return false
		}
	}
	const places = (name) => (name.includes('/') ? [name] : (process.env.PATH ?? '').split(delimiter).map((folder) => join(folder, name)))
	return [process.env.EL_BROWSER, ...BROWSERS].filter(Boolean).flatMap(places).find(runs)
}

/**
 * Starts the browser and resolves a function that sends one DevTools command.
 * Commands travel over a pipe. The browser closes when the pipe does, so it cannot outlive this script, even one that was killed.
 */
function connect(browser, profile) {
	const flags = ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--hide-scrollbars', '--allow-file-access-from-files']
	if (process.env.CI) flags.push('--no-sandbox') // hosted runners forbid the browser's own sandbox
	const child = spawn(browser, [...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], detached: true })
	const [commands, answers] = child.stdio.slice(3)
	const waiting = new Map()
	const listeners = new Set()
	const fail = (error) => {
		for (const { failed } of waiting.values()) failed(error)
		waiting.clear()
	}
	const closed = () => fail(new Error('the browser closed too early'))
	const ended = new Promise((done) => {
		child.on('error', (error) => done(fail(error)))
		child.on('exit', () => done(closed()))
	})
	commands.on('error', closed)
	let text = ''
	answers.setEncoding('utf8').on('data', (chunk) => {
		const parts = (text + chunk).split('\0')
		text = parts.pop()
		for (const message of parts.map((part) => JSON.parse(part))) {
			if (message.id === undefined) {
				listeners.forEach((listener) => listener(message))
				continue
			}
			const { done, failed } = waiting.get(message.id)
			waiting.delete(message.id)
			message.error ? failed(new Error(message.error.message)) : done(message.result)
		}
	})
	let last = 0
	const send = (method, params = {}, sessionId) =>
		new Promise((done, failed) => {
			waiting.set(++last, { done, failed })
			commands.write(`${JSON.stringify({ id: last, method, params, sessionId })}\0`)
		})
	const close = () => {
		// The launcher can be a shell script, so a browser that ignores the pipe is ended with its whole group.
		const kill = setTimeout(() => {
			try {
				process.kill(-child.pid, 'SIGKILL')
			} catch (error) {
				if (error.code !== 'ESRCH') throw error
			}
		}, 5000)
		kill.unref()
		ended.finally(() => clearTimeout(kill))
		commands.end()
		return ended
	}
	return { send, listeners, close }
}

// Runs in the page. SVG elements lack innerText.
function measure() {
	const CONTROL = 'button, a, input, select, textarea, label, [role=button]'
	const styleOf = (element) => getComputedStyle(element)
	const px = (value) => Number.parseFloat(value) || 0
	const box = (element) => element.getBoundingClientRect()
	const seen = (element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && element.getClientRects().length > 0
	const textOf = (el) => (el.innerText ?? el.textContent).trim()
	const describe = (element) => {
		const text = (textOf(element) || element.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ')
		const name = element.tagName.toLowerCase() + (element.classList[0] ? `.${element.classList[0]}` : '')
		return text ? `${name} "${text.length > 34 ? `${text.slice(0, 32)}…` : text}"` : name
	}
	const counted = (kind, elements, detail = () => '') => `${kind}${elements.length > 1 ? ` (${elements.length})` : ''}: ${describe(elements[0])}${detail(elements[0])}`

	// Colors: paint one pixel, so every CSS notation becomes the sRGB a person sees.
	const pixel = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
	const rgba = (color) => {
		pixel.clearRect(0, 0, 1, 1)
		pixel.fillStyle = color
		pixel.fillRect(0, 0, 1, 1)
		const [red, green, blue, alpha] = pixel.getImageData(0, 0, 1, 1).data
		return [red, green, blue, alpha / 255]
	}
	const over = (top, under) => {
		const alpha = top[3] + under[3] * (1 - top[3])
		return [...[0, 1, 2].map((index) => (alpha ? (top[index] * top[3] + under[index] * under[3] * (1 - top[3])) / alpha : 0)), alpha]
	}
	const linear = (color) => color.slice(0, 3).map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
	const luminance = (color) => {
		const [red, green, blue] = linear(color)
		return 0.2126 * red + 0.7152 * green + 0.0722 * blue
	}
	const oklch = (color) => {
		const [red, green, blue] = linear(color)
		const long = Math.cbrt(0.4122 * red + 0.5363 * green + 0.0515 * blue)
		const medium = Math.cbrt(0.2119 * red + 0.6807 * green + 0.1074 * blue)
		const short = Math.cbrt(0.0883 * red + 0.2817 * green + 0.63 * blue)
		const a = 1.978 * long - 2.4286 * medium + 0.4506 * short
		const b = 0.0259 * long + 0.7828 * medium - 0.8087 * short
		return { lightness: 0.2105 * long + 0.7936 * medium - 0.0041 * short, chroma: Math.hypot(a, b), hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }
	}
	const ratio = (one, two) => {
		const [high, low] = [luminance(one), luminance(two)].sort((a, b) => b - a)
		return (high + 0.05) / (low + 0.05)
	}
	// What the browser paints behind the page follows color-scheme on the root, not the preference of the person.
	const sheet = document.documentElement.appendChild(document.createElement('i'))
	sheet.style.backgroundColor = 'Canvas'
	const base = rgba(styleOf(sheet).backgroundColor)
	sheet.remove()
	const clear = [0, 0, 0, 0]
	const fade = ([r, g, b, alpha], opacity) => [r, g, b, alpha * opacity]
	/** Composite each sample through the same ancestor layers. An exposed image needs human review. */
	const composite = (element, samples) => {
		for (let node = element; node; node = node.parentElement) {
			const { backgroundImage, backgroundColor, opacity } = styleOf(node)
			if (backgroundImage !== 'none' && samples.some((color) => color[3] < 1)) return null
			const background = rgba(backgroundColor)
			samples = samples.map((color) => fade(over(color, background), opacity))
		}
		return samples.map((color) => over(color, base))
	}
	const painted = (element) => composite(element, [rgba(styleOf(element).color), clear])

	const all = [...document.body.querySelectorAll('*')].filter(seen)
	const written = all.filter((element) => !element.closest('script, style, noscript, [aria-hidden=true], :disabled') && [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.data.trim()))
	const verify = []

	function problems() {
		const found = []
		const report = (kind, elements, detail) => elements.length && found.push(counted(kind, elements, detail))
		const edge = document.documentElement.clientWidth
		const extra = document.documentElement.scrollWidth - edge
		if (extra > 1) report(`${extra} px of sideways scroll`, [all.filter((element) => box(element).right > edge + 1).at(-1) ?? document.body])
		report('text under 11 px', written.filter((element) => px(styleOf(element).fontSize) < 11), (element) => `, ${styleOf(element).fontSize}`)
		const contrast = (element) => {
			if (styleOf(element).backgroundClip === 'text') return null
			const pair = painted(element)
			return pair ? ratio(pair[0], pair[1]) : null
		}
		const enough = ({ fontSize, fontWeight }) => (px(fontSize) >= 24 || (px(fontSize) >= 18.66 && Number(fontWeight) >= 700) ? 3 : 4.5)
		const checkContrast = (kind, elements, measureRatio, minimum, manual = kind) => {
			const uncertain = []
			const failing = new Map()
			for (const element of elements) {
				const value = measureRatio(element)
				if (value === null) uncertain.push(element)
				else if (value < minimum(element)) failing.set(element, value)
			}
			if (uncertain.length) verify.push(counted(manual, uncertain))
			report(`${kind} with too little contrast`, [...failing.keys()], (element) => `, ${failing.get(element).toFixed(1)}:1`)
		}
		checkContrast('text', written, contrast, (element) => enough(styleOf(element)), 'text over gradient or image')

		const fields = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea')].filter((element) => seen(element) && !element.disabled && box(element).width >= 24 && box(element).height >= 16)
		const lined = (style, side) => px(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== 'none' && rgba(style[`border${side}Color`])[3] > 0
		const outlined = (style) => px(style.outlineWidth) > 0 && style.outlineStyle !== 'none' && rgba(style.outlineColor)[3] > 0
		const draws = (style) => outlined(style) || style.backgroundImage !== 'none' || style.boxShadow !== 'none' || rgba(style.backgroundColor)[3] > 0 || ['Top', 'Right', 'Bottom', 'Left'].some((side) => lined(style, side))
		/** Many kits draw the field on a wrapper as tall as the control. */
		const shell = (field) => {
			let node = field
			while (!draws(styleOf(node)) && node.parentElement && box(node.parentElement).height <= box(field).height + 24) node = node.parentElement
			return draws(styleOf(node)) ? node : field
		}
		const boundaryContrast = (field) => {
			const owner = shell(field)
			const style = styleOf(owner)
			if (style.backgroundImage !== 'none' || style.boxShadow !== 'none') return null
			const fill = rgba(style.backgroundColor)
			const marks = [fill]
			const underBorder = style.backgroundClip === 'border-box' ? fill : clear
			for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
				if (lined(style, side)) marks.push(over(rgba(style[`border${side}Color`]), underBorder))
			}
			if (outlined(style)) marks.push(rgba(style.outlineColor))
			// The exterior shares ancestor opacity but is outside the field itself.
			const samples = composite(owner.parentElement, [clear, ...marks.map((mark) => fade(mark, style.opacity))])
			if (!samples) return null
			const [outside, ...inside] = samples
			return Math.max(...inside.map((color) => ratio(color, outside)))
		}
		checkContrast('control boundary', fields, boundaryContrast, () => 3)

		/** Text a container hides in part. Text people can scroll to, or that is hidden on purpose, does not count. */
		const cut = (element) => [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE && node.data.trim()).some((node) => {
			const range = document.createRange()
			range.selectNodeContents(node)
			for (let frame = element; frame && frame !== document.body; frame = frame.parentElement) {
				const { overflow, webkitLineClamp } = styleOf(frame)
				if (/auto|scroll/.test(overflow) || webkitLineClamp !== 'none') return false
				if (overflow === 'visible') continue
				const inside = box(frame)
				if (inside.width < 4 || inside.height < 4) return false
				const partly = [...range.getClientRects()].some((line) => {
					const width = Math.min(line.right, inside.right) - Math.max(line.left, inside.left)
					const height = Math.min(line.bottom, inside.bottom) - Math.max(line.top, inside.top)
					return width > 0 && height > 0 && (width < line.width - 2 || height < line.height * 0.65)
				})
				if (partly) return true
			}
			return false
		})
		report('text cut short', written.filter(cut))
		const controls = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button]')].filter(seen)
		const named = (control) => {
			const field = /^(INPUT|SELECT|TEXTAREA)$/.test(control.tagName)
			return (!field && textOf(control)) || control.getAttribute('aria-label') || control.getAttribute('aria-labelledby') || control.title || control.labels?.length || control.querySelector('img[alt]:not([alt=""]), svg title') || (/submit|reset|button/.test(control.type) && control.value)
		}
		report('control without a name', controls.filter((control) => !named(control)))
		const scrolls = (element) => /auto|scroll/.test(styleOf(element).overflow) && (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 1)
		report('scroll area the keyboard cannot reach', all.filter((element) => scrolls(element) && element.tabIndex < 0 && !element.querySelector('a[href], button, input, select, textarea, [tabindex="0"]')))
		const words = (text) => (text ?? '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
		report('aria-label without the visible text', controls.filter((control) => control.hasAttribute('aria-label') && !words(control.getAttribute('aria-label')).includes(words(textOf(control)))), (control) => `, heard as "${control.getAttribute('aria-label').slice(0, 40)}"`)
		const small = (control) => (box(control).width < 24 || box(control).height < 24) && styleOf(control).display !== 'inline' && !/checkbox|radio/.test(control.type)
		report('target under 24 px', controls.filter(small), (control) => `, ${Math.round(box(control).width)} x ${Math.round(box(control).height)}`)
		return found
	}

	/** Each sign is fine when the subject explains it, and a habit when nothing does. */
	function signs() {
		const found = []
		const habits = [] // of color: an existing system can carry them too
		const report = (kind, elements, least = 1) => elements.length >= least && found.push(counted(kind, elements))
		const boxed = (element) => {
			const style = styleOf(element)
			return style.boxShadow !== 'none' || (px(style.borderTopWidth) > 0 && px(style.borderLeftWidth) > 0) || (rgba(style.backgroundColor)[3] > 0 && px(style.borderTopLeftRadius) > 0)
		}

		const canvas = oklch(painted(document.body)?.[1] ?? [255, 255, 255])
		const area = (element) => box(element).width * box(element).height
		const colors = all.flatMap((element) => {
			const fill = rgba(styleOf(element).backgroundColor)
			return [fill[3] > 0.5 && { ...oklch(fill), weight: area(element) }, written.includes(element) && { ...oklch(rgba(styleOf(element).color)), weight: area(element) * 0.15 }]
		}).filter((color) => color && color.chroma > 0.08)
		const total = colors.reduce((sum, { weight }) => sum + weight, 0)
		const share = (matches) => colors.filter(matches).reduce((sum, { weight }) => sum + weight, 0) / (total || 1)
		const near = (one, two) => Math.abs(((one - two + 540) % 360) - 180) < 20
		if (canvas.lightness > 0.92 && canvas.chroma > 0.004 && canvas.chroma < 0.06 && canvas.hue > 50 && canvas.hue < 115 && share(({ hue }) => hue > 20 && hue < 80) > 0.6) habits.push('cream canvas with a terracotta or brown accent')
		if (canvas.lightness < 0.25 && colors.some(({ hue }) => share((other) => near(other.hue, hue)) > 0.9)) habits.push('near-black canvas with one bright accent')
		if (all.some((element) => /gradient/.test(styleOf(element).backgroundImage) && (styleOf(element).backgroundImage.match(/(rgba?|oklch|color)\([^)]*\)/g) ?? []).some((color) => oklch(rgba(color)).chroma > 0.1 && near(oklch(rgba(color)).hue, 295)))) habits.push('violet gradient')

		report('gradient text', all.filter((element) => styleOf(element).backgroundClip === 'text'))
		report('emoji as icons', written.filter((element) => /^\p{RGI_Emoji}+$/v.test(textOf(element))))
		report('small capitals above or beside a title', written.filter((element) => styleOf(element).textTransform === 'uppercase' && px(styleOf(element).fontSize) < 15 && !element.closest(`${CONTROL}, th`)))
		report('pill labels', written.filter((element) => {
			const { width, height } = box(element)
			return !element.closest(CONTROL) && height > 14 && height < 36 && width > height * 1.4 && px(styleOf(element).borderTopLeftRadius) >= height / 2 - 1 && boxed(element)
		}), 3)
		report('colored stripe on one side of a box', all.filter((element) => {
			const { borderLeftWidth, borderRightWidth, borderTopWidth, borderBottomWidth, borderLeftColor, borderTopColor } = styleOf(element)
			const side = px(borderLeftWidth) >= 3 && px(borderRightWidth) < 2 && oklch(rgba(borderLeftColor)).chroma > 0.05
			const top = px(borderTopWidth) >= 3 && px(borderBottomWidth) < 2 && box(element).width < innerWidth / 2 && oklch(rgba(borderTopColor)).chroma > 0.05
			return side || top
		}))
		const rows = [...new Set(all.map((element) => element.parentElement))].map((parent) => {
			const cards = [...parent.children].filter((element) => seen(element) && !element.matches(CONTROL) && styleOf(element).position !== 'absolute' && boxed(element) && box(element).height > 60)
			const row = cards.filter((card) => Math.abs(box(card).top - box(cards[0]).top) < 2 && Math.abs(box(card).width - box(cards[0]).width) < 2)
			// Blocks on a time scale can share a width, but not the distance between them.
			const steps = row.slice(1).map((card, index) => box(card).left - box(row[index]).left)
			return steps.every((step) => Math.abs(step - steps[0]) < 2) ? row : []
		})
		report('equal cards in a row', rows.find((cards) => cards.length >= 3) ?? [])
		const nested = (element) => {
			let depth = 0
			for (let node = element; node && node !== document.body; node = node.parentElement) if (!node.matches(`${CONTROL}, dialog`) && boxed(node) && box(node).height > 40) depth++
			return depth
		}
		report('boxes inside boxes inside boxes', all.filter((element) => !element.closest(CONTROL) && box(element).height > 40 && boxed(element) && nested(element) >= 3))
		return { habits, layout: found }
	}

	function largest() {
		const size = (element) => px(styleOf(element).fontSize)
		const letters = new Map()
		for (const element of written) letters.set(size(element), (letters.get(size(element)) ?? 0) + textOf(element).length)
		const usual = [...letters].sort((one, two) => two[1] - one[1])[0]?.[0]
		const first = written.toSorted((one, two) => size(two) - size(one))[0]
		return first ? `${describe(first)}, ${Math.round(size(first))} px, ${(size(first) / usual).toFixed(1)} times the usual text` : 'none'
	}

	return { problems: problems(), verify, signs: signs(), largest: largest() }
}

const rawArgs = process.argv.slice(2)
const systemMode = rawArgs.includes('--system') || process.env.EL_SYSTEM === '1'
const [page, folder] = rawArgs.filter((arg) => arg !== '--system')
if (!page) stop('usage: node look.mjs [--system] <file.html | url> [out-dir]')
const address = /^(https?|file):/.test(page) ? page : existsSync(page) ? pathToFileURL(resolve(page)).href : stop(`no file ${page}`)
const browser = findBrowser() ?? stop('no Chromium browser found; set EL_BROWSER, or open the page yourself')
const out = resolve(folder ?? mkdtempSync(join(tmpdir(), 'el-look-')))
mkdirSync(out, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'el-profile-'))
const { send, listeners, close } = connect(browser, profile)
let finished = false
const finish = async (code, problem) => {
	if (finished) return
	finished = true
	if (problem) console.error(`look: ${problem}`)
	await close()
	rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
	process.exit(code)
}
setTimeout(() => finish(2, 'the page did not finish in time'), PATIENCE)
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => finish(2, 'stopped'))

try {
	const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
	const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
	const tell = (method, params) => send(method, params, sessionId)
	const failures = new Set()
	let loaded = () => {}
	listeners.add(({ method, params }) => {
		if (method === 'Page.loadEventFired') loaded()
		if (method === 'Runtime.exceptionThrown') failures.add(`script error: ${(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text).split('\n')[0]}`)
		if (method === 'Network.responseReceived' && params.response.status >= 400) failures.add(`${params.response.status} from ${params.response.url.slice(0, 120)}`)
		if (method === 'Network.loadingFailed' && !params.canceled) failures.add(`a request failed: ${params.errorText}`)
	})
	for (const domain of ['Page', 'Runtime', 'Network']) await tell(`${domain}.enable`)
	for (const cookie of (process.env.EL_COOKIE ?? '').split(';').filter(Boolean)) {
		const [name, ...value] = cookie.trim().split('=')
		await tell('Network.setCookie', { url: address, name, value: value.join('=') })
	}
	const evaluate = async (expression) => {
		const { result, exceptionDetails } = await tell('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
		if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
		return result.value
	}
	const open = async (view, theme) => {
		await tell('Emulation.setDeviceMetricsOverride', { ...view, deviceScaleFactor: 1, mobile: view.width < 600 })
		await tell('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme }] })
		const ready = new Promise((done) => (loaded = done))
		const { errorText } = await tell('Page.navigate', { url: address })
		if (errorText) throw new Error(`cannot open ${address}: ${errorText}`)
		await ready
		await evaluate(`document.fonts.ready.then(() => new Promise((done) => setTimeout(done, 600))).then(() => {
			const finite = document.getAnimations().filter((a) => {
				const timing = a.effect?.getComputedTiming?.()
				return timing && Number.isFinite(timing.duration) && timing.iterations !== Infinity
			}).map((a) => a.finished)
			return finite.length ? Promise.race([Promise.allSettled(finite), new Promise((done) => setTimeout(done, 400))]) : undefined
		})`)
	}
	const save = async (name, width) => {
		const height = Math.min(TALLEST, await evaluate('Math.max(innerHeight, document.documentElement.scrollHeight)'))
		const { data } = await tell('Page.captureScreenshot', { captureBeyondViewport: true, clip: { x: 0, y: 0, width, height, scale: 1 } })
		writeFileSync(join(out, name), data, 'base64')
		console.log(join(out, name))
	}
	const paint = () => evaluate('[document.body, document.documentElement].map((element) => getComputedStyle(element).backgroundColor + getComputedStyle(element).color).join()')

	const problems = new Map()
	const verify = new Map()
	const inspect = async (label) => {
		const result = await evaluate(`(${measure})()`)
		for (const problem of result.problems) problems.set(problem, [...(problems.get(problem) ?? []), label])
		for (const item of result.verify) verify.set(item, [...(verify.get(item) ?? []), label])
		return result
	}
	let result
	for (const view of VIEWS) {
		await open(view, 'light')
		result = await inspect(view.width)
		if (view.width !== 768) await save(`page-${view.width}.png`, view.width)
	}
	const day = await paint()
	await open(VIEWS.at(-1), 'dark')
	if ((await paint()) !== day) {
		await inspect('dark')
		await save('page-1280-dark.png', 1280)
	}

	const list = (title, lines) => lines.length && console.log(`\n${title}\n${lines.map((line) => `- ${line}`).join('\n')}`)
	list('Fix:', [...failures, ...[...problems].map(([problem, views]) => `${problem} [${views.join(', ')}]`)])
	list('Verify contrast manually:', [...verify].map(([item, views]) => `${item} [${views.join(', ')}]`))
	list('Review patterns against the task and existing system:', [...result.signs.habits, ...(systemMode ? [] : result.signs.layout)])
	console.log(`\nLargest text: ${result.largest}\n\n${QUESTIONS}`)
	finish(0)
} catch (error) {
	finish(2, error.message)
}
