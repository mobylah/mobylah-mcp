// Publish only with the authenticated owner's GitHub identity in their own public repository.
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { inflateRawSync, crc32 } from 'node:zlib'
import { requireInput as check, digest } from './project.mjs'

const rootId = 1500909569
const required = [
  '.github/workflows/ios.yml',
  '.github/workflows/checks.yml',
  'builder/project.mjs',
  'builder/Probe.swift',
  'builder/ci.mjs',
  'builder/live.mjs',
]
export const jobPattern = /^ios\/[a-z][a-z0-9]{1,31}-[a-f0-9]{16}$/
export const repoPattern = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_-][A-Za-z0-9_.-]{0,99}$/
const hashBlob = (data) =>
  createHash('sha1')
    .update('blob ' + data.length + '\0')
    .update(data)
    .digest('hex')
const blobId = (file) => hashBlob(readFileSync(new URL('../' + file, import.meta.url)))

export function api(path, data, binary = false) {
  return new Promise((resolve, reject) => {
    const args = ['api', '--hostname', 'github.com', '-H', 'Accept: application/vnd.github+json', path]
    if (data) args.push('--method', 'POST', '--input', '-')
    const proc = execFile(
      'gh',
      args,
      {
        encoding: 'buffer',
        maxBuffer: 12 * 1024 * 1024,
        timeout: 30000,
        env: { ...process.env, GH_PROMPT_DISABLED: '1', GH_DEBUG: '', GH_PAGER: 'cat' },
      },
      (err, stdout, stderr) => {
        if (err) {
          const status = /HTTP (\d+)/.exec(stderr.toString())?.[1] || err.code
          const failure = Error(
            'GitHub request failed (' + status + '). Check gh auth status, repository and permissions.',
          )
          failure.status = status
          return reject(failure)
        }
        try {
          resolve(binary ? stdout : JSON.parse(stdout.toString('utf8')))
        } catch {
          reject(Error('Unreadable GitHub response.'))
        }
      },
    )
    proc.stdin.on('error', () => {})
    proc.stdin.end(data ? JSON.stringify(data) : '')
  })
}

export function validateOwner(repo, actor, meta, projectMode = false) {
  check(
    repoPattern.test(repo) &&
      meta.full_name.toLowerCase() === repo.toLowerCase() &&
      meta.visibility === 'public' &&
      meta.private === false &&
      !meta.archived &&
      !meta.disabled,
    'Only an active public repository is supported.',
  )
  check(
    actor.id === meta.owner.id && meta.owner.type === 'User' && meta.permissions?.push,
    'The signed-in user must own the repository.',
  )
  check(
    (projectMode && meta.fork === false) || meta.id === rootId || (meta.fork && meta.source?.id === rootId),
    'Use your own public project with --project or a fork of mobylah/mobylah-mcp.',
  )
}

export function validateProject(tree) {
  check(
    !tree.truncated &&
      tree.tree.length > 0 &&
      !tree.tree.some(
        ({ path }) =>
          path.startsWith('.github/workflows/') &&
          !['.github/workflows/ios.yml', '.github/workflows/checks.yml'].includes(path),
      ),
    'Choose an initialized personal public project without other CI workflows.',
  )
  for (const file of tree.tree.filter((f) => f.path.startsWith('.github/workflows/'))) {
    check(
      file.mode === '100644' &&
        (file.sha === blobId(file.path) ||
          // Allow upgrading the first published checkpoint-only workflow.
          // Project mode always writes our current reviewed files on its orphan branch.
          (file.path === '.github/workflows/ios.yml' &&
            file.sha === '311e2a496e6918d089c18e6cd3979ffae0e75e57')),
      'Choose a repository without conflicting workflows.',
    )
  }
}
export function validateTree(tree) {
  check(
    !tree.truncated &&
      required.every((file) =>
        tree.tree.some((item) => item.path === file && item.mode === '100644' && item.sha === blobId(file)),
      ),
    'Sync your fork and your local MCP checkout with upstream. Builder files differ.',
  )
  for (const { path } of tree.tree) {
    check(
      !path.startsWith('.github/workflows/') || required.includes(path),
      'Unexpected workflow. Use an unmodified fork.',
    )
    check(!/^(App(?:\/|$)|report\.json$|BuildInput(?:\/|$)|\.gitmodules$)/i.test(path), 'Use a clean fork.')
  }
}

export function readArtifact(data) {
  // One bounded report.json only. Never extract a path from an untrusted ZIP.
  const fail = 'Unexpected iOS report archive.'
  const end = data.length - 22
  check(end > 46 && data.readUInt32LE(end) === 0x06054b50 && data.readUInt16LE(end + 10) === 1, fail)
  const c = data.readUInt32LE(end + 16)
  check(c + 46 < end && data.readUInt32LE(c) === 0x02014b50 && data.readUInt32LE(0) === 0x04034b50, fail)
  check(data.subarray(c + 46, c + 46 + data.readUInt16LE(c + 28)).toString() === 'report.json', fail)
  const start = 30 + data.readUInt16LE(26) + data.readUInt16LE(28)
  const size = data.readUInt32LE(c + 20),
    mode = data.readUInt16LE(c + 10)
  check(start + size <= c && (mode === 0 || mode === 8) && data.readUInt32LE(c + 24) <= 10_000_000, fail)
  const bytes = data.subarray(start, start + size)
  const decoded = mode === 8 ? inflateRawSync(bytes, { maxOutputLength: 10_000_000 }) : bytes
  check(decoded.length === data.readUInt32LE(c + 24) && crc32(decoded) === data.readUInt32LE(c + 16), fail)
  return JSON.parse(decoded.toString('utf8'))
}

export function github(repo, request = api, projectMode = false) {
  check(typeof repo === 'string' && repoPattern.test(repo), 'Use --project OWNER/REPOSITORY.')
  const prefix = 'repos/' + repo,
    link = 'https://github.com/' + repo
  const get = (path, data, binary) => request(prefix + path, data, binary)
  async function owner() {
    const [actor, meta] = await Promise.all([request('user'), get('')])
    validateOwner(repo, actor, meta, projectMode)
    return { ...actor, defaultBranch: meta.default_branch }
  }
  async function head(job) {
    check(jobPattern.test(job), 'Invalid iOS job.')
    const row = await get('/git/ref/heads/' + job)
    check(
      row.ref === 'refs/heads/' + job && /^[0-9a-f]{40}$/.test(row.object.sha),
      'Unexpected branch response.',
    )
    return row.object.sha
  }
  async function start(project, viewer) {
    const job = 'ios/' + project.name.toLowerCase() + '-' + project.sha256.slice(0, 16)
    const actor = await owner()
    const [permission, baseRef] = await Promise.all([
      get('/actions/permissions'),
      get(
        '/git/ref/heads/' +
          (projectMode ? actor.defaultBranch.split('/').map(encodeURIComponent).join('/') : 'main'),
      ),
    ])
    check(permission.enabled, 'Enable Actions in your repository before submitting a build.')
    const parent = baseRef.object.sha
    const tree = await get('/git/trees/' + parent + '?recursive=1')
    if (projectMode) validateProject(tree)
    else validateTree(tree)
    const commitLink = (commit) => ({
      job,
      commit,
      revision: project.sha256,
      source: link + '/tree/' + commit + '/App',
      actions: link + '/actions',
    })
    const verifyExisting = async (commit) => {
      const saved = await get('/git/trees/' + commit + '?recursive=1')
      const app = saved.tree.filter((f) => f.path.startsWith('App/') && f.type !== 'tree')
      const inputs = Object.entries(project.files)
      check(
        !saved.truncated &&
          app.length === inputs.length &&
          inputs.every(([file, content]) =>
            app.some(
              (row) =>
                row.path === 'App/' + file &&
                row.mode === '100644' &&
                row.sha === hashBlob(Buffer.from(content)),
            ),
          ),
        'This branch no longer matches your package. Review the project branch.',
      )
      return { ...commitLink(commit), existing: true }
    }
    const prior = await head(job).catch((e) => {
      if (e.status !== '404') throw e
    })
    if (prior) return verifyExisting(prior)
    // No write or even uploaded blob before public ownership, workflow and content checks.
    const files = Object.entries(project.files).map(([file, content]) => ({
      path: 'App/' + file,
      type: 'blob',
      mode: '100644',
      content,
    }))
    if (projectMode) {
      for (const path of required.filter((p) => p !== '.github/workflows/checks.yml')) {
        files.push({
          path,
          type: 'blob',
          mode: '100644',
          content: readFileSync(new URL('../' + path, import.meta.url), 'utf8'),
        })
      }
    }
    if (viewer) {
      check(/^[0-9a-f]{64}$/.test(viewer), 'Invalid viewer fingerprint.')
      files.push({ path: 'builder/viewer.txt', type: 'blob', mode: '100644', content: viewer })
    }
    const snapshot = await get(
      '/git/trees',
      projectMode ? { tree: files } : { base_tree: tree.sha, tree: files },
    )
    const author = { name: actor.login, email: actor.id + '+' + actor.login + '@users.noreply.github.com' }
    const commit = await get('/git/commits', {
      message: 'Build ' + project.name + ' and exercise its iPhone UI',
      parents: projectMode ? [] : [parent],
      tree: snapshot.sha,
      author,
      committer: author,
    })
    await owner()
    try {
      await get('/git/refs', { ref: 'refs/heads/' + job, sha: commit.sha })
    } catch (err) {
      const stored = await head(job).catch(() => null)
      if (!stored && err.status === '403') {
        throw Error(
          'GitHub refused the branch. Check your repository rules and GitHub CLI workflow permission.',
        )
      }
      check(stored, 'Submission uncertain. Check ' + job + ' before trying again.')
      return verifyExisting(stored)
    }
    return commitLink(commit.sha)
  }
  let checkpoint
  const pending = new Map()
  function report(job) {
    if (!pending.has(job))
      pending.set(
        job,
        loadReport(job).finally(() => pending.delete(job)),
      )
    return pending.get(job)
  }
  async function loadReport(job) {
    check(typeof job === 'string' && jobPattern.test(job), 'Use the job returned by ios_build_test.')
    const [, commit] = await Promise.all([owner(), head(job)])
    const runs = await get('/actions/runs?head_sha=' + commit + '&event=push&per_page=30')
    const run = runs.workflow_runs.find(
      (r) =>
        r.head_sha === commit &&
        r.head_branch === job &&
        r.path === '.github/workflows/ios.yml' &&
        r.event === 'push',
    )
    const common = { job, commit, source: link + '/tree/' + commit + '/App' }
    if (!run)
      return {
        ...common,
        state: 'waiting',
        url: link + '/actions',
        hint: 'If this persists, check Actions in your repository.',
      }
    const result = { ...common, state: run.status, url: link + '/actions/runs/' + run.id }
    if (run.status === 'queued')
      return {
        ...result,
        hint: 'Waiting for a standard GitHub macOS runner. You can disconnect and resume with this job ID.',
      }
    let progress,
      artifacts,
      savedReport = false
    if (run.status === 'in_progress') {
      const { jobs } = await get('/actions/runs/' + run.id + '/jobs')
      const current = jobs.find((item) => item.name === 'simulator')
      const steps = current?.steps || []
      progress = {
        ...result,
        startedAt: current?.started_at,
        launched: steps.some(
          (item) =>
            item.name === 'Start iOS and capture the first app launch' && item.conclusion === 'success',
        ),
        compiled: steps.some(
          (item) => item.name === 'Compile the app and test bundle' && item.conclusion === 'success',
        ),
        step: steps.find((item) => item.status === 'in_progress')?.name || 'Preparing the runner',
        failedStep: steps.find((item) => item.conclusion === 'failure')?.name,
      }
      savedReport = steps.some(
        (item) => item.name === 'Save the test report for one day' && item.conclusion === 'success',
      )
      progress.active = Number(/^Run iPhone test ([1-4])$/.exec(progress.step)?.[1] || 0)
      if (steps.some((s) => s.name === 'Publish simulator feed identifier' && s.conclusion === 'success')) {
        artifacts = await get('/actions/runs/' + run.id + '/artifacts')
        const marker = artifacts.artifacts.find(
          (a) =>
            !a.expired &&
            /^ios-live-[a-f0-9]{64}$/.test(a.name) &&
            (!run.run_started_at || Date.parse(a.created_at) >= Date.parse(run.run_started_at)),
        )
        if (marker) progress.streamFingerprint = marker.name.slice(9)
      }
      if (
        !savedReport &&
        !steps.some((s) => /^Share checkpoint [0-3]$/.test(s.name) && s.conclusion === 'success')
      )
        return progress
    }
    if (!progress && run.status !== 'completed') return result
    artifacts ??= await get('/actions/runs/' + run.id + '/artifacts')
    const artifact = artifacts.artifacts
      .filter(
        (a) =>
          (progress && !savedReport ? /^ios-step-[0-3]$/.test(a.name) : a.name === 'ios-report') &&
          !a.expired &&
          (!run.run_started_at || Date.parse(a.created_at) >= Date.parse(run.run_started_at)),
      )
      // GitHub can allocate lower IDs for later steps. Use the verified step prefix.
      .sort(
        (a, b) =>
          (progress && !savedReport ? Number(b.name.at(-1)) - Number(a.name.at(-1)) : 0) ||
          Date.parse(b.created_at) - Date.parse(a.created_at),
      )[0]
    if (progress && !artifact) return progress
    if (progress && checkpoint?.id === artifact.id && checkpoint.commit === commit)
      return { ...progress, details: checkpoint.details }
    if (!artifact)
      return {
        ...result,
        state: 'no_report',
        conclusion: run.conclusion,
        hint: 'Report pending, missing or expired. Check the Actions log.',
      }
    check(artifact.size_in_bytes < 12_000_000, 'Report too large.')
    const zip = await get('/actions/artifacts/' + artifact.id + '/zip', null, true)
    if (artifact.digest) check(artifact.digest === 'sha256:' + digest(zip), 'Artifact digest mismatch.')
    const details = readArtifact(zip)
    check(
      details.sha === commit && Array.isArray(details.screens) && details.screens.length <= 12,
      'Incorrect run.',
    )
    if (progress) {
      check(job.endsWith('-' + details.digest?.slice(0, 16)), 'Checkpoint mismatch.')
      checkpoint = { id: artifact.id, commit, details }
      return { ...progress, details }
    }
    const ok =
      run.conclusion === 'success' &&
      details.status === 'passed' &&
      details.stage === 'done' &&
      details.tests?.length > 0 &&
      details.passed === details.tests.length &&
      details.failed === 0 &&
      job.endsWith('-' + details.digest?.slice(0, 16)) &&
      details.screens.length >= details.tests.length * 2
    return { ...result, state: ok ? 'passed' : 'failed', conclusion: run.conclusion, details }
  }
  return { start, report, owner }
}
