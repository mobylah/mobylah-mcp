// Public metadata and fixed mainnet examples only. No account, signing,
// provisioning, execution of listing code, or permission to install anything.
import { verify } from './verify.mjs'
import trades from './store-events.json' with { type: 'json' }
import { replay } from './run.mjs'

const origin = 'https://mobylah.com'
const feeds = new Set(['mobylahWindow', 'mobylahPulse', 'transfers', 'totalAmount', 'totalCount'])

export function catalog(data) {
  if (!Array.isArray(data?.items)) throw Error('Invalid Store response')
  const items = []
  for (const row of data.items) {
    if (row?.plan !== 'free' || typeof row.id !== 'string') continue
    const flow = row.id === 'mobylah.flow'
    if (!flow && !/^app\.[0-9a-f]{32}$/.test(row.id)) continue
    const spec = row.liveApp
    if (typeof spec?.digest !== 'string' || !/^[a-f0-9]{64}$/.test(spec.digest)) continue
    if (!Number.isSafeInteger(spec.tests) || spec.tests < 1) continue
    if (!Array.isArray(spec.live) || !spec.live.length || spec.live.some(x => !feeds.has(x))) continue
    if (flow && (row.name !== 'Flow' || spec.live.length !== 1 || spec.live[0] !== 'mobylahWindow')) continue
    const name = String(row.name ?? '').replace(/\p{C}|\p{Z}/gu, ' ').slice(0, 64).trim()
    if (!name) continue
    // Do not follow arbitrary links or print app descriptions from the catalog.
    const link = origin + (flow ? '/apps/flow' : '/my-phone?app=' + row.id)
    items.push({ id: row.id, name, link, feeds: spec.live, digest: spec.digest, tests: spec.tests })
  }
  if (items.filter(x => x.id === 'mobylah.flow').length !== 1) throw Error('Expected one free Flow listing')
  return items
}

export function twoProfiles() {
  const settings = { minimum: '1000000000000000000', minutes: 10 }
  return ['buy', 'sell'].map(direction => {
    const results = replay({ ...settings, direction }, trades)
    if (results.length !== 1 || !results[0].notify) throw Error('Unexpected watch result')
    return results[0]
  })
}

async function main(args) {
  if (args.length > 1 || (args.length && args[0] !== '--verify')) {
    throw Error('Usage: npm run flow:store [-- --verify]')
  }
  const res = await fetch(origin + '/api/store', {
    credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000)
  })
  if (!res.ok) throw Error('Store returned HTTP ' + res.status)
  for (const a of catalog(await res.json())) {
    console.log(a.name, '·', a.feeds.join(', '), '·', a.tests, 'checks', a.link)
  }
  if (args[0] === '--verify') await verify(trades)
  console.log('\nReplay · separate buy and sell watches · 1 MOBYLAH in 10 min')
  for (const row of twoProfiles()) console.log(row.headline, row.metrics)
}

if (import.meta.main) main(process.argv.slice(2)).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
