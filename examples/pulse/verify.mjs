// Read-only cross-check for the recorded Pulse and Flow examples. The assertions below
// are specific to these transaction paths and do not classify arbitrary swaps.
import assert from 'node:assert/strict'
import events from './events.json' with { type: 'json' }
import { contract } from './run.mjs'

const manager = '0x8366a39cc670b4001a1121b8f6a443a643e40951'
const pool = '0x53ed3d1db62e27369b9bbb5de73d724413d01f649b5fda64ea201aceb6f89081'
const swap = '0x40e9cecb9f5f1f1c5b9c97dec2917b7ee92e57ba5563708daca94dd84ad7112f'
const transfer = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const payout = '0x8619026a40d38bedb4002fe511cea4bc4a9b336710efe8f21a61869a7ee0f02a'
const topic = a => '0x' + a.slice(2).padStart(64, '0')
const word = (data, i) => BigInt('0x' + data.slice(2 + i * 64, 66 + i * 64))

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

// The Store sale settled through an ERC-4337 EntryPoint. Verify the
// successful operation separately from the address sending the outer tx.
// The receipt proves the pool amount. It does not prove a net payout.
export function checkSender(event, tx, logs) {
  if (event.sender === undefined) {
    assert.equal(tx.from, event.wallet)
    return
  }
  assert.equal(tx.from, event.sender)
  assert.equal(tx.to, event.router)
  if (tx.from === event.wallet) return
  assert.equal(event.kind, 'sell')
  assert.equal(event.basis, 'pool')
  assert.equal(tx.to, '0x4337084d9e255ff0702461cf8895ce9e3b5ff108')
  assert.equal(BigInt(tx.value), 0n)
  const operation = '0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f'
  const operations = logs.filter(l => l.address === tx.to && l.topics[0] === operation)
  assert.equal(operations.length, 1)
  const [op] = operations
  assert.equal(op.topics[2], topic(event.wallet))
  assert.ok(Number(op.logIndex) > Number(event.id.split(':')[1]))
  assert.equal(word(op.data, 1), 1n)
}

export function checkEvent(event, tx, receipt) {
  const [hash, index] = event.id.split(':')
  assert.equal(tx.hash, hash)
  assert.equal(receipt.transactionHash, hash)
  assert.equal(receipt.status, '0x1')
  assert.equal(receipt.blockHash, tx.blockHash)
  assert.equal(Number(receipt.blockNumber), event.block)
  const logs = receipt.logs.filter(l => !l.removed && l.transactionHash === hash)
  const moves = logs.filter(l => l.address === contract && l.topics[0] === transfer)
  const movement = moves.find(l => Number(l.logIndex) === Number(index))
  assert.deepEqual(movement?.topics, [transfer, topic(event.from), topic(event.to)])
  assert.equal(BigInt(movement.data), BigInt(event.amount))
  const swaps = logs.filter(l => l.address === manager && l.topics[0] === swap)
  if (event.kind === 'transfer') {
    assert.equal(swaps.length, 0)
    assert.equal(moves.length, 1)
    assert.equal(tx.to, contract)
    assert.equal(tx.from, event.from)
    assert.equal(tx.input.slice(0, 10), '0xa9059cbb')
    assert.equal(BigInt(tx.value), 0n)
    return
  }
  assert.equal(swaps.length, 1)
  assert.equal(swaps[0].topics[1], pool)
  const ethDelta = BigInt.asIntN(256, word(swaps[0].data, 0))
  const tokenDelta = BigInt.asIntN(256, word(swaps[0].data, 1))
  assert.equal(receipt.from, tx.from)
  assert.equal(receipt.to, tx.to)
  checkSender(event, tx, logs)
  const buy = event.kind === 'buy'
  assert.equal(tokenDelta, BigInt(event.amount) * (buy ? 1n : -1n))
  assert.equal(ethDelta, BigInt(event.poolWei) * (buy ? -1n : 1n))
  if (buy) {
    assert.equal(event.to, event.wallet)
    assert.equal(event.basis, 'input')
    assert.equal(BigInt(event.wei), BigInt(tx.value))
    assert.ok(moves.some(l => l.topics[1] === topic(manager) &&
      l.topics[2] === topic(event.from) && BigInt(l.data) === tokenDelta))
    return
  }
  assert.equal(event.kind, 'sell')
  assert.equal(event.from, event.wallet)
  assert.equal(event.to, manager)
  if (event.basis === 'pool') {
    assert.equal(BigInt(event.wei), ethDelta)
    return
  }
  assert.equal(event.basis, 'output')
  assert.equal(tx.to, '0x65050a9b7e5075a2ba5ced7b1b64ee66262c40dc')
  const settlement = logs.find(l => l.address === tx.to && l.topics[0] === payout)
  assert.deepEqual(settlement?.topics, [payout, topic(event.wallet), topic(event.wallet), topic('0x0')])
  assert.equal(word(settlement.data, 0), BigInt(event.amount))
  assert.equal(word(settlement.data, 1), BigInt(event.wei))
}

async function main() {
  assert.equal(Number(await rpc('eth_chainId')), 4663)
  for (const event of events) {
    const hash = event.id.split(':')[0]
    const tx = await rpc('eth_getTransactionByHash', [hash])
    const receipt = await rpc('eth_getTransactionReceipt', [hash])
    checkEvent(event, tx, receipt)
    console.log('Verified', event.kind, event.basis ?? 'direct', 'https://robin.etherscan.io/tx/' + hash)
  }
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
