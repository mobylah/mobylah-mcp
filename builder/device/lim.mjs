import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { digest, requireInput as check } from '../project.mjs'
const run = promisify(execFile)
const cli = fileURLToPath(new URL('./node_modules/lim/bin/run.js', import.meta.url))
const cleanEnv = () =>
  Object.fromEntries(
    [
      'HOME',
      'USERPROFILE',
      'PATH',
      'SYSTEMROOT',
      'APPDATA',
      'LOCALAPPDATA',
      'TEMP',
      'TMP',
      'TMPDIR',
      'XDG_CONFIG_HOME',
    ]
      .filter((k) => process.env[k])
      .map((k) => [k, process.env[k]]),
  )
export async function lim(args, { cwd, plain = false, timeout = 28000 } = {}) {
  check(existsSync(cli), 'Install Limrun first with npm ci --prefix builder/device --ignore-scripts')
  // Use the device owner's saved CLI login. Never pass MCP, CI or shell credentials.
  const env = {
    ...cleanEnv(),
    LIM_DAEMON: 'false',
    LIM_DISABLE_TELEMETRY: '1',
    DO_NOT_TRACK: '1',
    LANG: 'en_US.UTF-8',
  }
  try {
    const { stdout } = await run(process.execPath, [cli, ...args, ...(plain ? [] : ['--json'])], {
      cwd,
      env,
      maxBuffer: 5e6,
      timeout,
      killSignal: 'SIGKILL',
      windowsHide: true,
    })
    return plain ? stdout : JSON.parse(stdout.trim() || '{}')
  } catch (e) {
    const error = String(e.stdout || '').match(/MOB_COMPILER (\[.*\])/)
    if (error) {
      const diagnostic = JSON.parse(error[1])
        .join(' ')
        .replace(/(?:https?|wss):\S+|\S{35,}/gi, '[private]')
        .slice(0, 165)
      throw Error('Swift compiler: ' + diagnostic)
    }
    const line =
      (e.stderr || '')
        .split('\n')
        .find((s) => /error|unknown flag|not found|denied|invalid|timeout|failed/i.test(s)) || ''
    // Do not expose raw errors, credentials or signed URLs to the MCP client.
    const diagnostic = (line.match(
      /(?:unknown flag|nonexistent flag|not found|denied|invalid|timeout|expired|unauthorized|forbidden|failed)/i,
    ) || [])[0]
    throw Error(
      'Limrun ' +
        args
          .slice(0, 2)
          .filter((a) => /^[a-z-]+$/.test(a))
          .join(' ') +
        ' ' +
        (e.killed ? 'timed out' : diagnostic || 'failed') +
        '.',
    )
  }
}
export async function identity(call = lim) {
  const x = await call(['whoami'])
  check(
    typeof x.organization?.id === 'string' && /^org_[A-Za-z0-9]+$/.test(x.organization.id),
    'Sign in to Limrun first.',
  )
  return digest(x.organization.id)
}
export const base = join(homedir(), '.mobylah', 'ios')
export function grantPath(home, hash) {
  check(/^[a-f0-9]{64}$/.test(hash), 'Provide the reviewed archive SHA-256.')
  return join(home, 'approval-' + hash)
}
export function consume(home, hash, org) {
  const file = grantPath(home, hash)
  check(existsSync(file), 'The owner must authorize this exact ZIP outside MCP. See ios_package.')
  const approval = JSON.parse(readFileSync(file, 'utf8'))
  check(
    approval.org === org &&
      approval.hash === hash &&
      approval.expires > Date.now() &&
      approval.expires <= Date.now() + 601000,
    'Limrun identity changed or approval expired.',
  )
  renameSync(file, file + '.used-' + approval.expires)
}
export async function approve(name, hash) {
  const home = join(base, digest('limrun').slice(0, 24))
  const file = grantPath(home, hash)
  check(
    /^[A-Za-z][A-Za-z0-9]{1,31}$/.test(name) &&
      digest(readFileSync(join(home, name, hash + '.zip'))) === hash,
    'Review the exact project ZIP first.',
  )
  const org = await identity()
  mkdirSync(home, { recursive: true, mode: 0o700 })
  writeFileSync(file, JSON.stringify({ hash, org, expires: Date.now() + 600000 }), { mode: 0o600 })
}
