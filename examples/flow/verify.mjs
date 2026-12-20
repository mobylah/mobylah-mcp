// Read-only cross-check for recorded Flow trades. The assertions below
// are specific to these transaction paths and do not classify arbitrary swaps.
import assert from 'node:assert/strict'
import events from './events.json' with { type: 'json' }
import { checkEvent } from '../pulse/verify.mjs'

async function rpc(method, params = []) {
  const res = await fetch('https://rpc.mainnet.chain.robinhood.com', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    redirect: 'error', signal: AbortSignal.timeout(15_000)
  })
  if (!res.ok) throw Error('Robinhood Chain RPC returned HTTP ' + res.status)
  const data = await res.json()
  if (data.error || !data.result) throw Error('No RPC result for ' + method)
  return data.result
}

export async function verify(records = events) {
  assert.equal(Number(await rpc('eth_chainId')), 4663)
  for (const event of records) {
    const hash = event.id.split(':')[0]
    const tx = await rpc('eth_getTransactionByHash', [hash])
    const receipt = await rpc('eth_getTransactionReceipt', [hash])
    const block = await rpc('eth_getBlockByNumber', [receipt.blockNumber, false])
    assert.equal(block.hash, receipt.blockHash)
    assert.equal(Number(block.timestamp) * 1000, Date.parse(event.time))
    assert.ok(block.transactions.includes(hash))
    checkEvent(event, tx, receipt)
    console.log('Verified', event.kind, event.basis ?? 'direct', 'https://robin.etherscan.io/tx/' + hash)
  }
}

if (import.meta.main) verify().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
