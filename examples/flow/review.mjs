import { createInterface } from 'node:readline/promises'
import { Mobylah, modern } from '../../src/client.mjs'
import { quantity } from '../pulse/app.mjs'
import { accumulate } from './app.mjs'
import events from './events.json' with { type: 'json' }

// A deterministic reference client. No external model, API keys or transaction signing.
export function example() {
  const memory = []
  const last = events.map(({ time, ...event }) => accumulate(memory, event, Date.parse(time), 10)).at(-1)
  return { status: 'claimed', canSuggest: true, event: {
    context: { ...last, minimum: String(750000n * 10n ** 18n), flow: true },
    trades: last.transactions
  } }
}

export function explain(request, propose = false) {
  const { event, canSuggest } = request
  const { context: f, trades } = event
  if (!['buy', 'sell'].includes(f.kind) || !trades.length ||
    ![f.minimum, f.previous, f.amount, ...trades.map(t => t.amount)].every(v => typeof v === 'string' && /^\d{1,78}$/.test(v))) {
    throw Error('Missing trade evidence.')
  }
  const count = f.count
  const total = BigInt(f.amount)
  const previous = BigInt(f.previous)
  const limit = BigInt(f.minimum)
  if (!Number.isSafeInteger(count) || count < trades.length || trades.length > 12 ||
      total !== previous + BigInt(trades.at(-1).amount) ||
      (count === trades.length && trades.reduce((sum, t) => sum + BigInt(t.amount), 0n) !== total)) {
    throw Error('Inconsistent trade totals.')
  }
  const crosses = previous < limit && limit <= total
  const side = f.kind === 'buy' ? 'bought' : 'sold'
  const parts = [
    'One wallet ' + side + ' ' + quantity(f.amount, 2) + ' MOBYLAH in ' + count + (count === 1 ? ' trade.' : ' trades.'),
    'The last trade took the total from ' + quantity(f.previous, 2) + ' to ' + quantity(f.amount, 2) + '.'
  ]
  if (count > trades.length) parts.push('Only the latest ' + trades.length + ' trades are attached.')
  if (f.flow && crosses) parts.push('That crossed the ' + quantity(f.minimum, 2) + ' target.')
  else parts.push('Check the custom app rule for its trigger.')
  // Optional replay of the next round target. Never applied by the client.
  const increment = 100000n * 10n ** 18n
  const next = (total / increment + 1n) * increment
  const minimum = propose && f.flow && crosses && canSuggest && next < 2n ** 256n ? String(next) : ''
  if (minimum) parts.push('A target of ' + quantity(minimum, 2) + ' would skip this signal.')
  return { answer: parts.join(' '), minimum }
}

export async function review(phone, propose = false) {
  const task = await phone.call('app_review_next', {})
  if (task.status === 'empty') return { status: 'empty' }
  if (task.status !== 'claimed') throw Error('No claim returned.')
  const { appId, requestId } = task
  const result = await phone.call('app_review_reply', { appId, requestId, ...explain(task, propose) })
  return { status: result.status }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  if (!args.length) console.log(explain(example(), true).answer)
  else {
    if (!['--live', '--live --suggest'].includes(args.join(' ')) || !process.stdin.isTTY || !process.stdout.isTTY)
      throw Error('Use --live in a private terminal to reply to one queued request.')
    const phone = new Mobylah({ protocolVersion: modern })
    const prompt = createInterface({ input: process.stdin, output: process.stdout })
    try {
      await phone.connect()
      console.log('Open https://mobylah.com/my-phone#connect on the approving device.')
      console.log('Enable Store and Build private apps, then enter', await phone.pair())
      await prompt.question('Keep the tab open. Press Enter after pairing to answer one queued request. ')
      console.log((await review(phone, args.includes('--suggest'))).status)
    } finally {
      prompt.close()
      await phone.close()
    }
  }
}
