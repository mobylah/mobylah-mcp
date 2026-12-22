import { test } from 'node:test'
import assert from 'node:assert/strict'
import { atlasCost } from '../examples/spec-atlas/run.mjs'

test('Spec Atlas accounts for the full hold with every reader mix', () => {
  for (const n of [0, 1, 2]) {
    const r = atlasCost(n, true)
    assert.equal(r.charged, [500, 1500, 2500][n])
    assert.equal(r.released + r.charged, 2500)
    assert.equal(r.app + r.readers, r.charged)
    assert.equal(atlasCost(n, false).released, 2500)
  }
  for (const n of [3, -1, 1.5, '1', null]) assert.throws(() => atlasCost(n, true))
  assert.throws(() => atlasCost(0))
})
