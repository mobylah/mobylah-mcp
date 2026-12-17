import { pathToFileURL } from 'node:url'
import { solveLights, printMove } from './lights.mjs'

// A deterministic, in-memory fixture. The solver sees only the MCP tool outputs.
// The changing order makes hard-coded control IDs fail.
export function offlineBoard(id = 'b33b') {
  if (!/^[0-9a-f]{4}$/i.test(id)) throw new Error('Expected a four-digit hex board.')
  const grid = parseInt(id, 16).toString(2).padStart(16, '0').split('').map(x => x === '1')
  let turn = 0
  const revision = () => turn.toString(16).padStart(24, '0')
  function screen() {
    const controls = grid.map((lit, index) => ({
      control: 'v' + ((index + turn) % 16),
      label: 'Tile ' + (index + 1) + (lit ? ' on' : ' off'),
    }))
    return { app: 'Lights', revision: revision(), controls, loading: false }
  }
  return {
    async call(name, args) {
      if (name === 'phone_screen') return screen()
      if (name !== 'phone_tap' || args?.revision !== revision()) throw new Error('Invalid action.')
      const i = screen().controls.findIndex(x => x.control === args.control)
      if (i === -1) throw new Error('Unknown control.')
      for (let j = 0; j < 16; j++) {
        if (Math.abs(i % 4 - j % 4) + Math.abs((i >> 2) - (j >> 2)) <= 1) grid[j] = !grid[j]
      }
      turn++
      return screen()
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log('Mobylah · Lights · offline fixture')
    const { taps } = await solveLights(offlineBoard(process.argv[2]), printMove)
    console.log('All lights off in ' + taps.length + (taps.length === 1 ? ' tap.' : ' taps.'))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
