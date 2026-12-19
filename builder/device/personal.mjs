// Personal cloud runner. Every lease belongs to this user's Limrun CLI identity.
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  copyFileSync,
  rmSync,
  renameSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomBytes, createCipheriv } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { consume, identity, lim } from './lim.mjs'
import { digest, requireInput as check } from '../project.mjs'
import { jobPattern } from '../github.mjs'

export function seal(secret, job, status) {
  const url = new URL(status.endpointWebSocketUrl)
  check(
    url.protocol === 'wss:' &&
      (url.hostname.endsWith('.limrun.com') || url.hostname.endsWith('.limrun.net')) &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.search &&
      !url.hash,
    'Unexpected Limrun stream endpoint.',
  )
  check(
    typeof status.streamToken === 'string' && status.streamToken.length > 20,
    'A scoped streaming grant is required.',
  )
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', Buffer.from(secret, 'base64url'), iv)
  cipher.setAAD(Buffer.from(job))
  return Buffer.concat([
    iv,
    cipher.update(JSON.stringify({ url: url.href, token: status.streamToken })),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString('base64')
}
function nodes(tree, appName) {
  const all = []
  function walk(list) {
    for (const n of list || []) {
      all.push(n)
      walk(n.children)
    }
  }
  walk(Array.isArray(tree) ? tree : tree?.tree)
  const app = all.find((n) => n.type === 'Application' && n.AXLabel === appName)
  if (!app || all.some((n) => /alert/i.test(n.type))) return []
  return all.filter((n) => n.pid === app.pid && n.type !== 'Application')
}
export async function exercise({ ios, project, details, guard, dir }) {
  const tests = JSON.parse(project.files['plan.json']).tests
  async function capture(test, step) {
    guard()
    const id = 'mob-' + test + '-' + String(step).padStart(2, '0')
    const path = join(dir, id + '.jpg')
    await ios('screenshot', path, '--format', 'jpeg', '--size', 'scaled')
    const b = readFileSync(path)
    check(
      b.length <= 550000 && b[0] === 255 && b[1] === 216 && b.at(-2) === 255 && b.at(-1) === 217,
      'Missing simulator screenshot.',
    )
    details.screens.push({ id, test, step, jpeg: b.toString('base64') })
  }
  async function inspect(item) {
    for (let n = 0; n < 5; n++) {
      guard()
      const rows = nodes(await ios('ax', 'tree', '--visible-only'), project.name)
      if (item.action === 'expect') {
        if (rows.some((r) => [r.AXLabel, r.AXValue, r.title].includes(item.target))) return
      } else {
        for (const [key, flag] of [
          ['AXUniqueId', '--ax-unique-id'],
          ['AXLabel', '--ax-label'],
        ]) {
          const match = rows.filter((r) => r[key] === item.target)
          if (!match.length) continue
          check(match.length === 1 && match[0].enabled !== false, 'Ambiguous or disabled UI target.')
          await ios('ax', 'tap', flag + '=' + item.target)
          if (item.action === 'type') {
            check(!item.text.startsWith('-'), 'Test input cannot start with a dash.')
            await ios('type', item.text)
          }
          return
        }
      }
      await delay(300)
    }
    throw Error('Expected visible UI element was missing.')
  }
  for (const [i, t] of tests.entries()) {
    details.active = i + 1
    details.step = 0
    guard()
    if (i) await ios('launch-app', project.bundle, '--detach', '--mode', 'RelaunchIfRunning')
    await delay(900)
    await capture(i + 1, 0)
    for (const [index, step] of t.steps.entries()) {
      guard()
      details.step = index + 1
      if (step.action.startsWith('swipe')) await ios('scroll', step.action === 'swipeUp' ? 'down' : 'up')
      else if (step.action !== 'capture') await inspect(step)
      if (['capture', 'expect'].includes(step.action)) await capture(i + 1, index + 1)
    }
    details.passed++
  }
  details.active = 0
}

export function personal({ home, call = lim, allow = consume, reviewMs = 90000 }) {
  const jobs = new Map()
  let busy = false
  const path = (job) => join(home, '.report-' + digest(job) + '.json')
  function finish(row) {
    const tmp = path(row.job) + '.tmp'
    writeFileSync(tmp, JSON.stringify(row), { mode: 0o600 })
    renameSync(tmp, path(row.job))
  }
  function report(job) {
    check(jobPattern.test(job), 'Invalid job.')
    const row = jobs.get(job)
    if (row) return structuredClone(row)
    check(existsSync(path(job)), 'No personal report for that job.')
    const saved = JSON.parse(readFileSync(path(job)))
    if (saved.state === 'in_progress')
      return {
        job,
        state: 'no_report',
        notice: 'MCP stopped. Check your Limrun console. Each instance has a seven-minute expiry.',
      }
    return saved
  }
  async function run(project, secret, row) {
    const base = mkdtempSync(join(tmpdir(), 'mobylah-ios-')),
      work = join(base, 'project'),
      lab = join(base, 'shots')
    const alias = 'Mob' + randomBytes(9).toString('hex')
    const leases = new Map(),
      d = row.details,
      start = Date.now()
    let interrupted = false
    const guard = () => check(!row.stopping && Date.now() < start + 355000, 'Stopped or out of run time.')
    const lease = async (kind, options) => {
      guard()
      leases.set(kind, null)
      const r = await call(
        [
          kind,
          'create',
          '--display-name',
          alias,
          '--hard-timeout',
          '7m',
          '--inactivity-timeout',
          '4m',
          ...options,
        ],
        { cwd: base, timeout: 78000 },
      )
      check(/^[A-Za-z0-9_-]{5,120}$/.test(r?.metadata?.id || ''), 'Missing lease ID.')
      leases.set(kind, r.metadata.id)
      return r.metadata
    }
    const release = async (kind) => {
      if (!leases.has(kind)) return
      let id = leases.get(kind)
      if (!id) {
        const matches = (await call([kind, 'list'])).filter((a) => a.metadata?.displayName === alias)
        check(
          matches.length === 1 && /^[a-zA-Z0-9_-]+$/.test(matches[0].metadata.id),
          'Check lease expiry.',
        )
        id = matches[0].metadata.id
      }
      await call([kind, 'delete', '--id', id, '--no-create'], { cwd: base })
      leases.delete(kind)
    }
    try {
      mkdirSync(work)
      mkdirSync(lab)
      writeFileSync(join(work, 'project.zip'), project.archive)
      copyFileSync(new URL('./compile.cjs', import.meta.url), join(work, 'compile.cjs'))
      const device = await lease('ios', [
        '--model',
        'iphone',
        '--os-version',
        '26',
        '--no-open',
        '--permission',
        'asset:name/' + alias + '.app:read',
      ])
      check(
        /^ios_[a-z0-9_-]+$/i.test(device.id) && /^[a-z0-9_/-]{1,150}$/i.test(device.name || ''),
        'Invalid simulator identity.',
      )
      const ios = (...args) =>
        call(['ios', ...args, '--id', device.id, '--no-create', '--no-daemon'], { cwd: base })
      row.phase = 'compiling'
      const mac = await lease('xcode', [
        '--xcode-version',
        '26',
        '--no-snapshot',
        '--permission',
        'ios:name/' + device.name + ':all',
        '--permission',
        'asset:name/' + alias + '.app:all',
      ])
      writeFileSync(
        join(work, 'request.json'),
        JSON.stringify({ device: device.id, name: project.name, alias }),
      )
      guard()
      const output = await call(
        ['xcode', 'run', '--id', mac.id, '--no-create', '--timeout', '200', '--', 'node', 'compile.cjs'],
        { cwd: work, plain: true, timeout: 214000 },
      )
      check(output.includes('MOB_INSTALLED'), 'Build or installation failed.')
      d.compiled = d.launched = true
      row.phase = 'starting'
      const r = await call(['ios', 'get', '--id', device.id])
      row.envelope = seal(secret, row.job, r.status)
      row.phase = 'testing'
      await release('xcode')
      await exercise({ ios, project, details: d, guard, dir: lab })
      row.phase = 'interactive'
      row.until = Math.min(start + 365000, Date.now() + reviewMs)
      while (!row.stopping && Date.now() < row.until) await delay(350)
    } catch (e) {
      interrupted = true
      row.notice = e.code
        ? 'Local file access failed.'
        : String(e.message)
            .replace(/(?:https?|wss):\S+|[a-zA-Z0-9_.+-]{40,}/gi, '[private]')
            .slice(0, 190)
    } finally {
      delete row.envelope
      delete row.until
      row.phase = 'releasing'
      await Promise.allSettled(['ios', 'xcode'].map(release))
      row.cleanup = leases.size
        ? 'Check the Limrun console. Each session expires after seven minutes.'
        : 'Release requested'
      row.state = interrupted || leases.size || d.passed !== d.tests.length ? 'failed' : 'passed'
      delete row.phase
      delete row.stopping
      rmSync(base, { recursive: true, force: true })
      finish(row)
    }
  }
  return {
    owner: () => identity(call),
    report,
    stop(job) {
      const row = jobs.get(job)
      if (row?.state === 'in_progress') row.stopping = true
    },
    async start(project, secret) {
      const job = 'ios/' + project.name.toLowerCase() + '-' + project.sha256.slice(0, 16)
      if (jobs.has(job) || existsSync(path(job))) return { job, reused: true }
      check(!busy, 'This MCP client already has an active job.')
      check(
        /^[a-zA-Z0-9_-]{43}$/.test(secret || ''),
        'Pair with your own Build an App tab before submitting.',
      )
      busy = true
      try {
        allow(home, project.sha256, await identity(call))
        const row = {
          job,
          state: 'in_progress',
          phase: 'submitted',
          details: {
            tests: JSON.parse(project.files['plan.json']).tests.map((t) => t.name),
            screens: [],
            passed: 0,
            device: 'iPhone',
            runtime: 'iOS 26',
          },
        }
        writeFileSync(path(job), JSON.stringify(row), { flag: 'wx', mode: 0o600 })
        jobs.set(job, row)
        void run(project, secret, row)
          .catch(() => {
            row.state = 'failed'
            row.notice = 'Check your Limrun console and local storage.'
          })
          .finally(() => {
            jobs.delete(job)
            busy = false
          })
        return { job, provider: 'limrun', deadlineMinutes: 7 }
      } catch (e) {
        busy = false
        throw e
      }
    },
  }
}
