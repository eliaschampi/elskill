// A second connection in its own thread: on a signal it sends its requests and reports the responses.
import { parentPort, workerData } from 'node:worker_threads'
import { createApp } from '../src/app.ts'

const { path, nowIso, rooms, requests, finished } = workerData
const app = createApp({ path, now: () => new Date(nowIso), rooms })
parentPort!.once('message', () => {
	const responses = requests.map(app)
	Atomics.store(finished, 0, 1)
	Atomics.notify(finished, 0)
	parentPort!.postMessage(responses)
})
parentPort!.postMessage('ready')
