import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDecipheriv, randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { seal, personal } from '../builder/device/personal.mjs'
import { grantPath, consume } from '../builder/device/lim.mjs'
import { packageProject, digest } from '../builder/project.mjs'
const home = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'mb-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
const key = randomBytes(32).toString('base64url')
const status = {
  endpointWebSocketUrl: 'wss://test.limrun.com/path',
  token: 'privileged',
  streamToken: 'only-the-limited-viewer-token',
}
test('only the paired browser can open the stream grant for this exact job', () => {
  const blob = Buffer.from(seal(key, 'A', status), 'base64')
  function open(job) {
    const d = createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64url'), blob.subarray(0, 12))
    d.setAAD(Buffer.from(job))
    d.setAuthTag(blob.subarray(-16))
    return JSON.parse(Buffer.concat([d.update(blob.subarray(12, -16)), d.final()]))
  }
  assert.throws(() => open('B'))
  assert.deepEqual(open('A'), { url: status.endpointWebSocketUrl, token: status.streamToken })
  for (const endpointWebSocketUrl of [
    'http://bad.limrun.com',
    'wss://x.limrun.com.example.org',
    'wss://user@x.limrun.com/',
    'wss://x.limrun.com/?t=abc',
  ])
    assert.throws(() => seal(key, 'A', { ...status, endpointWebSocketUrl }))
  assert.throws(() => seal(key, 'A', { ...status, streamToken: null }))
})
test('one approval is bound to an organization and a specific ZIP and expires', (t) => {
  const root = home(t),
    hash = digest('project'),
    file = grantPath(root, hash)
  const save = (expires) => writeFileSync(file, JSON.stringify({ org: 'one', hash, expires }))
  save(Date.now() - 1)
  assert.throws(() => consume(root, hash, 'one'))
  save(Date.now() + 10000)
  assert.throws(() => consume(root, hash, 'two'))
  assert.throws(() => consume(root, digest('changed'), 'one'))
  consume(root, hash, 'one')
  assert.throws(() => consume(root, hash, 'one'))
})
test('a failed compile cleans up only this job, without creating a second set on retry', async (t) => {
  const dir = home(t),
    removed = [],
    leases = []
  const project = packageProject(
    'Sunset',
    {
      'Sunset.swift':
        'import SwiftUI\n@main struct Sunset: App {var body: some Scene {WindowGroup { Text("Hello") }}}',
    },
    [{ name: 'launch', steps: [{ action: 'expect', target: 'Hello' }] }],
  )
  const call = async ([kind, op, ...args]) => {
    if (kind === 'whoami') return { organization: { id: 'org_test' } }
    if (op === 'create') {
      assert.equal(args[args.indexOf('--hard-timeout') + 1], '7m')
      leases.push(kind)
      return { metadata: { name: 'demo', id: kind + '_12345' } }
    }
    if (op === 'delete') return removed.push(args[1])
    throw Error('Compiler rejected code')
  }
  const remote = personal({ home: dir, call, allow() {} })
  await assert.rejects(remote.start(project, 'no key'))
  assert.deepEqual(leases, [])
  const { job } = await remote.start(project, key)
  for (let i = 0; i < 20 && remote.report(job).state === 'in_progress'; i++) await wait(10)
  assert.equal(remote.report(job).state, 'failed')
  assert.equal((await remote.start(project, key)).reused, true)
  assert.deepEqual(leases, ['ios', 'xcode'])
  assert.deepEqual(removed.sort(), ['ios_12345', 'xcode_12345'])
})
