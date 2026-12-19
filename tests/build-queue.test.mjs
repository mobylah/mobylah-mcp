import test from 'node:test'
import assert from 'node:assert/strict'
import { buildQueue, app, version } from '../examples/build-queue/run.mjs'
import { plan } from '../examples/build-queue/plan.mjs'
import sample from '../examples/build-queue/cases.json' with { type: 'json' }

for (const { label, inputs, expect } of [...app.tests, ...sample.checks]) {
  test('Build Queue · ' + label, () => {
    const actual = plan(inputs)
    for (const [key, value] of Object.entries(expect)) assert.deepEqual(actual[key], value)
  })
}

test('the recorded queue reaches the best feasible score, count and cost', () => {
  const { daily, total, queue } = sample.inputs
  const jobs = JSON.parse(queue)
  // Exhaustive search as an independent check on the app’s subset planner.
  let best = [0, 0, 0]
  function visit(remaining, time, cost, score) {
    const count = jobs.length - remaining.length
    if (score > best[0] || (score === best[0] && (count > best[1] || (count === best[1] && cost < best[2])))) {
      best = [score, count, cost]
    }
    if (Math.min(daily, total) - cost < 10) return
    for (const job of remaining) {
      const [, minutes, deadline, price, priority] = job
      if (time + minutes > deadline) continue
      visit(remaining.filter(x => x !== job), time + minutes, cost + Math.max(2, price), score + priority)
    }
  }
  visit(jobs, 0, 0, 0)
  const result = plan(sample.inputs)
  assert.deepEqual(best, [98, 6, 26])
  assert.deepEqual([result.score, result.count, result.cost], best)
  assert.equal(result.metrics.minutes, 14)
  assert.equal(result.skipped.length, 4)
})

function fixture({ existing, pass = true, cached = false } = {}) {
  const calls = []
  const name = 'app_local_' + 'a'.repeat(32)
  const installed = { private: true, name: app.name, version, tool: { name } }
  return {
    calls,
    async tools() { return cached ? [] : [{ name }] },
    async call(tool, args) {
      calls.push(tool)
      if (tool === 'app_scout') return { scan: 's', privateApps: existing ? [{ ...installed, version: existing }] : [] }
      if (tool === 'app_make') {
        assert.equal(args.scan, 's')
        assert.deepEqual(args.app, app)
        return { draft: 'd', version }
      }
      if (tool === 'app_test') {
        assert.deepEqual(args, { draft: 'd', checks: sample.checks })
        return { passed: pass, tests: Array.from({length: 6}, () => ({ ok: pass })) }
      }
      if (tool === 'app_install') {
        assert.deepEqual(args, { draft: 'd' })
        return installed
      }
      if (tool === 'app_use') assert.deepEqual(args, { tool: name, inputs: sample.inputs })
      else {
        assert.equal(tool, name)
        assert.deepEqual(args, sample.inputs)
      }
      return { tool: name, version, result: plan(sample.inputs) }
    },
  }
}
test('only a passing draft is installed, then called by its assigned name', async () => {
  const phone = fixture()
  assert.equal((await buildQueue(phone)).count, 6)
  assert.deepEqual(phone.calls, ['app_scout','app_make','app_test','app_install','app_local_' + 'a'.repeat(32)])
  const failed = fixture({ pass: false })
  await assert.rejects(buildQueue(failed), /Checks failed/)
  assert.deepEqual(failed.calls, ['app_scout','app_make','app_test'])
})
test('a cached client reuses the same app and rejects another version', async () => {
  const phone = fixture({ existing: version, cached: true })
  assert.equal((await buildQueue(phone)).score, 98)
  assert.deepEqual(phone.calls, ['app_scout','app_use'])
  const changed = fixture({ existing: 'different' })
  await assert.rejects(buildQueue(changed), /Different version/)
  assert.deepEqual(changed.calls, ['app_scout'])
})
