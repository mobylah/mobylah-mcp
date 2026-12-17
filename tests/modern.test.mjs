import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Mobylah, modern } from '../src/client.mjs'

const handle = 'mp_bound_' + 'x'.repeat(43)
const binding = 'com.mobylah/connection'
const prefix = 'io.modelcontextprotocol/'

function fixture(options = {}) {
  const sent = []
  const client = new Mobylah({ protocolVersion: modern, fetchImpl: async (_, init) => {
    const { id, method, params } = JSON.parse(init.body)
    sent.push({ method, params, headers: init.headers })
    const reply = result => Response.json({ jsonrpc: '2.0', id, result: { resultType: 'complete', ...result } })
    if (method === 'server/discover') return reply({ supportedVersions: [modern], capabilities: { tools: {} },
      _meta: { [prefix + 'serverInfo']: { name: 'fixture' } } })
    if (method === 'tools/list') return reply({ tools: [{ name: 'phone_pair' }] })
    if (params.name === 'phone_pair' && !params.arguments.disconnect) {
      return reply({ content: [{ type: 'text', text: 'ABCDE-12345' }],
        _meta: options.missing ? {} : { [binding]: handle } })
    }
    return reply({ content: [{ type: 'text', text: '{"screen":"home"}' }] })
  } })
  return { client, sent }
}

test('per-request metadata stays out of the tool arguments and is discarded on close', async () => {
  const { client, sent } = fixture()
  assert.equal((await client.connect()).name, 'fixture')
  await client.tools()
  await client.pair()
  assert.deepEqual(await client.call('phone_screen'), { screen: 'home' })
  await client.close()
  assert.equal(sent.at(-1).params.arguments.disconnect, true)
  await client.connect()
  assert.equal(sent.at(-1).params._meta[binding], undefined)
  await client.close()
  assert.equal(sent.length, 6)
  for (const [i, { method, headers, params }] of sent.entries()) {
    assert.equal(headers['Mcp-Method'], method)
    assert.equal(headers['MCP-Protocol-Version'], modern)
    assert.equal(headers['Mcp-Session-Id'], undefined)
    assert.equal(headers['Mcp-Name'], params.name)
    assert.equal(params._meta[prefix + 'protocolVersion'], modern)
    assert.deepEqual(params._meta[prefix + 'clientCapabilities'], {})
    assert.equal(params._meta[binding], [3, 4].includes(i) ? handle : undefined)
    assert.ok(!JSON.stringify(params.arguments ?? {}).includes(handle))
  }
})

test('a pairing response without a binding must not expose a useless code', async () => {
  const { client } = fixture({ missing: true })
  await client.connect()
  await assert.rejects(client.pair(), /Missing pairing metadata/)
  await client.close()
  assert.throws(() => new Mobylah({ protocolVersion: 'invalid' }), /Unsupported/)
})
