import { randomUUID } from 'node:crypto'
import { PhoneError } from '../src/client.mjs'

export const draft = Object.freeze({ title: 'Deep Blue', seats: 32, minimum: '750' })

function verify(result) {
  const d = result?.draft
  if (result?.status !== 'completed' || result.visibility !== 'private' || result.published !== false ||
      result.network !== 'Robinhood Chain' || !result.draftId || d?.title !== draft.title ||
      d.seats !== draft.seats || d.minimum !== draft.minimum || d.token || d.block) {
    throw new PhoneError('Unexpected draft. Check Passes before starting another request.')
  }
}

// The owner decides on the phone. Waiting in the terminal cannot grant access.
// The installation request already carries the draft, so never create it twice.
export async function previewPass(client, waitForOwner) {
  const appId = 'mobylah.passes'
  const { apps } = await client.call('store_search', { query: 'Private beta for token holders' })
  if (!apps?.some(app => app.appId === appId)) throw new PhoneError('Passes is unavailable.')
  const app = await client.call('store_describe', { appId })
  if (app.appId !== appId || app.version !== '1.0.0' || app.price !== 'Free' ||
      !app.actions?.includes('campaign.preview')) {
    throw new PhoneError('The Passes manifest changed. Review it before continuing.')
  }
  const ref = { appId, version: app.version }
  const request = await client.call('store_request_install', { ...ref, requestKey: randomUUID(), draft })
  if (!request?.id || request.status !== 'pending') throw new PhoneError('Expected an owner review.')
  await waitForOwner()
  const saved = await client.call('app_result', { id: request.id })
  if (['pending', 'denied', 'expired', 'revoked', 'removed'].includes(saved.status)) {
    throw new PhoneError('Request status is ' + saved.status + '. No further action taken.')
  }
  verify(saved)
  const preview = await client.call('app_run', {
    ...ref, action: 'campaign.preview', draftId: saved.draftId, requestKey: randomUUID(),
  })
  verify(preview)
  if (preview.draftId !== saved.draftId || !preview.preview) throw new PhoneError('Preview did not match.')
  return preview
}
