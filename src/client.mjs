// The public Mobylah phone uses JSON responses over Streamable HTTP.
// This client implements that subset. It never reconnects or retries a write.
export const endpoint = 'https://mobylah.com/phone/mcp'
const protocol = '2025-11-25'
export const modern = '2026-07-28'
const namespace = 'io.modelcontextprotocol/'
const binding = 'com.mobylah/connection'

export class PhoneError extends Error {}

// Only surface known, actionable errors. A server response may contain phone data.
function toolError(text) {
  if (/Outside this Live App (selection|permission)/.test(text)) return 'This pairing does not allow that Live App or action. Check apps_list and respect the selected access.'
  if (/Choose a filter for this source/.test(text)) return 'Use show or ask for Hacker News, stable or prerelease for npm, or all for either source.'
  if (/File access ended|Pair this client with a video/.test(text)) return 'Pair the selected video in My phone → Files.'
  if (/already submitted|export is not ready/i.test(text)) return 'Check media_status before requesting another edit.'
  if (/No frame at that time/.test(text)) return 'Request a frame slightly earlier in the clip.'
  if (/The video has no audio|no audio track/i.test(text)) return 'This video has no audio track.'
  if (/Waiting for (owner )?approval/.test(text)) return 'Approve the code in the phone first.'
  if (/owner has control|Control changed/.test(text)) return 'The owner took control. Stop and check the phone.'
  if (/Screen changed|current phone screen/.test(text)) return 'The screen changed. Read it again before acting.'
  if (/Sign in to this workspace/.test(text)) return 'Sign in to the requested workspace in My phone → Desk first.'
  if (/or Live Apps access/i.test(text)) return 'Pair My phone with Store and Use Live Apps, or Build private apps to create a tool.'
  if (/Approve Build private apps/i.test(text)) return 'Creating or publishing an app requires Build private apps.'
  if (/Version changed|App changed\. Review/i.test(text)) return 'Refresh store_describe and review the new version.'
  if (/allow private app creation|private app access/i.test(text)) return 'Pair My phone again with Store and Build private apps enabled.'
  if (/Scheduled runs pending|Finish or stop the current schedule/.test(text)) return 'Open the app’s Queue. Wait for it to finish or stop the schedule first.'
  if (/Schedule all runs|Choose a delay and interval/.test(text)) return 'Use at least 10 seconds between runs and fit the schedule within 24 hours.'
  if (/Use 1–8 inputs/.test(text)) return 'Send up to 8 batches and 18 KB in total.'
  if (/Each batch must contain/.test(text)) return 'Each batch must include exactly the app input fields. Omit liveState, saveReport and expectedRun in batches.'
  if (/Choose 5 minutes to 7 days/.test(text)) return 'Allow a second check. Use an interval of at least 5 minutes for watches longer than 10 minutes.'
  if (/Stop the existing automation|Stop the API connection/.test(text)) return 'Review the active automation in the app before starting another one.'
  if (/Enable notifications on this phone/.test(text)) return 'Approve push on the device or propose an in-app watch with notify set to false.'
  if (/Background capacity reached/.test(text)) return 'The background check budget is full. Try again in an hour.'
  if (/Review the latest Live App result/.test(text)) return 'Read app_live_status to refresh the run number before a new request.'
  if (/short public topic/.test(text)) return 'Choose a public topic for npm or Hacker News. Omit URLs and credentials.'
  if (/Wait for the previous action|Request expired|Inspect the screen before continuing/.test(text)) return 'Check the phone and app_live_status before retrying. A previous action may still be pending.'
  if (/Live App not installed/.test(text)) return 'Install the Live App on the paired phone.'
  if (/Read app_live_status|changed during the run/i.test(text)) return 'State changed. Read app_live_status and reconcile before continuing.'
  if (/500,000/.test(text)) return 'The publishing wallet needs 500,000 MOBYLAH.'
  if (/expectedRun/.test(text)) return 'Use the current run number from apps_list.'
  if (/Name already in use/.test(text)) return 'Check the installed apps before creating another tool.'
  if (/library changed/i.test(text)) return 'Run app_scout again to refresh the available tools.'
  if (/enable Store/.test(text)) return 'Enable Store in My phone and pair again.'
  if (/Reopen the phone tab/.test(text)) return 'Keep the paired tab open.'
  return 'Phone action failed. Inspect the phone before trying again.'
}

export class Mobylah {
  #fetch
  #session
  #modern
  #nextId = 0
  #busy = false
  #active = false

  constructor({ fetchImpl = globalThis.fetch, protocolVersion = protocol } = {}) {
    if (![protocol, modern].includes(protocolVersion)) throw new PhoneError('Unsupported MCP protocol.')
    this.#modern = protocolVersion === modern
    this.#fetch = fetchImpl
  }

  async #request(method, body) {
    const headers = { Accept: 'application/json, text/event-stream' }
    if (body) headers['Content-Type'] = 'application/json'
    if (this.#modern) {
      headers['MCP-Protocol-Version'] = modern
      headers['Mcp-Method'] = body.method
      if (body.method === 'tools/call') headers['Mcp-Name'] = body.params.name
      body.params._meta = {
        [namespace + 'clientCapabilities']: {},
        [namespace + 'protocolVersion']: modern,
        ...(this.#session ? { [binding]: this.#session } : {}),
      }
    } else if (this.#session) {
      headers['Mcp-Session-Id'] = this.#session
      headers['MCP-Protocol-Version'] = protocol
    }
    let response
    try {
      response = await this.#fetch(endpoint, {
        method, headers, body: body ? JSON.stringify(body) : undefined,
        redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(20_000),
      })
    } catch {
      throw new PhoneError('Connection interrupted. Check the phone before repeating any action.')
    }
    if (response.status === 404) throw new PhoneError('Phone session unavailable. Pair again.')
    if (response.status === 429) throw new PhoneError('Rate limited. Wait before starting a new session.')
    if (!response.ok) throw new PhoneError('Phone returned HTTP ' + response.status + '. Check the phone.')
    return response
  }

  async #rpc(method, params) {
    if (this.#busy) throw new PhoneError('Wait for the previous call.')
    this.#busy = true
    try {
      const id = ++this.#nextId
      const response = await this.#request('POST', { jsonrpc: '2.0', id, method, params })
      if (method === 'initialize') {
        const session = response.headers.get('Mcp-Session-Id')
        if (!session) throw new PhoneError('Missing MCP session.')
        this.#session = session
      }
      const data = await response.json().catch(() => null)
      if (data?.jsonrpc !== '2.0' || data.id !== id || data.error || !data.result) {
        throw new PhoneError('Invalid MCP reply. Check the phone before continuing.')
      }
      if (this.#modern) {
        if (data.result.resultType !== 'complete') throw new PhoneError('Expected a completed response.')
        if (['phone_pair', 'lens_open'].includes(params.name) && !params.arguments.disconnect && !data.result.isError && !this.#session) {
          const handle = data.result._meta?.[binding]
          if (typeof handle !== 'string' || !/^mp_bound_[A-Za-z0-9_-]{43}$/.test(handle)) {
            throw new PhoneError('Missing pairing metadata.')
          }
          this.#session = handle
        }
      }
      return data.result
    } finally {
      this.#busy = false
    }
  }

  async connect() {
    if (this.#busy || this.#session || this.#active) throw new PhoneError('This client already has a session.')
    try {
      if (this.#modern) {
        const info = await this.#rpc('server/discover', {})
        if (!info.supportedVersions?.includes(modern) || !info.capabilities?.tools) {
          throw new PhoneError('Incompatible phone server.')
        }
        this.#active = true
        return info._meta?.[namespace + 'serverInfo']
      }
      const info = await this.#rpc('initialize', {
        protocolVersion: protocol,
        capabilities: {},
        clientInfo: { name: 'mobylah-mcp', version: '0.1.0' },
      })
      if (info.protocolVersion !== protocol || !info.capabilities?.tools) {
        throw new PhoneError('Incompatible phone server.')
      }
      const ack = await this.#request('POST', { jsonrpc: '2.0', method: 'notifications/initialized' })
      if (ack.status !== 202) throw new PhoneError('Initialization was not acknowledged.')
      this.#active = true
      return info.serverInfo
    } catch (error) {
      await this.close().catch(() => {})
      throw error
    }
  }

  async tools() {
    if (!this.#active) throw new PhoneError('Connect first.')
    const { tools } = await this.#rpc('tools/list', {})
    if (!Array.isArray(tools)) throw new PhoneError('Invalid tool list.')
    return tools
  }

  async #content(name, args) {
    if (!this.#active) throw new PhoneError('Connect first.')
    const result = await this.#rpc('tools/call', { name, arguments: args })
    const [part] = result.content ?? []
    if (part?.type !== 'text' || typeof part.text !== 'string') throw new PhoneError('Missing tool result.')
    if (result.isError) throw new PhoneError(toolError(part.text))
    return result.content
  }

  async pair({ scope } = {}) {
    if (scope !== undefined && scope !== 'video' && scope !== 'document') throw new PhoneError('Unsupported pairing scope.')
    const [{ text: offer }] = await this.#content('phone_pair', scope ? {scope} : {})
    const code = offer.match(/\b[A-F0-9]{5}-[A-F0-9]{5}\b/)?.[0]
    if (!code) throw new PhoneError('No new code. Check whether this phone is already paired.')
    return code
  }

  async call(name, args = {}) {
    if (name === 'phone_pair') throw new PhoneError('Use pair() for the one-time code.')
    const [{ text }, ...media] = await this.#content(name, args)
    const [image] = media
    try {
      const data = JSON.parse(text)
      if (name === 'media_frames' || name === 'media_audio') {
        const frames = name === 'media_frames'
        const expected = frames ? args.timesMs?.length : 1
        if (frames && JSON.stringify(data.timesMs) !== JSON.stringify(args.timesMs)) throw new Error('Unordered media response')
        if (!frames && (data.startMs !== args.startMs || data.endMs !== args.endMs)) throw new Error('Wrong audio range')
        if (!expected || expected > 8 || media.length !== expected || media.some(part =>
          part?.type !== (frames ? 'image' : 'audio') || part.mimeType !== (frames ? 'image/jpeg' : 'audio/wav') ||
          typeof part.data !== 'string' || !part.data || part.data.length > 810000 || part.data.length % 4 || /[^A-Za-z0-9+/=]/.test(part.data))) throw new Error('Incomplete media response')
        return frames ? { ...data, images: media } : { ...data, audio: media[0] }
      }
      if (name === 'lens_open' || (name === 'lens_read' && data.status === 'received')) {
        const expected = name === 'lens_open' ? 'image/png' : 'image/jpeg'
        if (image?.type !== 'image' || image.mimeType !== expected || typeof image.data !== 'string' ||
            !image.data || image.data.length > 800000) throw new Error('Missing image')
        return { ...data, image }
      }
      return data
    } catch {
      throw new PhoneError('Invalid tool output. Inspect the phone before continuing.')
    }
  }

  async close() {
    if (this.#busy) throw new PhoneError('Wait for the previous call.')
    this.#active = false
    if (!this.#session) return
    try {
      if (this.#modern) {
        const result = await this.#rpc('tools/call', { name: 'phone_pair', arguments: { disconnect: true } })
        if (result.isError) throw new PhoneError('Check the pairing on your phone.')
      } else {
        await this.#request('DELETE')
      }
    } finally {
      this.#session = undefined
    }
  }
}
