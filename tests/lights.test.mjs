import test from 'node:test'
import assert from 'node:assert/strict'
import { offlineBoard } from '../examples/offline.mjs'
import { readBoard, solveLights } from '../examples/lights.mjs'

test('B33B resolves in six taps even when the controls move', async () => {
  const { start, taps, remaining } = await solveLights(offlineBoard())
  assert.equal(start, 0xb33b)
  assert.equal(taps.length, 6)
  assert.equal(remaining, 0)
})

test('a dark board requires zero taps', async () => {
  assert.deepEqual((await solveLights(offlineBoard('0000'))).taps, [])
})

test('wrong app, incomplete grid, duplicate IDs and duplicate tiles stop before an action', async () => {
  const screen = await offlineBoard().call('phone_screen')
  assert.throws(() => readBoard({ ...screen, app: 'Notes' }), /Lights/)
  assert.throws(() => readBoard({ ...screen, controls: screen.controls.slice(1) }), /incomplete/)
  assert.throws(() => readBoard({ ...screen, controls: [...screen.controls, screen.controls[0]] }), /Ambiguous/)
  assert.throws(() => readBoard({ ...screen, controls: [...screen.controls, { label: 'Tile 1 on', control: 'v99' }] }), /Ambiguous/)
})

test('the solver stops immediately when a tap has an unexpected result', async () => {
  const phone = offlineBoard()
  let taps = 0
  const broken = { async call(name) {
    if (name === 'phone_tap') taps++
    return phone.call('phone_screen')
  } }
  await assert.rejects(solveLights(broken), /Unexpected board/)
  assert.equal(taps, 1)
})

test('shortest solution on every reachable board, checked by independent subset enumeration', async () => {
  // Each tap cancels itself. Exhaustively try all 2^16 subsets of taps.
  const minimum = new Map()
  for (let moves = 0; moves < 65536; moves++) {
    const horizontal = ((moves & 0x7777) << 1) ^ ((moves & 0xeeee) >> 1)
    const board = (moves ^ horizontal ^ (moves << 4) ^ (moves >> 4)) & 0xffff
    const count = moves.toString(2).replaceAll('0', '').length
    minimum.set(board, Math.min(minimum.get(board) ?? Infinity, count))
  }
  assert.equal(minimum.size, 4096)
  for (const [board, distance] of minimum) {
    const id = board.toString(16).padStart(4, '0')
    const result = await solveLights(offlineBoard(id))
    assert.equal(result.taps.length, distance, id)
    assert.equal(result.remaining, 0, id)
  }
  await assert.rejects(solveLights(offlineBoard('0001')), /no solution/)
})
