// Only the owner's public branch runs this file. No GitHub credentials go to xcodebuild.
import { spawn, spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, lstatSync } from 'node:fs'
import { resolve, basename } from 'node:path'
import { packageProject } from './project.mjs'

const { GITHUB_SHA: sha, GITHUB_REF_NAME: branch } = process.env
const report = { sha, status: 'failed', stage: 'prepare', screens: [] }
const env = Object.fromEntries(
  ['HOME', 'PATH', 'TMPDIR', 'LANG', 'DEVELOPER_DIR', 'USER', 'LOGNAME']
    .filter((k) => process.env[k])
    .map((k) => [k, process.env[k]]),
)
const run = (command, args, timeout = 35000, allowFailure = false) => {
  const task = spawnSync(command, args, {
    env,
    encoding: 'utf8',
    timeout,
    killSignal: 'SIGKILL',
    maxBuffer: 12 * 1024 * 1024,
  })
  const text = [task.stdout, task.stderr, task.error?.message].filter(Boolean).join('\n')
  if (!allowFailure && task.status !== 0) throw Error(command + ' ' + text.slice(-1600))
  return { ok: task.status === 0, text }
}
const json = (file) => JSON.parse(readFileSync(file, 'utf8'))
const xcrun = (...args) => run('xcrun', args, args[0] === 'xcresulttool' ? 95000 : 60000).text
const read = (name) => readFileSync('App/' + name, 'utf8')
const flow = Number(process.argv[3])
const results = resolve('Checks' + flow + '.xcresult')
function capture() {
  const dir = resolve('screens' + flow)
  xcrun('xcresulttool', 'export', 'attachments', '--path', results, '--output-path', dir)
  const data = json(dir + '/manifest.json')
  const attachments = Array.isArray(data)
    ? data.flatMap((entry) => entry.attachments || [])
    : data.attachments
  for (const item of attachments || []) {
    const title = JSON.stringify(item)
    const id = /mob-([1-4])-([0-9]{2})/.exec(title)
    if (!id || report.screens.length >= 12 || report.screens.some((s) => s.id === id[0])) continue
    const file = dir + '/' + basename(item.exportedFileName)
    if (!lstatSync(file).isFile()) throw Error('Bad attachment')
    const path = dir + '/' + id[0] + '.jpg'
    run('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '85', '-Z', '1450', file, '--out', path])
    const image = readFileSync(path)
    if (image.length > 550000) throw Error('Oversized test image')
    report.screens.push({
      id: id[0],
      test: Number(id[1]),
      step: Number(id[2]),
      jpeg: image.toString('base64'),
    })
  }
  report.screens.sort((a, b) => a.id.localeCompare(b.id))
}
let video
function beginVideo(udid) {
  if (!process.env.RUNNER_TEMP || !existsSync('builder/viewer.txt')) return
  video = spawn(process.execPath, ['builder/live.mjs', 'stream', udid], {
    env: { ...env, RUNNER_TEMP: process.env.RUNNER_TEMP, GITHUB_RUN_ID: process.env.GITHUB_RUN_ID },
    stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  })
  video.on('error', () => console.log('Video capture unavailable.'))
}
function check() {
  const { name, tests } = json('App/plan.json')
  const files = Object.fromEntries(readdirSync('App/Sources').map((f) => [f, read('Sources/' + f)]))
  const project = packageProject(name, files, tests)
  if (branch !== 'ios/' + name.toLowerCase() + '-' + project.sha256.slice(0, 16))
    throw Error('Revision mismatch')
  report.project = name
  report.digest = project.sha256
  report.tests = tests.map((test) => test.name)
  const work = resolve('BuildInput')
  const compile = process.argv[2] === 'build'
  if (compile) mkdirSync(work)
  // Always regenerate the Xcode settings, scheme and harness from trusted code.
  for (const [path, text] of Object.entries(project.files)) {
    if (read(path) !== text) throw Error('Project content mismatch')
    if (!compile) {
      if (readFileSync(resolve(work, path), 'utf8') !== text) throw Error('Build inputs changed')
      continue
    }
    mkdirSync(resolve(work, path, '..'), { recursive: true })
    writeFileSync(resolve(work, path), text)
  }
  report.stage = 'build'
  report.xcode = run('xcodebuild', ['-version']).text.trim().split('\n')[0]
  const args = [
    '-project',
    work + '/' + name + '.xcodeproj',
    '-scheme',
    name,
    '-derivedDataPath',
    resolve('Derived'),
  ]
  const list = JSON.parse(xcrun('simctl', 'list', 'devices', 'available', '-j')).devices
  const sdk = xcrun('--sdk', 'iphonesimulator', '--show-sdk-version').trim().split('.')[0]
  const iPhones = Object.entries(list)
    .filter(([k]) => k.includes('SimRuntime.iOS-' + sdk + '-'))
    .sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true }))
    .flatMap(([runtime, devices]) =>
      devices.filter((d) => d.name.startsWith('iPhone ') && d.isAvailable).map((d) => ({ ...d, runtime })),
    )
  const device =
    iPhones.find((d) => d.runtime.endsWith('iOS-18-5') && d.name === 'iPhone 16') ||
    iPhones.find((d) => /^iPhone \d+$/.test(d.name)) ||
    iPhones[0]
  if (!device) throw Error('No iPhone simulator on this image.')
  report.device = device.name
  report.runtime = device.runtime.split('SimRuntime.')[1]
  console.log(report.xcode, report.device, report.runtime)
  if (compile) {
    // Start CoreSimulator while Swift compiles. bootstatus still gates installation.
    run('xcrun', ['simctl', 'boot', device.udid], 25000, true)
    const result = run(
      'xcodebuild',
      [
        'build-for-testing',
        ...args,
        '-destination',
        'generic/platform=iOS Simulator',
        '-jobs',
        '2',
        'ONLY_ACTIVE_ARCH=YES',
        'ARCHS=' + (process.arch === 'x64' ? 'x86_64' : 'arm64'),
      ],
      270000,
      true,
    )
    if (!result.ok) {
      const errors = result.text
        .split('\n')
        .filter((line) => /error:|failed|timed out|ETIMEDOUT/i.test(line))
      report.diagnostic = (errors.length ? errors.join('\n') : result.text).slice(-2400)
      throw Error('Could not build the app and its UI tests.')
    }
    report.stage = 'compiled'
    report.status = 'pending'
    if (process.env.GITHUB_OUTPUT)
      writeFileSync(process.env.GITHUB_OUTPUT, 'count=' + tests.length + '\n', { flag: 'a' })
    return
  }
  const previous = json('report.json')
  const launch = process.argv[2] === 'launch'
  if (
    !launch &&
    (!Number.isInteger(flow) || flow < 1 || flow > tests.length || (previous.passed ?? 0) !== flow - 1)
  )
    throw Error('Run tests in order.')
  if (
    previous.sha !== sha ||
    previous.digest !== report.digest ||
    previous.stage !== (launch ? 'compiled' : flow === 1 ? 'launched' : 'testing')
  )
    throw Error('Missing verified build.')
  report.compiled = true
  report.stage = 'simulator'
  if (launch) {
    run('xcrun', ['simctl', 'bootstatus', device.udid, '-b'], 540000)
    report.stage = 'installation'
    const product = resolve('Derived/Build/Products/Debug-iphonesimulator/' + name + '.app')
    beginVideo(device.udid)
    const install = ['simctl', 'install', device.udid, product]
    const first = run('xcrun', install, 180000, true)
    if (!first.ok) {
      if (!first.text.includes('ETIMEDOUT')) throw Error('Install failed: ' + first.text.slice(-1200))
      // An installation can finish after the CLI times out on a cold runner.
      const found = run(
        'xcrun',
        ['simctl', 'get_app_container', device.udid, project.bundle, 'app'],
        60000,
        true,
      )
      if (!found.ok) run('xcrun', install, 180000)
    }
    report.stage = 'launch'
    run('xcrun', ['simctl', 'launch', device.udid, project.bundle], 180000)
    run('sleep', ['15'])
    run('xcrun', ['simctl', 'io', device.udid, 'screenshot', 'first.png'], 65000)
    run('sips', [
      '-s',
      'format',
      'jpeg',
      '-s',
      'formatOptions',
      '85',
      '-Z',
      '1450',
      'first.png',
      '--out',
      'first.jpg',
    ])
    const image = readFileSync('first.jpg')
    if (image.length <= 550000)
      report.screens = [{ id: 'launch', test: 0, step: 0, jpeg: image.toString('base64') }]
    run('xcrun', ['simctl', 'terminate', device.udid, project.bundle], 60000, true)
    run('xcrun', ['simctl', 'uninstall', device.udid, project.bundle], 65000)
    report.stage = 'launched'
    report.status = 'pending'
    return
  }
  report.launched = true
  report.screens = previous.screens
  report.passed = previous.passed || 0
  report.activeTest = flow
  report.stage = 'xcodebuild'
  beginVideo(device.udid)
  const built = run(
    'xcodebuild',
    [
      'test-without-building',
      ...args,
      '-only-testing:MobylahChecks/MobylahUITests/testFlow' + flow,
      '-destination',
      'platform=iOS Simulator,id=' + device.udid,
      '-parallel-testing-enabled',
      'NO',
      '-resultBundlePath',
      results,
      '-testLanguage',
      'en',
      '-testRegion',
      'US',
    ],
    850000,
    true,
  )
  const errors = built.text
    .split('\n')
    .filter((x) => /error:|failed|expected visible|failure|timed out|not found|unsupported/i.test(x))
  report.diagnostic = built.ok ? '' : (errors.length ? errors.join('\n') : built.text).slice(-2400)
  if (built.text.includes('spawnSync xcodebuild ETIMEDOUT'))
    throw Error('Xcode timed out. Last messages: ' + built.text.slice(-1250))
  if (!existsSync(results)) throw Error('No Xcode result bundle')
  const summary = JSON.parse(xcrun('xcresulttool', 'get', 'test-results', 'summary', '--path', results))
  report.passed += summary.passedTests
  report.failed = summary.failedTests
  report.stage = 'ui-tests'
  const expectedScreens = tests
    .slice(0, flow)
    .flatMap(({ steps }, i) => [
      'mob-' + (i + 1) + '-00',
      ...steps.flatMap((step, j) =>
        ['capture', 'expect'].includes(step.action)
          ? ['mob-' + (i + 1) + '-' + String(j + 1).padStart(2, '0')]
          : [],
      ),
    ])
  if (summary.totalTestCount) {
    report.screens = previous.screens.filter((s) => s.test > 0)
    try {
      capture()
    } finally {
      if (!report.screens.length) report.screens = previous.screens
    }
  }
  if (!built.ok || summary.result !== 'Passed' || summary.passedTests !== 1 || summary.failedTests !== 0) {
    throw Error(summary.testFailures?.[0]?.failureText || 'Build or UI tests failed')
  }
  if (!expectedScreens.every((id) => report.screens.some((s) => s.id === id)))
    throw Error('Missing screenshot evidence')
  delete report.activeTest
  report.status = flow === tests.length ? 'passed' : 'pending'
  report.stage = flow === tests.length ? 'done' : 'testing'
}
try {
  check()
} catch (error) {
  report.error = error.message.slice(0, 1400)
  process.exitCode = 1
} finally {
  video?.kill('SIGTERM')
  writeFileSync('report.json', JSON.stringify(report), { flag: process.argv[2] === 'build' ? 'wx' : 'w' })
  const { screens, ...details } = report
  console.log(JSON.stringify({ ...details, screenshots: screens.length }))
}
