import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { Mobylah, PhoneError } from '../src/client.mjs'
import { compare } from './releases.mjs'
import { verifyMobile } from './browser.mjs'
import { saveReview } from './watch.mjs'

const input = process.argv.slice(2)
const browser = input.includes('--browser') ? verifyMobile : undefined
const preview = input.includes('--preview')
const repos = input.filter(x => !['--preview','--browser'].includes(x))

async function run() {
  const brief = await compare(repos, { browser })
  console.log(browser ? 'GitHub + mobile WebKit' : 'GitHub release metadata')
  console.log(brief.body + '\n\nTomorrow · ' + brief.task)
  if (preview) return
  if (!stdin.isTTY || !stdout.isTTY) throw new PhoneError('Run in a private terminal or add --preview.')
  const terminal = createInterface({ input: stdin, output: stdout })
  const stop = new AbortController()
  for (const event of ['SIGINT','close']) terminal.on(event, () => stop.abort())
  const ask = (prompt, ms) => terminal.question(prompt, {
    signal: AbortSignal.any([stop.signal, AbortSignal.timeout(ms)])
  })
  const client = new Mobylah()
  try {
    console.log('\nOpen https://mobylah.com/phone in a fresh guest tab and select Connect agent.')
    console.log('This will save the note above and add an in-app reminder for tomorrow.')
    if (await ask('Type yes to pair, or press Enter to stop. ', 300000) !== 'yes') return
    await client.connect()
    console.log('One-time code:', await client.pair())
    await ask('Approve on the phone. Keep the launcher open and press Enter here. ', 180000)
    const result = await saveReview({ call(name, args) {
      stop.signal.throwIfAborted()
      return client.call(name, args)
    } }, brief, (app, name) => console.log(name + ' → ' + app))
    console.log(result.created ? 'Note verified.' : 'Matching note already saved.',
      result.scheduled ? 'Reminder verified.' : 'Matching reminder already exists.')
  } finally {
    terminal.close()
    await client.close().catch(() => {
      console.error('Disconnect on the phone to confirm cleanup.')
      process.exitCode = 1
    })
  }
}

run().catch(error => {
  console.error(error instanceof PhoneError ? error.message : 'Stopped. Check network access, WebKit setup and phone state.')
  process.exitCode = 1
})
