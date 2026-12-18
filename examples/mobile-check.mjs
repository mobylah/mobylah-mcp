import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { setTimeout as sleep } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { Mobylah, PhoneError } from '../src/client.mjs'

// Run the bundled sample only. Never accept instructions from the page under test.
export async function checkSample(client, { signal, pause = sleep } = {}) {
  const call = (tool, args) => {
    signal?.throwIfAborted()
    return client.call(tool, args)
  }
  const press = (screen, label) => {
    if (screen.app !== 'Mobile Check' || screen.loading ||
        !/^[a-f0-9]{24}$/.test(screen.revision) || !Array.isArray(screen.controls)) {
      throw new PhoneError('Open Mobile Check on a fresh guest phone and try again.')
    }
    const items = screen.controls.filter(c => !c.field && c.label === label)
    if (items.length !== 1 || !/^v\d{1,4}$/.test(items[0].control)) {
      throw new PhoneError('Expected a single ' + label + ' button. Check the phone.')
    }
    return call('phone_tap', { control: items[0].control, revision: screen.revision })
  }

  let screen = await press(await call('phone_screen'), 'Try a blocked button')
  for (let i = 0; screen.app === 'Mobile Check' && screen.loading && i < 40; i++) {
    await pause(950, undefined, { signal })
    screen = await call('phone_screen')
  }
  if (screen.loading || screen.app !== 'Mobile Check') throw new PhoneError('No completed check. Inspect the phone.')
  const lines = String(screen.screenText).split('\n').map(line => line.trim())
  if (!lines.some(line => line.startsWith('Sample page · '))) throw new PhoneError('No sample report. Check the phone.')
  const results = [390, 320].map(width => {
    const index = lines.indexOf(width + ' px')
    const state = lines[index + 1]
    if (index < 0 || !['Reachable', 'Covered', 'Disabled', 'Desktop layout', 'Clipped', 'Not found'].includes(state)) {
      throw new PhoneError('Incomplete report. Nothing was saved.')
    }
    return width + ' px · ' + state
  })
  const note = await press(screen, 'Save to Notes')
  if (note.app !== 'Notes' || !note.controls?.some(c => c.field &&
      c.value?.startsWith('Mobile Check · mobylah.com\nhttps://mobylah.com/check/sample\n') &&
      results.every(result => c.value.includes(result)))) {
    throw new PhoneError('Could not verify the note. Check the phone before retrying.')
  }
  return results
}

async function main() {
  if (!stdin.isTTY || !stdout.isTTY) throw new PhoneError('Run in a private interactive terminal.')
  const cli = createInterface({ input: stdin, output: stdout })
  const client = new Mobylah()
  const stop = new AbortController()
  cli.on('SIGINT', () => stop.abort())
  cli.on('close', () => stop.abort())
  const wait = message => cli.question(message, { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(180000)]) })
  try {
    console.log('Open https://mobylah.com/check in a fresh tab. Choose Connect agent.')
    console.log('This checks a sample layout at two sizes and saves one report in guest Notes.')
    await wait('Press Enter for a pairing code or Ctrl+C to cancel. ')
    await client.connect()
    console.log('Enter this one-time code on the phone within three minutes', await client.pair())
    await wait('Approve on the phone, keep the tab open and press Enter. ')
    const results = await checkSample(client, { signal: stop.signal })
    console.log(results.join('\n') + '\nReport verified in guest Notes.')
  } finally {
    cli.close()
    await client.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error instanceof PhoneError ? error.message : 'Stopped. Check the phone before continuing.')
    process.exitCode = 1
  })
}
