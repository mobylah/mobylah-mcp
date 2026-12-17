import { randomUUID } from 'node:crypto'
import { PhoneError } from '../src/client.mjs'

export const task = Object.freeze({
  url: 'https://docs.python.org/3/',
  goal: 'Find how to install Python packages using pip',
  evidence: 'pip install',
  recheckMinutes: 3,
})

// Only the owner can consent on My phone. Each consent covers exactly this
// task. The caller may close the connection once the task ID is confirmed.
export async function checkBack(client, waitForOwner) {
  const appId = 'mobylah.browser'
  const { apps } = await client.call('store_search', { query: 'Recheck a public website' })
  if (!apps?.some(app => app.appId === appId)) throw new PhoneError('Agent Browser is unavailable.')
  const app = await client.call('store_describe', { appId })
  if (app.appId !== appId || app.version !== '1.0.0' || app.price !== 'Free' ||
      app.actions?.length !== 1 || app.actions[0] !== 'browser.watch') {
    throw new PhoneError('Unexpected browser capabilities. Review them on My phone.')
  }
  const request = await client.call('store_request_install', {
    appId, version: app.version, job: task, requestKey: randomUUID(),
  })
  if (request.status !== 'pending' || !request.id) throw new PhoneError('Expected a pending review.')
  await waitForOwner()
  const result = await client.call('app_result', { id: request.id })
  if (['pending', 'denied', 'expired', 'revoked', 'removed', 'cancelled', 'failed', 'inconclusive'].includes(result.status)) {
    throw new PhoneError('Task status is ' + result.status + '. Check My phone before continuing.')
  }
  if (result.appId !== appId || result.id !== request.id || !result.taskId ||
      !['queued', 'running', 'waiting', 'completed'].includes(result.status) ||
      Object.keys(task).some(k => result.job?.[k] !== task[k])) {
    throw new PhoneError('Unexpected receipt. Inspect the phone before starting any other task.')
  }
  // Never print page content, pairing metadata, credentials or browser IDs.
  return { status: result.status }
}
