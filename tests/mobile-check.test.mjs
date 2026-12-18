import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkSample } from '../examples/mobile-check.mjs'

function fixture({ duplicate = false, missing = false, app = 'Mobile Check', narrow = 'Covered', note = true } = {}) {
  const calls = []
  const button = { label: 'Try a blocked button', control: 'v6' }
  const queue = [
    { app, revision: 'a'.repeat(24), controls: duplicate ? [button, button] : [button] },
    { app, loading: true },
    { app, revision: 'b'.repeat(24), controls: [{ label: 'Save to Notes', control: 'v2' }],
      screenText: 'Sample page · 10:02:03 UTC\n390 px\nReachable\n' + (missing ? '' : '320 px\n' + narrow) },
    { app: 'Notes', controls: [{ field: 'textarea', value: note ?
      'Mobile Check · mobylah.com\nhttps://mobylah.com/check/sample\n390 px · Reachable\n320 px · ' + narrow : 'Older note' }] }
  ]
  return { calls, call: async (tool, args) => { calls.push([tool, args]); return queue.shift() } }
}
const pause = async () => {}

test('reads the current result, uses fresh revisions and checks the saved text', async () => {
  for (const narrow of ['Covered', 'Reachable', 'Clipped']) {
    const client = fixture({ narrow })
    assert.deepEqual(await checkSample(client, { pause }), ['390 px · Reachable', '320 px · ' + narrow])
    assert.deepEqual(client.calls, [
      ['phone_screen', undefined],
      ['phone_tap', { revision: 'a'.repeat(24), control: 'v6' }],
      ['phone_screen', undefined],
      ['phone_tap', { revision: 'b'.repeat(24), control: 'v2' }]
    ])
  }
})

test('stops on another app, duplicate controls, lost reports or unexpected status', async () => {
  for (const options of [{ app: 'Notes' }, { duplicate: true }, { missing: true }, { narrow: 'Approve' }]) {
    const client = fixture(options)
    await assert.rejects(checkSample(client, { pause }))
    assert.ok(!client.calls.some(([, args]) => args?.control === 'v2'))
  }
})

test('never claims the report was saved without reading it back', async () => {
  await assert.rejects(checkSample(fixture({ note: false }), { pause }), /verify the note/)
})

test('cancelling stops subsequent calls', async () => {
  const client = fixture()
  const ctrl = new AbortController()
  await assert.rejects(checkSample(client, { pause: async () => ctrl.abort(), signal: ctrl.signal }), { name: 'AbortError' })
  assert.equal(client.calls.length, 2)
})
