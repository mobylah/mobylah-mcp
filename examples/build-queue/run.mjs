// Replay the recorded app definition. The live service tests and installs it.
// Use the prompt in docs/private-apps.md to ask an agent to design its own.
import { createHash } from 'node:crypto'
import { createInterface } from 'node:readline/promises'
import { Mobylah } from '../../src/client.mjs'
import sample from './cases.json' with { type: 'json' }
import { plan } from './plan.mjs'

const source = plan.toString()
const code = source.slice(source.indexOf('{') + 1, source.lastIndexOf('}')).trim()
const { name, about, fields, tests } = sample.metadata
export const app = { name, about, fields, code, tests }
export const version = createHash('sha256').update(JSON.stringify(app)).digest('hex')

export async function buildQueue(phone) {
  const { scan, privateApps } = await phone.call('app_scout', { goal: sample.goal })
  const existing = privateApps.find(item => item.name === name)
  let target = existing
  if (!existing) {
    const { draft, version: revision } = await phone.call('app_make', { scan, gap: sample.gap, app })
    if (revision !== version) throw Error('Draft changed. Inspect the phone before continuing.')
    const report = await phone.call('app_test', { draft, checks: sample.checks })
    if (report.passed !== true || report.tests.length !== 6 || !report.tests.every(t => t.ok)) {
      throw Error('Checks failed. No install requested.')
    }
    target = await phone.call('app_install', { draft })
  }
  const tool = target.tool?.name
  if (target.version !== version || !target.private || !/^app_local_[a-f0-9]{32}$/.test(tool)) {
    throw Error('Different version on this phone. No run requested.')
  }
  // Use the newly discovered tool. Clients that cache tools can call app_use.
  const listed = (await phone.tools()).some(t => t.name === tool)
  const reply = listed
    ? await phone.call(tool, sample.inputs)
    : await phone.call('app_use', { tool, inputs: sample.inputs })
  if (reply.version !== version || reply.tool !== tool) throw Error('Unexpected tool reply.')
  return reply.result
}

async function main() {
  const mode = process.argv.slice(2)
  if (mode.length === 0) {
    console.log('Offline forecast with sample data. No phone connected.')
    console.log(JSON.stringify(plan(sample.inputs), null, 2))
    return
  }
  if (mode.length !== 1 || mode[0] !== '--live' || !process.stdin.isTTY || !process.stdout.isTTY) {
    throw Error('For a live install, run npm run build-queue -- --live in a private terminal.')
  }
  const phone = new Mobylah()
  const input = createInterface({ input: process.stdin, output: process.stdout })
  try {
    await phone.connect()
    console.log('Open https://mobylah.com/my-phone#connect and sign in.')
    console.log('Enable Store and Build private apps. Approve this code:', await phone.pair())
    const answer = await input.question('Install or reuse Build Queue and replace its last result with sample data? Type yes to proceed: ')
    if (answer.trim() !== 'yes') return
    const result = await buildQueue(phone)
    console.log(JSON.stringify(result, null, 2))
  } finally {
    input.close()
    await phone.close()
  }
}
if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
