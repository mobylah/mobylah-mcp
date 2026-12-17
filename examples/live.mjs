import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { Mobylah, PhoneError } from '../src/client.mjs'
import { solveLights, printMove } from './lights.mjs'
import { checkBack, task } from './check-back.mjs'
import { draft, previewPass } from './passes.mjs'

async function run(mode) {
  if (!['lights', 'passes', 'check-back'].includes(mode)) throw new PhoneError('Choose lights, passes or check-back.')
  if (!stdin.isTTY || !stdout.isTTY) throw new PhoneError('Run in a private interactive terminal.')
  const cli = createInterface({ input: stdin, output: stdout })
  const client = new Mobylah()
  const stop = new AbortController()
  cli.on('SIGINT', () => stop.abort())
  cli.on('close', () => stop.abort())
  const wait = async (message, ms) => {
    const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(ms)])
    await cli.question(message, { signal })
  }
  try {
    const passes = mode === 'passes'
    const browser = mode === 'check-back'
    console.log(passes || browser
      ? 'Open https://mobylah.com/my-phone#connect and enable only Store under Change apps.'
      : 'Open https://mobylah.com/lights/b33b in a fresh tab and choose Connect agent.')
    if (browser) {
      console.log(task.goal, task.url)
      console.log('Find “' + task.evidence + '” now and again in 3 minutes. This reserves two visits on My phone.')
    } else console.log(passes
      ? 'This requests permission to save one private Deep Blue draft. Remove it in Passes after the test.'
      : 'This will tap the current board until all lights are off.')
    await wait('Press Enter to request a pairing code, or Ctrl+C to cancel. ', 300_000)
    await client.connect()
    // Pairing is the only time we print a short-lived credential.
    console.log('Enter this code on your phone within three minutes:', await client.pair())
    await wait('Approve on the phone, then press Enter here. ', 180_000)
    const guarded = { call: (...args) => {
      stop.signal.throwIfAborted()
      return client.call(...args)
    } }
    if (browser) {
      await checkBack(guarded, () => wait('Review the two visits on your phone. Decide there, then press Enter. ', 120_000))
      console.log('Approved. Check the report or stop the task at https://mobylah.com/my-phone#browser')
    } else if (passes) {
      await previewPass(guarded, () => wait('Review Deep Blue on your phone. Decide there, then press Enter. ', 120_000))
      console.log('Verified private draft:', draft.title, '·', draft.seats, 'seats ·', draft.minimum, 'tokens minimum.')
    } else {
      const { taps } = await solveLights(guarded, printMove)
      console.log('All lights off in ' + taps.length + (taps.length === 1 ? ' tap.' : ' taps.'))
    }
  } finally {
    cli.close()
    await client.close().catch(() => {
      console.error('Could not confirm cleanup. Check the phone and disconnect manually.')
      process.exitCode = 1
    })
  }
}

run(process.argv[2]).catch(error => {
  console.error(error instanceof PhoneError ? error.message : 'Stopped. Check the phone before restarting.')
  process.exitCode = 1
})
