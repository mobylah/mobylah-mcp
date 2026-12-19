import { requireInput as check, validateName, digest } from './project.mjs'
import { jobPattern } from './github.mjs'

// The agent controls this outbound connection. The website never sends tool calls.
export function viewer({
  cloud = false,
  repo,
  remote,
  request = fetch,
  streamKey = () => undefined,
  origin = process.env.MOBYLAH_BUILDER_ORIGIN || 'https://mobylah.com',
}) {
  let session
  const stop = (s) => {
    clearTimeout(s?.timer)
    if (session === s) session = null
  }
  async function send(data, s) {
    check(
      origin === 'https://mobylah.com' || /^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}$/.test(origin),
      'Invalid build viewer origin.',
    )
    const response = await request(origin + '/build/channel', {
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      signal: AbortSignal.timeout(data.screens?.length ? 30000 : 9000),
      headers: { 'Content-Type': 'application/json', ...(s ? { 'X-Mobylah-View': s.writer } : {}) },
      body: JSON.stringify(data),
    })
    if (response.status === 410 && s) {
      if (cloud && s.job) remote.stop(s.job)
      stop(s)
    }
    check(
      response.ok,
      response.status === 410
        ? 'Viewer code expired or already used. Get a new one.'
        : 'Check the viewer, repo and app name and retry.',
    )
    return response.json()
  }
  function schedule(s, delay = cloud ? 1700 : 25000) {
    clearTimeout(s.timer)
    if (s !== session || !s.job || s.done) return
    s.timer = setTimeout(async () => {
      if (s !== session || s.done) return
      if (Date.now() >= s.expires) return stop(s)
      const serial = s.serial
      try {
        const result = await remote.report(s.job)
        if (serial === s.serial && s === session && !s.done) await publish(s, result)
      } catch {
        /* A subsequent poll or manual report can recover from a temporary failure. */
      }
      schedule(s)
    }, delay)
    s.timer.unref()
  }
  async function update(s, data) {
    if (s !== session || Date.now() >= s.expires) return stop(s)
    const serial = ++s.serial
    const payload = { ...s.local, ...data }
    // Keep in-flight requests ordered, including manual refreshes during a background poll.
    const next = s.upload.then(async () => {
      if (s !== session || s.done || serial !== s.serial) return
      const signature = digest(JSON.stringify(payload))
      const reply = await send(s.sent === signature ? { heartbeat: true } : payload, s)
      if (cloud && s.job && reply.finish) remote.stop(s.job)
      s.sent = signature
      // The site revokes the writer when it accepts the final report. Mark it
      // complete before the next queued update runs, even for a manual refresh.
      if (['passed', 'failed', 'expired'].includes(data.state)) {
        s.done = true
        clearTimeout(s.timer)
      }
    })
    s.upload = next.catch(() => {})
    await next
  }
  async function publish(s, result) {
    if (s !== session || result.job !== s.job || s.done) return
    const d = result.details || {}
    const compiled = !!(d.compiled || result.compiled),
      launched = !!(d.launched || result.launched)
    const state =
      result.state === 'in_progress'
        ? launched
          ? 'testing'
          : compiled
            ? 'starting'
            : 'compiling'
        : result.state === 'no_report'
          ? 'expired'
          : ['passed', 'failed'].includes(result.state)
            ? result.state
            : 'queued'
    const run = /\/actions\/runs\/(\d+)$/.exec(result.url || '')?.[1]
    const screens = (d.screens || []).map(({ id, test, step, jpeg }) => ({ id, test, step, jpeg }))
    const tests = d.tests || []
    const ticket = result.streamFingerprint ? streamKey(s.job) : undefined
    await update(s, {
      ...(ticket ? { live: { ticket, fingerprint: result.streamFingerprint } } : {}),
      state: cloud && result.phase ? result.phase : state,
      ...(cloud ? { envelope: result.envelope, until: result.until } : {}),
      job: s.job,
      run,
      compiled,
      launched,
      active: result.active || d.active || 0,
      tests,
      screens,
      passed: d.passed || 0,
      device: d.device || '',
      runtime: d.runtime || '',
    })
  }
  return {
    key(name) {
      return this.canBroadcast(name) ? session.key : undefined
    },
    canBroadcast(name) {
      return (
        !!session && !session.job && !session.done && session.name === name && Date.now() < session.expires
      )
    },
    async connect({ code, name, job, screenKey }) {
      validateName(name)
      check(/^MB-[a-zA-Z0-9_-]{24}$/.test(code), 'Copy a new code from the Build an App page.')
      check(
        !job || (jobPattern.test(job) && job.startsWith('ios/' + name.toLowerCase() + '-')),
        'This job belongs to another app.',
      )
      check(
        !session || session.done || Date.now() >= session.expires,
        'Call ios_disconnect before pairing another viewer.',
      )
      check(
        cloud ? /^[a-zA-Z0-9_-]{43}$/.test(screenKey || '') : !screenKey,
        'Choose the same provider on the site and in MCP.',
      )
      await remote.owner()
      const { writer, expires } = await send({ name, repo, code, ...(cloud ? { provider: 'limrun' } : {}) })
      check(
        /^post_[A-Za-z0-9_-]{43}$/.test(writer) && Number.isSafeInteger(expires),
        'Invalid viewer response.',
      )
      stop(session)
      const s = (session = {
        key: screenKey,
        writer,
        expires,
        name,
        job,
        local: {},
        serial: 0,
        upload: Promise.resolve(),
      })
      if (job) schedule(s, 250)
      return {
        connected: true,
        repo,
        name,
        job,
        expires,
        notice: cloud
          ? 'This tab receives the personal simulator and test screenshots. No publication.'
          : 'This tab receives progress, live simulator video when available and public checkpoints. Approval to publish is still required.',
      }
    },
    async disconnect() {
      const s = session
      if (s) {
        if (cloud && s.job) remote.stop(s.job)
        stop(s)
        await s.upload
        if (!s.done) await send({ state: 'closed' }, s).catch(() => {})
      }
      return { connected: false }
    },
    async observe(op, args, result, report) {
      const s = session
      if (!s || s.done) return
      if (Date.now() >= s.expires) return stop(s)
      if (op === 'ios_report' && args.job === s.job) {
        try {
          await publish(s, report || result)
        } finally {
          schedule(s)
        }
        return
      }
      if (args.name !== s.name || s.job) return
      if (op === 'ios_project' || op === 'ios_write') {
        s.local = { files: result.files.length, revision: result.revision }
        return update(s, { state: 'writing' })
      }
      if (op === 'ios_package') {
        s.local = { ...s.local, revision: result.revision }
        return update(s, { state: 'review' })
      }
      if (op === 'ios_build_test') {
        s.job = result.job
        try {
          await update(s, { state: 'submitted', job: s.job })
        } finally {
          schedule(s, 1500)
        }
      }
    },
  }
}
