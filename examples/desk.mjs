import { randomUUID } from 'node:crypto'
import { PhoneError } from '../src/client.mjs'

// One visit in one minute, scoped to a first-party test inbox. The agent
// never accepts cookies, user credentials, free-form messages or a URL.
export const deskPlan = Object.freeze({
  workspace: 'studio', pick: 'urgent', delayMinutes: 1, repeatMinutes: 0,
})

export async function scheduleDesk(client, waitForOwner) {
  const appId = 'mobylah.desk'
  const { apps } = await client.call('store_search', { query: 'Draft a reply to an urgent inbox request' })
  if (!apps?.some(app => app.appId === appId)) throw new PhoneError('Desk is unavailable on this phone.')
  const app = await client.call('store_describe', { appId })
  if (app.appId !== appId || app.version !== '1.0.0' || app.price !== 'Free' ||
      app.actions?.length !== 1 || app.actions[0] !== 'desk.draft') {
    throw new PhoneError('Unexpected Desk permissions. Check My phone.')
  }
  const request = await client.call('store_request_install', {
    appId, version: app.version, desk: deskPlan, requestKey: randomUUID(),
  })
  if (request.status !== 'pending' || typeof request.id !== 'string' || !request.id) {
    throw new PhoneError('Expected a pending review. Check My phone before trying again.')
  }
  await waitForOwner()
  const receipt = await client.call('app_result', { id: request.id })
  if (['pending', 'denied', 'expired', 'revoked', 'removed', 'cancelled', 'failed'].includes(receipt.status)) {
    throw new PhoneError('Schedule status is ' + receipt.status + '. Check Desk before continuing.')
  }
  if (receipt.id !== request.id || receipt.appId !== appId || !receipt.taskId || receipt.sent !== false ||
      !['queued', 'running', 'completed'].includes(receipt.status) ||
      ![0, 1].includes(receipt.visitCount) || ![0, 1].includes(receipt.draftCount) ||
      receipt.draftCount > receipt.visitCount ||
      (receipt.status === 'queued' && !Number.isSafeInteger(receipt.next))) {
    throw new PhoneError('Unexpected receipt. Inspect Desk before scheduling another visit.')
  }
  return { status: receipt.status, next: receipt.status === 'queued' ? receipt.next : null }
}
