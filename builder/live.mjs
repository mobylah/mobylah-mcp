// Optional read-only simulator broadcast for the current public CI job.
import { createHash, randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
const sha = (s) => createHash('sha256').update(s).digest('hex')
const digest = '3178ec66d9ff46455fec737debad719c41cab16edb1435b2c721e07760a208c3'
const url = 'https://github.com/cameroncooke/AXe/releases/download/v2.0.4/AXe-macOS-v2.0.4-universal.tar.gz'
const file = (name) => join(process.env.RUNNER_TEMP, 'ios-live-' + name)
const run = (cmd, args) => spawnSync(cmd, args, { stdio: 'ignore', timeout: 35000 }).status === 0
function prepare() {
  const target = readFileSync('builder/viewer.txt', 'utf8').trim()
  if (!/^[0-9a-f]{64}$/.test(target)) return
  const key = randomBytes(32).toString('hex')
  writeFileSync(file('send'), key, { mode: 0o600, flag: 'wx' })
  writeFileSync(file('public'), sha(key))
  appendFileSync(process.env.GITHUB_OUTPUT, 'feed=' + sha(key) + '\n')
  const archive = file('axe.tar.gz'),
    folder = file('bin')
  if (
    run('curl', ['-fsSL', '--max-time', '28', url, '-o', archive]) &&
    sha(readFileSync(archive)) === digest &&
    run('mkdir', ['-p', folder]) &&
    run('tar', ['-xzf', archive, '-C', folder])
  ) {
    console.log('Simulator video capture ready.')
  } else console.log('Video helper unavailable. Using simctl capture.')
}
export function frames(receive) {
  let buffer = Buffer.alloc(0)
  return (data) => {
    buffer = Buffer.concat([buffer, data])
    while (buffer.length >= 4) {
      const size = buffer.readUInt32BE(0)
      if (!size || size > 5000000) {
        buffer = Buffer.alloc(0)
        return
      }
      if (buffer.length < size + 4) return
      const jpeg = buffer.subarray(4, 4 + size)
      buffer = buffer.subarray(4 + size)
      if (size <= 155000 && jpeg[0] === 255 && jpeg[1] === 216) receive(jpeg)
    }
  }
}
function publish() {
  const udid = process.argv[3]
  if (!/^[A-F0-9-]{36}$/i.test(udid) || !existsSync(file('send'))) return
  const target = readFileSync('builder/viewer.txt', 'utf8').trim()
  const key = readFileSync(file('send'), 'utf8').trim()
  const axe = join(file('bin'), 'axe')
  let ws,
    child,
    video,
    changed = 0,
    total = 0,
    stopped = false,
    usedFallback = false,
    started = false
  const begin = Date.now()
  let last,
    previous = 0
  function push(jpg) {
    const now = Date.now()
    if (ws?.readyState !== 1 || ws.bufferedAmount > 160000 || now - previous < 82) return
    const hash = sha(jpg)
    if (hash === last && now - previous < 900) return
    if (hash !== last) changed++
    previous = now
    last = hash
    total++
    ws.send(jpg)
  }
  async function fallback() {
    if (usedFallback || stopped) return
    usedFallback = true
    console.log('Using continuous simctl JPEG capture.')
    const tmp = file('frame-' + process.pid + '.jpg')
    while (!stopped) {
      if (ws?.readyState !== 1) {
        await new Promise((r) => setTimeout(r, 500))
        continue
      }
      if (
        run('xcrun', ['simctl', 'io', udid, 'screenshot', '--type=jpeg', tmp]) &&
        run('sips', ['-Z', '740', '-s', 'formatOptions', '63', tmp])
      ) {
        const jpg = readFileSync(tmp)
        if (jpg.length <= 155000) push(jpg)
      }
      await new Promise((r) => setTimeout(r, 90))
    }
  }
  function stream() {
    if (started) return
    started = true
    if (!existsSync(axe)) {
      fallback()
      return
    }
    child = spawn(
      axe,
      [
        'stream-video',
        '--udid',
        udid,
        '--fps',
        '10',
        '--quality',
        '63',
        '--scale',
        '0.34',
        '--format',
        'raw',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    )
    child.stderr.resume()
    child.stdout.on('data', frames(push))
    child.once('error', fallback)
    child.once('exit', fallback)
    video = setTimeout(() => {
      if (!total) {
        child?.kill()
        fallback()
      }
    }, 10000)
  }
  function connect() {
    if (stopped) return
    const socket = (ws = new WebSocket('wss://mobylah.com/build/live'))
    socket.onopen = () => socket.send(JSON.stringify({ key, target, run: process.env.GITHUB_RUN_ID }))
    socket.onmessage = (e) => {
      if (e.data === 'ready') {
        if (!started) console.log('Simulator stream connected.')
        stream()
      }
    }
    socket.onerror = () => {}
    socket.onclose = () => {
      if (!stopped) setTimeout(connect, 5500)
    }
  }
  function stop() {
    if (stopped) return
    stopped = true
    clearTimeout(video)
    child?.kill()
    ws?.close()
    console.log(
      'Simulator feed sent ' +
        total +
        ' frames, ' +
        changed +
        ' changed, in ' +
        Math.round((Date.now() - begin) / 1000) +
        's.',
    )
    setTimeout(() => process.exit(0), 350).unref()
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
  process.on('disconnect', stop)
  setTimeout(stop, 15 * 60 * 1000)
  connect()
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] === 'prepare') prepare()
    if (process.argv[2] === 'stream') publish()
  } catch {
    console.log('Live feed unavailable. Checkpoints are still enabled.')
  }
}
