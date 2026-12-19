import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { server } from '../builder/server.mjs'
import { packageProject, validateTests } from '../builder/project.mjs'
import { github, readArtifact, validateOwner, validateTree, validateProject } from '../builder/github.mjs'

const repo = 'tester/mobylah-mcp'
const actor = { login: 'tester', id: 42 }
const meta = {
  id: 98,
  full_name: repo,
  owner: { ...actor, type: 'User' },
  visibility: 'public',
  private: false,
  fork: true,
  source: { id: 1500909569 },
  permissions: { push: true },
}
const name = 'Compass',
  files = {
    'Demo.swift':
      'import SwiftUI\n@main struct Demo: App { var body: some Scene { WindowGroup { Text("West") } } }',
  }
const tests = [{ name: 'First screen', steps: [{ action: 'expect', target: 'West' }] }]
const tree = {
  sha: 'a'.repeat(40),
  tree: [
    '.github/workflows/ios.yml',
    '.github/workflows/checks.yml',
    'builder/project.mjs',
    'builder/Probe.swift',
    'builder/ci.mjs',
    'builder/live.mjs',
  ].map((path) => {
    const data = readFileSync(new URL('../' + path, import.meta.url))
    return {
      path,
      mode: '100644',
      sha: createHash('sha1')
        .update('blob ' + data.length + '\0')
        .update(data)
        .digest('hex'),
    }
  }),
}
const workspace = (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'mobylah-public-check-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}

test('real stdio initialization, discovery, blank project, write and export without gh or a Mac', (t) => {
  const home = workspace(t)
  const rpc = [
    { method: 'initialize', params: { protocolVersion: '2025-11-25' } },
    { method: 'tools/list' },
    ...[
      ['ios_project', { name }],
      ['ios_write', { name, file: 'Demo.swift', source: files['Demo.swift'], revision: 0 }],
      ['ios_package', { name, tests, revision: 1 }],
    ].map(([name, args]) => ({ method: 'tools/call', params: { name, arguments: args } })),
  ]
  const input = rpc.map((m, id) => JSON.stringify({ jsonrpc: '2.0', id, ...m })).join('\n') + '\n'
  const res = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('../builder/server.mjs', import.meta.url))],
    { input, encoding: 'utf8', env: { HOME: home, USERPROFILE: home, PATH: '' } },
  )
  assert.equal(res.status, 0, res.stderr)
  const list = res.stdout
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l).result)
  assert.equal(list[1].tools.length, 10)
  assert.deepEqual(JSON.parse(list[2].content[0].text).files, [])
  const { localZip } = JSON.parse(list[4].content[0].text)
  assert.ok(localZip.startsWith('~'))
  assert.ok(existsSync(join(home, localZip.slice(1))))
})

test('packaging is deterministic and UI tests alter the reviewed bytes', () => {
  const a = packageProject(name, files, tests),
    b = packageProject(name, files, tests)
  assert.deepEqual(a.archive, b.archive)
  assert.ok(a.files['UITests/Probe.swift'].includes('func testFlow1()'))
  assert.ok(a.archive.includes('com.apple.product-type.bundle.ui-testing'))
  assert.notEqual(
    a.sha256,
    packageProject(name, files, [{ name: 'Test', steps: [{ action: 'expect', target: 'East' }] }]).sha256,
  )
  for (const bad of ['../file.swift', 'Main.Swift', 'my script.sh', 'app/One.swift'])
    assert.throws(() => packageProject(name, { [bad]: '@main' }, tests))
  assert.throws(() => packageProject('Bad/Path', files, tests))
  assert.throws(() => packageProject(name, { ...files, 'demo.swift': '@main' }, tests))
  assert.throws(() => packageProject(name, { 'Bad.swift': ' ' }, tests))
})

test('closed test DSL blocks missing assertions, arbitrary commands and oversized runs', () => {
  const ok = tests[0].steps[0]
  for (const step of [
    { action: 'exec', target: 'ls' },
    { action: 'tap' },
    { action: 'expect', target: 'A', note: 'B' },
    { action: 'type', target: 'field' },
    { action: 'expect', target: 'a\nb' },
  ]) {
    assert.throws(() => validateTests([{ name: 'Bad', steps: [step, ok] }]))
  }
  assert.throws(() => validateTests([{ name: 'T', steps: [{ action: 'capture' }] }]))
  assert.throws(() => validateTests([{ name: 'T', steps: Array(12).fill(ok) }]))
})

test('owner, visibility and pinned workflow controls run before any writes', async () => {
  validateOwner(repo, actor, meta)
  for (const change of [
    { owner: { id: 782 } },
    { private: true },
    { visibility: 'internal' },
    { permissions: { push: false } },
    { fork: false },
    { archived: true },
  ]) {
    assert.throws(() => validateOwner(repo, actor, { ...meta, ...change }))
  }
  validateTree(tree)
  for (const entry of ['App/extra.swift', '.github/workflows/extra.yml']) {
    assert.throws(() => validateTree({ ...tree, tree: [...tree.tree, { path: entry }] }))
  }
  assert.throws(() => validateTree({ ...tree, truncated: true }))
  assert.throws(() => validateTree({ ...tree, tree: tree.tree.slice(1) }))
  let writes = 0
  const client = github(repo, async (path, data) => {
    if (data) writes++
    return path === 'user' ? actor : { ...meta, private: true }
  })
  await assert.rejects(client.start(packageProject(name, files, tests)), /public/)
  assert.equal(writes, 0)
})

test('stale revisions and missing, changed or differently scoped packages cannot publish', async (t) => {
  const dir = workspace(t)
  let submitted = 0
  const remote = {
    start: async (p) => {
      submitted++
      return { job: 'ios/compass-' + p.sha256.slice(0, 16) }
    },
  }
  const call = server({ repo, dir, remote })
  await call('ios_project', { name })
  const draft = { name, file: 'Demo.swift', revision: 0, source: files['Demo.swift'] }
  await assert.rejects(call('ios_write', { ...draft, source: 'apiKey = "example-value"' }), /credential/)
  await call('ios_write', draft)
  await assert.rejects(call('ios_write', draft), /Stale/)
  const plan = await call('ios_package', { name, revision: 1, tests })
  const arg = { name, revision: 1, sha256: plan.sha256, publishTo: repo }
  await assert.rejects(call('ios_build_test', { ...arg, publishTo: 'another/repo' }))
  await assert.rejects(call('ios_build_test', { ...arg, sha256: 'f'.repeat(64) }))
  assert.equal(submitted, 0)
  const job = await call('ios_build_test', arg)
  const fresh = server({ repo, dir, remote })
  assert.equal((await fresh('ios_info')).projects[0].jobs[0], job.job)
  await fresh('ios_write', { ...draft, revision: 1 })
  await assert.rejects(call('ios_build_test', arg), /Stale/)
  assert.equal(submitted, 1)
  assert.deepEqual((await server({ dir })('ios_info')).projects, [])
})

test('duplicate submissions locate the same immutable branch without a second push', async () => {
  const sha = 'c'.repeat(40)
  let job,
    writes = 0,
    app = []
  const mock = github(repo, async (path, data) => {
    if (path === 'user') return actor
    if (path.endsWith(repo)) return meta
    if (path.endsWith('permissions')) return { enabled: true }
    if (path.includes('?recursive=1')) return path.includes('trees/' + sha) ? { tree: app } : tree
    if (path.includes('/git/ref/heads/ios/')) {
      if (!job) throw Object.assign(Error('not found'), { status: '404' })
      return { ref: job, object: { sha } }
    }
    if (path.includes('/git/ref/heads/')) return { object: { sha: 'b'.repeat(40) } }
    if (path.endsWith('/trees')) {
      assert.ok(data.tree.every((f) => f.path.startsWith('App/')))
      app = data.tree.map(({ path, content, mode }) => ({
        path,
        mode,
        sha: createHash('sha1')
          .update('blob ' + Buffer.byteLength(content) + '\0')
          .update(content)
          .digest('hex'),
      }))
      return { sha }
    }
    if (path.endsWith('/commits')) return { sha }
    if (path.endsWith('/refs')) {
      writes++
      job = data.ref
      return {}
    }
    throw Error(path)
  })
  const p = packageProject(name, files, tests)
  assert.equal((await mock.start(p)).job, (await mock.start(p)).job)
  app.pop()
  await assert.rejects(mock.start(p), /no longer matches/)
  assert.equal(writes, 1)
})

test('reject malformed ZIP and cross-repository screen requests', async (t) => {
  assert.throws(() => readArtifact(Buffer.alloc(72)))
  const call = server({
    repo,
    dir: workspace(t),
    remote: {
      report: async () => {
        assert.fail('invalid job reached the network')
      },
    },
  })
  await assert.rejects(call('ios_screen', { job: '../secret', screen: 'home' }), /Invalid/)
})

test('modern clients can discover and read tools with per-request metadata', (t) => {
  const home = workspace(t)
  const _meta = {
    'io.modelcontextprotocol/protocolVersion': '2026-07-28',
    'io.modelcontextprotocol/clientCapabilities': {},
  }
  const input =
    ['server/discover', 'tools/list', 'tools/call']
      .map((method, id) =>
        JSON.stringify({
          jsonrpc: '2.0',
          id,
          method,
          params: { _meta, ...(id === 2 ? { name: 'ios_info', arguments: {} } : {}) },
        }),
      )
      .join('\n') + '\n'
  const res = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('../builder/server.mjs', import.meta.url))],
    { input, encoding: 'utf8', env: { HOME: home, USERPROFILE: home, PATH: '' } },
  )
  assert.equal(res.status, 0, res.stderr)
  const [info, list, response] = res.stdout
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l).result)
  assert.equal(info._meta['io.modelcontextprotocol/serverInfo'].name, 'mobylah-ios')
  assert.equal(list.tools.length, 10)
  assert.equal(response.resultType, 'complete')
  assert.equal(JSON.parse(response.content[0].text).sourceVisibility, 'local')
})

test('a failed run can be retried and the screen cache follows the latest report', async (t) => {
  const job = 'ios/compass-' + 'a'.repeat(16)
  let calls = 0
  const call = server({
    repo,
    dir: workspace(t),
    remote: {
      report: async () => {
        calls++
        const screen = { id: 'mob-1-01', test: 1, step: 1, jpeg: '/9j/' + calls }
        return { state: calls === 1 ? 'failed' : 'passed', details: { screens: [screen] } }
      },
    },
  })
  const report = await call('ios_report', { job })
  assert.equal(report.state, 'failed')
  assert.ok(!Object.hasOwn(report.screens[0], 'jpeg'))
  const screen = () => call('ios_screen', { job, screen: 'mob-1-01' })
  assert.equal((await screen()).image, '/9j/1')
  assert.equal((await call('ios_report', { job })).state, 'passed')
  assert.equal((await screen()).image, '/9j/2')
  assert.equal(calls, 2)
})

test('an edited local archive cannot authorize a different upload', async (t) => {
  const dir = workspace(t)
  const call = server({ repo, dir, remote: { start: async () => assert.fail('unexpected write') } })
  await call('ios_project', { name })
  await call('ios_write', { name, file: 'Demo.swift', revision: 0, source: files['Demo.swift'] })
  const pkg = await call('ios_package', { name, revision: 1, tests })
  const { appendFileSync } = await import('node:fs')
  appendFileSync(pkg.localZip, 'edited after review')
  await assert.rejects(
    call('ios_build_test', { name, revision: 1, sha256: pkg.sha256, publishTo: repo }),
    /reviewed archive/,
  )
})

test('report lookup filters by exact workflow and handles missing artifacts without inventing success', async () => {
  const sha = 'd'.repeat(40)
  const branch = 'ios/compass-' + 'e'.repeat(16)
  let status = 'in_progress'
  const client = github(repo, async (path) => {
    if (path === 'user') return actor
    if (path.endsWith(repo)) return meta
    if (path.includes('/git/ref/')) return { ref: 'refs/heads/' + branch, object: { sha } }
    if (path.includes('/actions/runs?')) {
      const run = {
        head_branch: branch,
        event: 'push',
        head_sha: sha,
        path: '.github/workflows/ios.yml',
        status,
        id: 12,
      }
      return {
        workflow_runs: [
          { ...run, path: '.github/workflows/checks.yml', id: 7 },
          { ...run, head_branch: 'main', id: 1 },
          run,
        ],
      }
    }
    if (path.endsWith('/12/jobs'))
      return {
        jobs: [
          {
            name: 'simulator',
            steps: [
              { name: 'Compile the app and test bundle', status: 'completed', conclusion: 'success' },
              { name: 'Testing', status: 'in_progress' },
            ],
          },
        ],
      }
    if (path.endsWith('/12/artifacts')) return { artifacts: [{ name: 'ios-report', expired: true }] }
    assert.fail('unexpected endpoint')
  })
  const running = await client.report(branch)
  assert.match(running.url, /runs\/12$/)
  assert.equal(running.step, 'Testing')
  assert.equal(running.compiled, true)
  status = 'completed'
  assert.equal((await client.report(branch)).state, 'no_report')
})

test('personal project mode creates only a self-contained root branch without a fork', async () => {
  const target = 'tester/mobile-lab'
  const clean = { ...meta, fork: false, full_name: target, default_branch: 'trunk' }
  validateOwner(target, actor, clean, true)
  for (const change of [
    { owner: { id: 43, type: 'User' } },
    { private: true },
    { fork: true, source: { id: 99 } },
    { owner: { ...actor, type: 'Organization' } },
  ])
    assert.throws(() => validateOwner(target, actor, { ...clean, ...change }, true))
  const initial = { tree: [{ path: 'README.md' }] }
  for (const invalid of [
    { tree: [] },
    { ...initial, truncated: true },
    { tree: [{ path: '.github/workflows/other.yml' }] },
    { tree: [{ path: '.github/workflows/ios.yml', mode: '100644', sha: 'e'.repeat(40) }] },
  ])
    assert.throws(() => validateProject(invalid))
  let writes = 0
  const sha = 'b'.repeat(40)
  const fingerprint = 'a'.repeat(64)
  const mock = github(
    target,
    async (path, data) => {
      if (path === 'user') return actor
      if (path.endsWith(target)) return clean
      if (path.endsWith('/permissions')) return { enabled: true }
      if (path.endsWith('/heads/trunk')) return { object: { sha } }
      if (path.endsWith('/trees/' + sha + '?recursive=1')) return initial
      if (path.includes('/git/ref/heads/ios/')) throw Object.assign(Error('missing'), { status: '404' })
      if (path.endsWith('/trees')) {
        assert.equal(data.base_tree, undefined)
        assert.deepEqual(
          data.tree
            .filter((f) => !f.path.startsWith('App/'))
            .map((f) => f.path)
            .sort(),
          [
            '.github/workflows/ios.yml',
            'builder/Probe.swift',
            'builder/ci.mjs',
            'builder/live.mjs',
            'builder/project.mjs',
            'builder/viewer.txt',
          ],
        )
        assert.equal(data.tree.find((f) => f.path === 'builder/viewer.txt').content, fingerprint)
        assert.ok(data.tree.some((f) => f.path === 'App/Sources/Demo.swift'))
        return { sha }
      }
      if (path.endsWith('/commits')) {
        assert.deepEqual(data.parents, [])
        return { sha }
      }
      if (path.endsWith('/refs')) {
        assert.match(data.ref, /^refs\/heads\/ios\/compass-[0-9a-f]{16}$/)
        writes++
        return {}
      }
      throw Error(path)
    },
    true,
  )
  const pack = packageProject(name, files, tests)
  await assert.rejects(mock.start(pack, 'wrong'), /fingerprint/)
  await mock.start(pack, fingerprint)
  assert.equal(writes, 1)
})

test('video decoder handles split frame lengths, partial bytes and batched frames', async () => {
  const { frames } = await import('../builder/live.mjs')
  const seen = []
  const parse = frames((jpeg) => seen.push(jpeg[2]))
  const bytes = Buffer.from([0, 0, 0, 5, 255, 216, 1, 255, 217, 0, 0, 0, 5, 255, 216, 2, 255, 217])
  parse(bytes.subarray(0, 1))
  parse(bytes.subarray(1, 8))
  assert.deepEqual(seen, [])
  parse(bytes.subarray(8))
  parse(Buffer.from([0, 0, 0, 3, 1, 2, 3]))
  parse(Buffer.from([255, 255, 255, 255]))
  assert.deepEqual(seen, [1, 2])
})

test('later simulator checkpoints win when the GitHub artifact IDs run backwards', async () => {
  const sha = 'b'.repeat(40),
    branch = 'ios/compass-' + 'd'.repeat(16)
  let artifactsRead = 0,
    finalizing = false
  const client = github(repo, async (path) => {
    if (path === 'user') return actor
    if (path.endsWith(repo)) return meta
    if (path.includes('/git/ref/')) return { ref: 'refs/heads/' + branch, object: { sha } }
    if (path.includes('/actions/runs?'))
      return {
        workflow_runs: [
          {
            head_branch: branch,
            event: 'push',
            head_sha: sha,
            path: '.github/workflows/ios.yml',
            status: 'in_progress',
            id: 9,
          },
        ],
      }
    if (path.endsWith('/9/jobs'))
      return {
        jobs: [
          {
            name: 'simulator',
            steps: [
              'Publish simulator feed identifier',
              'Share checkpoint 0',
              'Share checkpoint 1',
              ...(finalizing ? ['Save the test report for one day'] : []),
            ].map((name) => ({ name, conclusion: 'success' })),
          },
        ],
      }
    if (path.endsWith('/9/artifacts')) {
      artifactsRead++
      return {
        artifacts: [
          { name: 'ios-live-' + '7'.repeat(64), id: 3 },
          { name: 'ios-step-0', id: 999, size_in_bytes: 40 },
          { name: 'ios-step-1', id: 100, size_in_bytes: 40 },
          { name: 'ios-step-2', id: 101, expired: true },
          { name: 'ios-report', id: 12, size_in_bytes: 40 },
        ],
      }
    }
    if (path.endsWith('/actions/artifacts/100/zip')) throw Error('correct second checkpoint')
    if (path.endsWith('/actions/artifacts/12/zip')) throw Error('final report while job closes')
    assert.fail('picked an outdated checkpoint')
  })
  await assert.rejects(client.report(branch), /correct second checkpoint/)
  assert.equal(artifactsRead, 1)
  finalizing = true
  await assert.rejects(client.report(branch), /final report while job closes/)
  assert.equal(artifactsRead, 2)
})
