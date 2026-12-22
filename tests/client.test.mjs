import test from 'node:test'
import assert from 'node:assert/strict'
import { Mobylah, endpoint, PhoneError } from '../src/client.mjs'
import tools from '../docs/tools.json' with { type: 'json' }

const sampleCode = ['ABCDE', '12345'].join('-')

function session(reply, version = '2025-11-25') {
  const requests = []
  const client = new Mobylah({ fetchImpl: async (url, init) => {
    const body = init.body && JSON.parse(init.body)
    requests.push({ url, init, body })
    const ok = (result, headers) => Response.json({ jsonrpc: '2.0', id: body.id, result }, { headers })
    if (body?.method === 'initialize') {
      return ok({ protocolVersion: version, capabilities: { tools: {} }, serverInfo: { name: 'fixture' } },
        { 'Mcp-Session-Id': 'test-session' })
    }
    if (init.method === 'DELETE') return new Response(null, { status: 204 })
    if (body.method === 'notifications/initialized') return new Response(null, { status: 202 })
    if (body.method === 'tools/list') return ok({ tools })
    if (body.params.name === 'phone_pair') return ok({ content: [{ type: 'text', text: 'Code ' + sampleCode + '.' }] })
    return reply(body, ok)
  } })
  return { client, requests }
}

test('connect, enumerate, pair, read, close and forget session headers', async () => {
  const { client, requests } = session((_, ok) => ok({ content: [{ type: 'text', text: '{"app":"Lights"}' }] }))
  await assert.rejects(client.tools(), /Connect first/)
  assert.equal((await client.connect()).name, 'fixture')
  await assert.rejects(client.connect(), /already/)
  const list = await client.tools()
  assert.equal(list.length, 44)
  for (const name of ['app_use', 'app_install_live', 'app_live_status', 'app_schedule', 'app_trigger', 'app_connect', 'app_worker', 'app_monitor', 'app_history', 'app_publish', 'app_scout', 'app_make', 'app_test', 'app_install', 'app_watch', 'app_watch_status', 'app_review_next', 'app_review_reply']) {
    assert.ok(list.some(t => t.name === name))
  }
  assert.ok(!list.some(t => t.name.startsWith('app_local_')))
  assert.equal(new Set(list.map(t => t.name)).size, list.length)
  assert.equal(await client.pair(), sampleCode)
  assert.equal((await client.call('phone_screen')).app, 'Lights')
  assert.equal(JSON.stringify(client), '{}')
  await client.close()
  await client.close()
  await assert.rejects(client.call('phone_screen'), /Connect first/)
  assert.deepEqual(requests.map(r => r.body?.method ?? r.init.method),
    ['initialize', 'notifications/initialized', 'tools/list', 'tools/call', 'tools/call', 'DELETE'])
  assert.equal(requests[1].body.id, undefined)
  assert.equal(requests[0].init.headers['Mcp-Session-Id'], undefined)
  for (const { url, init } of requests.slice(1)) {
    assert.equal(url, endpoint)
    assert.equal(init.redirect, 'error')
    assert.equal(init.credentials, 'omit')
    assert.equal(init.headers['Mcp-Session-Id'], 'test-session')
    assert.equal(init.headers['MCP-Protocol-Version'], '2025-11-25')
  }
})

test('incompatible protocol ends the session', async () => {
  const { client, requests } = session(null, 'unsupported')
  await assert.rejects(client.connect(), /Incompatible/)
  assert.equal(requests.at(-1).init.method, 'DELETE')
})

test('one call at a time', async () => {
  const slow = Promise.withResolvers()
  const { client } = session(async (_, ok) => {
    await slow.promise
    return ok({ content: [{ type: 'text', text: '{}' }] })
  })
  await client.connect()
  const pending = client.call('phone_screen')
  await assert.rejects(client.call('phone_screen'), /previous/)
  slow.resolve()
  await pending
  await client.close()
})

for (const [name, reply, reason] of [
  ['scoped Live App', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Outside this Live App selection. private-data' }] }), /selected access/],
  ['read-only Live App', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Outside this Live App permission.' }] }), /selected access/],
  ['watch budget', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Background capacity reached. private-data' }] }), /budget/],
  ['active watch', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Stop the existing automation for this app first.' }] }), /active automation/],
  ['invalid interval', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Choose 5 minutes to 7 days with room for a second check.' }] }), /second check/],
  ['watch update', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Review the latest Live App result.' }] }), /app_live_status/],
  ['push device', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Enable notifications on this phone before starting a push watch.' }] }), /notify/],
  ['owner control', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'The owner has control.' }] }), /took control/],
  ['approval required', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Waiting for approval.' }] }), /Approve/],
  ['stale screen', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'Screen changed.' }] }), /changed/],
  ['untrusted error text', (_, ok) => ok({ isError: true, content: [{ type: 'text', text: 'private-data' }] }), /action failed/],
  ['timeout', () => { throw new Error('private-data') }, /interrupted/],
  ['wrong response id', () => Response.json({ jsonrpc: '2.0', result: {}, id: -1 }), /Invalid MCP/],
  ['expired session', () => new Response(null, { status: 404 }), /Pair again/],
  ['rate limit', () => new Response(null, { status: 429 }), /Rate limited/],
  ['malformed text', (_, ok) => ok({ content: [{ type: 'text', text: 'private-data' }] }), /Invalid tool/],
]) {
  test(name + ' stops the call without a second tap', async () => {
    const { client, requests } = session(reply)
    await client.connect()
    await assert.rejects(client.call('phone_tap', { control: 'v3' }), error => {
      assert.ok(error instanceof PhoneError)
      assert.match(error.message, reason)
      assert.doesNotMatch(error.message, /private-data/)
      return true
    })
    assert.equal(requests.filter(r => r.body?.method === 'tools/call').length, 1)
    await client.close()
  })
}

test('Lens returns image blocks without pairing and preserves the bound client', async () => {
  const { client } = session((body, ok) => {
    const opening = body.params.name === 'lens_open'
    return ok({ content: [
      { type: 'text', text: JSON.stringify({ status: opening ? 'waiting' : 'received' }) },
      { type: 'image', mimeType: opening ? 'image/png' : 'image/jpeg', data: 'YWJj' }
    ] })
  })
  await client.connect()
  assert.equal((await client.call('lens_open')).image.mimeType, 'image/png')
  assert.equal((await client.call('lens_read')).image.mimeType, 'image/jpeg')
  await client.close()
})

test('Lens rejects a claimed photo with no image', async () => {
  const { client } = session((_, ok) => ok({ content: [{ type: 'text', text: '{"status":"received"}' }] }))
  await client.connect()
  await assert.rejects(client.call('lens_read'), /Invalid tool output/)
  await client.close()
})

test('a document code explicitly requests a Files document grant', async () => {
  const { client, requests } = session(() => assert.fail())
  await client.connect()
  assert.equal(await client.pair({ scope: 'document' }), sampleCode)
  assert.deepEqual(requests.at(-1).body.params.arguments, { scope: 'document' })
  await client.close()
})

test('pair only the selected video and reject unknown scopes before sending', async () => {
  const { client, requests } = session(() => assert.fail())
  await client.connect()
  const n = requests.length
  await assert.rejects(client.pair({ scope: 'files' }), PhoneError)
  assert.equal(requests.length, n)
  assert.equal(await client.pair({ scope: 'video' }), sampleCode)
  assert.deepEqual(requests.at(-1).body.params.arguments, { scope: 'video' })
  await client.close()
})

test('Read all video frames in order and return WAV audio separately', async () => {
  const img = data => ({ type: 'image', mimeType: 'image/jpeg', data })
  const wave = { type: 'audio', mimeType: 'audio/wav', data: 'UklGRg==' }
  const {client} = session((body, ok) => {
    const frames = body.params.name === 'media_frames'
    const details = frames ? { timesMs: [200, 800] } : { startMs: 0, endMs: 900 }
    return ok({content: [{type: 'text', text: JSON.stringify(details)}, ...(frames ? [img('YWJj'),img('ZGVm')] : [wave])]})
  })
  await client.connect()
  const r = await client.call('media_frames', { timesMs: [200, 800] })
  assert.deepEqual(r.images.map(i => i.data), ['YWJj','ZGVm'])
  const a = await client.call('media_audio', { startMs: 0, endMs: 900 })
  assert.deepEqual(a.audio, wave)
  await assert.rejects(client.call('media_frames',{ timesMs: [800, 200] }), PhoneError)
  await assert.rejects(client.call('media_audio',{ startMs: 10, endMs: 900 }), PhoneError)
  await client.close()
})

test('An unexpected attachment cannot be mistaken for a requested video frame', async () => {
  for (const wrong of [[],[{type:'image',mimeType:'image/png',data:'AAAA'}],[{type:'image',mimeType:'image/jpeg',data:'?'}]]) {
    const {client} = session((_, ok) => ok({content:[{type:'text',text:'{"timesMs":[42]}'},...wrong]}))
    await client.connect()
    await assert.rejects(client.call('media_frames',{timesMs:[42]}), PhoneError)
    await client.close()
  }
})
