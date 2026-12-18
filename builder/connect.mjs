import { fileURLToPath } from 'node:url'
import { api, github, repoPattern, validateTree } from './github.mjs'

const engine = fileURLToPath(new URL('./server.mjs', import.meta.url))
const target = process.argv[2]

async function setup() {
  if (Number(process.versions.node.split('.')[0]) < 24) throw Error('Use Node.js 24 or later.')
  const args = [engine]
  if (target !== '--offline') {
    const actor = await api('user')
    const repo = target || actor.login + '/mobylah-mcp'
    if (!repoPattern.test(repo)) throw Error('Use node builder/connect.mjs OWNER/REPO.')
    await github(repo).owner()
    const [actions, tree] = await Promise.all([
      api('repos/' + repo + '/actions/permissions'),
      api('repos/' + repo + '/git/trees/main?recursive=1'),
    ])
    if (!actions.enabled)
      throw Error('Enable Actions for this fork at https://github.com/' + repo + '/actions')
    validateTree(tree)
    args.push('--public', repo)
    console.log(
      'Destination: https://github.com/' +
        repo +
        '\nThe agent can publish apps and tests here. All sources, logs and simulator images are PUBLIC. Use sample data and review the project before publishing.',
    )
  } else console.log('Offline only. No GitHub access or simulator.')
  const config = { command: process.execPath, args }
  console.log('\nMCP client configuration\n')
  console.log(JSON.stringify({ mcpServers: { 'mobylah-ios': config } }, null, 2))
  const quoted = (a) =>
    process.platform === 'win32'
      ? '"' + a.replaceAll('"', '\\"') + '"'
      : "'" + a.replaceAll("'", "'\\''") + "'"
  console.log(
    '\nCodex CLI\n\ncodex mcp add mobylah-ios -- ' + [config.command, ...args].map(quoted).join(' '),
  )
  console.log(
    '\nClaude Code\n\nclaude mcp add --transport stdio mobylah-ios -- ' +
      [config.command, ...args].map(quoted).join(' '),
  )
  console.log('\nThis command only prints configuration. Keep machine paths private.')
}
setup().catch((error) => {
  console.error(
    error.message +
      '\nSign in with gh auth login, fork https://github.com/mobylah/mobylah-mcp/fork and enable Actions there. To work offline use node builder/connect.mjs --offline.',
  )
  process.exitCode = 1
})
