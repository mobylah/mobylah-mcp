import test from 'node:test'
import assert from 'node:assert/strict'
import { viewer } from '../builder/website.mjs'
const repo = 'owner/mobylah-mcp',
  name = 'Lineup',
  code = 'MB-' + 'z'.repeat(24),
  job = 'ios/lineup-0123456789abcdef'
function fixture(origin = 'https://mobylah.com') {
  const updates = []
  const remote = {
    owner: async () => true,
    report: async () => {
      throw Error('offline')
    },
  }
  const request = async (path, init) => {
    assert.equal(path, 'https://mobylah.com/build/channel')
    assert.equal(init.redirect, 'error')
    assert.equal(init.credentials, 'omit')
    const data = JSON.parse(init.body)
    updates.push(data)
    return Response.json(
      data.code ? { writer: 'post_' + 'a'.repeat(43), expires: Date.now() + 5400000 } : { ok: true },
    )
  }
  return { monitor: viewer({ repo, request, remote, origin }), updates }
}
test('Optional tab is one-way and sees only selected metadata and public results', async () => {
  const { monitor, updates } = fixture()
  const args = { name, file: 'App.swift', source: 'private source' }
  const out = { files: ['App.swift'], revision: 1 }
  await monitor.observe('ios_write', args, out)
  assert.equal(updates.length, 0)
  const paired = await monitor.connect({ name, code })
  assert.equal(paired.writer, undefined)
  await assert.rejects(monitor.connect({ name, code }))
  await monitor.observe('ios_write', { ...args, name: 'Other' }, out)
  await monitor.observe('ios_write', args, out)
  await monitor.observe('ios_package', args, { ...out, tests: ['secret'], localZip: 'path' })
  assert.deepEqual(updates, [
    { name, repo, code },
    { files: 1, revision: 1, state: 'writing' },
    { files: 1, revision: 1, state: 'review' },
  ])
  await monitor.observe('ios_build_test', args, { job })
  const progress = {
    job,
    state: 'in_progress',
    url: 'https://github.com/' + repo + '/actions/runs/10',
    compiled: true,
    launched: true,
    active: 1,
    details: {
      screens: [{ id: 'launch', test: 0, step: 0, jpeg: 'sample', extra: 'secret' }],
      diagnostic: 'secret',
    },
  }
  await monitor.observe('ios_report', { job }, progress)
  assert.equal(updates.at(-1).state, 'testing')
  assert.equal(updates.at(-1).run, '10')
  assert.ok(!JSON.stringify(updates).includes('secret'))
  await monitor.observe('ios_report', { job }, progress)
  assert.deepEqual(updates.at(-1), { heartbeat: true })
  await monitor.disconnect()
  await monitor.observe('ios_report', { job }, progress)
  assert.deepEqual(updates.at(-1), { state: 'closed' })
})
test('Invalid codes, mismatched jobs and third-party endpoints fail before any upload', async () => {
  const { monitor, updates } = fixture()
  await assert.rejects(monitor.connect({ name, code: 'short' }))
  await assert.rejects(monitor.connect({ name: 'Nope', code, job }))
  assert.equal(updates.length, 0)
  const other = fixture('https://example.com')
  await assert.rejects(other.monitor.connect({ name, code }))
  assert.equal(other.updates.length, 0)
})
