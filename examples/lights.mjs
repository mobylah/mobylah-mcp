import { PhoneError } from '../src/client.mjs'

// Tiles are numbered 1–16 in reading order. Tile 1 is the high bit in a share link.
const bit = tile => 1 << (16 - tile)
const masks = Array.from({ length: 16 }, (_, index) => {
  const tile = index + 1
  let mask = bit(tile)
  if (index >= 4) mask |= bit(tile - 4)
  if (index < 12) mask |= bit(tile + 4)
  if (index % 4 !== 0) mask |= bit(tile - 1)
  if (index % 4 !== 3) mask |= bit(tile + 1)
  return mask
})

// Every tap is reversible. Search once from the dark board. The first edge
// reaching each state is a shortest step back toward zero.
const next = new Map([[0, null]])
const queue = [0]
for (const board of queue) {
  for (const [index, mask] of masks.entries()) {
    const adjacent = board ^ mask
    if (next.has(adjacent)) continue
    next.set(adjacent, { tile: index + 1, after: board })
    queue.push(adjacent)
  }
}

export function readBoard(screen) {
  if (screen?.app !== 'Lights' || screen.loading || !Array.isArray(screen.controls) ||
      !/^[0-9a-f]{24}$/.test(screen.revision)) {
    throw new PhoneError('Open a Lights board before starting.')
  }
  let board = 0
  const buttons = new Map()
  const ids = new Set()
  for (const { label, control, field } of screen.controls) {
    if (!/^v\d{1,4}$/.test(control) || ids.has(control)) throw new PhoneError('Ambiguous controls.')
    ids.add(control)
    const match = /^Tile ([1-9]|1[0-6]) (on|off)$/.exec(label)
    if (!match) continue
    const tile = Number(match[1])
    if (field || buttons.has(tile)) throw new PhoneError('Ambiguous tile.')
    buttons.set(tile, control)
    if (match[2] === 'on') board |= bit(tile)
  }
  if (buttons.size !== 16) throw new PhoneError('The board is incomplete.')
  if (!next.has(board)) throw new PhoneError('This board has no solution.')
  return { board, buttons, revision: screen.revision }
}

export async function solveLights(client, report = () => {}) {
  let state = readBoard(await client.call('phone_screen'))
  const start = state.board
  const taps = []
  report({ board: start })
  while (state.board) {
    const { tile, after } = next.get(state.board)
    const screen = await client.call('phone_tap', {
      revision: state.revision,
      control: state.buttons.get(tile),
    })
    const updated = readBoard(screen)
    if (updated.board !== after || updated.revision === state.revision) {
      throw new PhoneError('Unexpected board after a tap. Stopped without replaying it.')
    }
    taps.push(tile)
    state = updated
    report({ board: after, tile })
  }
  return { start, taps, remaining: state.board }
}

export function printMove({ board, tile }) {
  const code = board.toString(16).padStart(4, '0')
  const lit = board.toString(2).split('1').length - 1
  console.log((tile ? 'Tap ' + tile : 'Start').padEnd(8), code, ' ', lit, 'lit')
}
