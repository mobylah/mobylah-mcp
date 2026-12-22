import test from 'node:test'
import assert from 'node:assert/strict'
import { editSharedVideo } from '../examples/files.mjs'
import wide from '../examples/files/wide.json' with { type: 'json' }
import vertical from '../examples/files/vertical.json' with { type: 'json' }
import media from '../docs/media-tools.json' with { type: 'json' }
import tools from '../docs/tools.json' with { type: 'json' }

test('video reference stays in sync with the full public snapshot', () => {
  assert.equal(media.length, 5)
  assert.deepEqual(media, tools.filter(t => t.name.startsWith('media_')))
  const pair = tools.find(t => t.name === 'phone_pair').inputSchema
  assert.deepEqual(pair.properties.scope.enum, ['video', 'document'])
  assert.deepEqual(pair.required, [])
})

test('the published edit plans match their source and exported lengths', () => {
  for (const [plan, length] of [[wide, 15000], [vertical, 12000]]) {
    let duration = 0
    for (const { startMs, endMs, crop } of plan.clips) {
      assert.ok(startMs >= 0 && endMs <= 20000 && endMs - startMs >= 250)
      if (crop) assert.ok(crop.x + crop.width <= 100 && crop.y + crop.height <= 100)
      duration += endMs - startMs
    }
    assert.equal(duration, length)
  }
})

test('a planner can inspect the footage and submit exactly its chosen cut', async () => {
  const calls = []
  const phone = {
    async call(name, args = {}) {
      calls.push([name, args])
      switch (name) {
        case 'media_info': return { request: 'Keep the reveal', source: { durationMs: 20000 } }
        case 'media_frames': return { images: ['intro', 'reveal'] }
        case 'media_audio': return { audio: 'sound' }
        case 'media_render': return { status: 'queued' }
        default: assert.fail(name)
      }
    }
  }
  const plan = { clips: [{ startMs: 10000, endMs: 15000 }], summary: 'Kept the reveal' }
  const result = await editSharedVideo(phone, async ({request, source, frames, audio}) => {
    assert.equal(request, 'Keep the reveal')
    assert.equal(source.durationMs, 20000)
    assert.deepEqual(await frames([500, 12000]), ['intro', 'reveal'])
    assert.equal(await audio(10000, 14500), 'sound')
    return plan
  })
  assert.equal(result.status, 'queued')
  assert.deepEqual(calls, [
    ['media_info', {}], ['media_frames', { timesMs: [500, 12000] }],
    ['media_audio', { startMs: 10000, endMs: 14500 }], ['media_render', plan]
  ])
})

test('declining the edit never submits a render', async () => {
  const phone = { async call(name) { assert.equal(name, 'media_info'); return {} } }
  assert.deepEqual(await editSharedVideo(phone, async () => null), { status: 'skipped' })
})
