import { pathToFileURL } from 'node:url'

// Only for the fixed single-page order. No network or wallet access.
export function atlasCost(communityReaders, delivered) {
  if (![0, 1, 2].includes(communityReaders) || typeof delivered !== 'boolean') {
    throw Error('Specify zero, one or two community readers and a delivery result.')
  }
  const held = 2500
  const app = delivered ? 500 : 0
  const readers = delivered ? communityReaders * 1000 : 0
  const charged = app + readers
  return { communityReaders, held, app, readers, charged, released: held - charged }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  console.log('Spec Atlas · offline calculation in MOBYLAH for one saved report')
  console.table([0, 1, 2].map(n => atlasCost(n, true)))
  console.log('Without a billable report the full 2,500 returns to the task balance.')
}
