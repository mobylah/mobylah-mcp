/** Check the published Fairshare run locally. No provisioning or network access. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const read = name => readFileSync(new URL(name, import.meta.url))
const json = name => JSON.parse(read('run/' + name + '.json'))
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const swift = 'c74a3f515ac7b77dd39c40977aa82b7e8a1986cf90d770c2ac279077a6dc3e8f'
const archive = 'a10b2e02e040ea6e4beb2a2bd54d3881304d4850668d01d7b2fb0d858495f9db'
const total = 15732111

function visibleNumber(labels, field) {
  const matches = labels.filter(label => label.startsWith(field + ': '))
  assert.equal(matches.length, 1, field)
  const value = matches[0].slice(field.length + 2)
  // The simulator used dots as thousands separators. Reject decimals.
  assert.match(value, /^(?:\d+|\d{1,3}(?:\.\d{3}){2,})$/)
  return Number(value.replaceAll('.', ''))
}

export function verify({ events = json('timeline'), reports = json('reports'),
  controller = json('controller'), brief = json('brief'), projectZip } = {}) {
  const source = read('Sources/Generated.swift')
  assert.equal(hash(source), swift)
  assert.equal(controller.swift, swift)
  assert.equal(controller.archive, archive)
  if (projectZip) {
    assert.equal(hash(projectZip), archive, 'Wrong project archive')
    assert.ok(projectZip.includes(source), 'Source missing from stored ZIP')
  }
  assert.equal(controller.status, 'passed')
  assert.equal(controller.closed, true)
  assert.equal(controller.events[0].name, 'Railway dispatch')
  assert.equal(controller.events.at(-1).name, 'Railway finished')
  for (const name of ['ios', 'xcode']) {
    assert.equal(controller.events.find(e => e.name === name + ' release requested')?.count, 1)
  }
  assert.equal(events[0].host, 'darwin')
  const project = events.find(e => e.event === 'ios_project')
  assert.deepEqual(project.files, [])
  assert.equal(project.revision, 0)
  for (const step of ['generated', 'ios_write']) {
    assert.equal(events.find(e => e.event === step).sha256, swift)
  }
  assert.equal(events.find(e => e.event === 'ios_package').sha256, archive)
  assert.deepEqual(events.at(-1).states, ['passed', 'passed'])
  assert.equal(reports.length, 2)
  assert.equal(brief.cases.length, 2)
  assert.ok(brief.task.includes(String(total)))
  const results = []
  for (const [index, count] of [5, 3].entries()) {
    const report = reports[index]
    const id = count === 5 ? 'five' : 'three'
    assert.equal(report.id, id)
    assert.equal(report.sha256, archive)
    assert.ok(report.state === 'passed' && report.built && report.released)
    const start = events.findIndex(e => e.event === 'ios_build_test' && e.id === id)
    const end = events.findIndex(e => e.event === 'ios_report' && e.id === id)
    assert.ok(start >= 0 && end > start)
    const seq = events.slice(start, end + 1)
    assert.deepEqual(seq.map(e => e.event), [
      'ios_build_test', 'client_closed', 'xcodebuild', 'compiled', 'installed',
      'observation', 'screenshot', 'tap', 'observation', 'observation',
      'screenshot', 'mcp_connected', 'ios_report'
    ])
    assert.equal(seq[1].job, id)
    assert.equal(seq[2].sha256, archive)
    assert.equal(seq.at(-1).state, 'passed')
    assert.ok(seq[5].controls.includes(seq[7].label))
    assert.equal(seq[7].label, report.trace[0].target)
    assert.equal(report.trace.at(-1).decision, 'verified')
    assert.deepEqual(seq[8].labels, seq[9].labels)
    for (const [frame, kind] of [[seq[6], 'start'], [seq[10], 'result']]) {
      assert.equal(frame.file, id + '-' + kind + '.png')
      assert.equal(hash(read('run/' + frame.file)), frame.sha256)
    }
    assert.notEqual(seq[6].sha256, seq[10].sha256)
    const labels = seq[9].labels
    const actual = ['Member Count', 'Whole Tokens per Member', 'Leftover Tokens']
      .map(field => visibleNumber(labels, field))
    const expected = [count, Math.floor(total / count), total % count]
    assert.deepEqual(actual, expected, 'Incorrect visible result')
    assert.deepEqual(brief.cases[index].expected, expected.map(String))
    assert.deepEqual(report.matched, expected.map(String))
    results.push({ members: count, perMember: actual[1], remainder: actual[2] })
  }
  return results
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const projectZip = process.argv[2] && readFileSync(process.argv[2])
  console.table(verify({ projectZip }))
  console.log('Verified both recorded UI checks, the Swift source and four screenshots.')
  if (projectZip) console.log('Verified the original Xcode archive.')
}
