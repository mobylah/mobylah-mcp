// Detect public schema changes before a release. No pairing, writes or credentials.
import { isDeepStrictEqual } from 'node:util'
import { Mobylah } from '../src/client.mjs'
import snapshot from '../docs/tools.json' with { type: 'json' }

const phone = new Mobylah()
try {
  await phone.connect()
  const current = await phone.tools()
  const names = new Set([...current, ...snapshot].map(tool => tool.name))
  const changed = [...names].filter(name => !isDeepStrictEqual(
    snapshot.find(t => t.name === name),
    current.find(t => t.name === name)
  ))
  if (changed.length || current.length !== names.size || snapshot.length !== names.size) {
    throw Error('Review docs/tools.json for changed or duplicate tools. ' + changed.join(', '))
  }
  console.log('All ' + names.size + ' public tools match docs/tools.json.')
} finally {
  await phone.close()
}
