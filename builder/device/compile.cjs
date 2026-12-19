// Synced with a single reviewed Xcode ZIP. Runs only in the fresh cloud build sandbox.
const { execFileSync } = require('node:child_process')
const { renameSync, readFileSync } = require('node:fs')
const { name, device, alias } = JSON.parse(readFileSync('request.json', 'utf8'))
if (
  !/^[A-Za-z][A-Za-z0-9]{1,31}$/.test(name) ||
  !/^ios_[a-z0-9_-]+$/i.test(device) ||
  !/^Mob[a-f0-9]{18}$/.test(alias)
)
  throw Error('Invalid build')
const env = {
  PATH: '/usr/bin:/bin:/usr/sbin:/sbin',
  HOME: process.env.HOME,
  TMPDIR: process.env.TMPDIR,
  DEVELOPER_DIR: process.env.DEVELOPER_DIR,
  LANG: 'en_US.UTF-8',
}
execFileSync('unzip', ['-q', 'project.zip'], { env })
try {
  execFileSync(
    'xcodebuild',
    [
      '-quiet',
      '-project',
      name + '.xcodeproj',
      '-scheme',
      name,
      '-sdk',
      'iphonesimulator',
      '-configuration',
      'Debug',
      '-destination',
      'generic/platform=iOS Simulator',
      '-derivedDataPath',
      'derived',
      'ARCHS=arm64',
      'CODE_SIGNING_ALLOWED=NO',
      'build',
    ],
    { env, timeout: 138000, maxBuffer: 8e6, stdio: ['ignore', 'pipe', 'pipe'] },
  )
} catch (e) {
  const lines = (String(e.stdout) + '\n' + String(e.stderr))
    .split('\n')
    .filter((s) => s.includes('error:'))
    .slice(0, 3)
    .map((s) => s.slice(s.indexOf('error:'), s.indexOf('error:') + 530))
  console.log('MOB_COMPILER ' + JSON.stringify(lines))
  process.exit(2)
}
console.log('MOB_COMPILED')
renameSync('derived/Build/Products/Debug-iphonesimulator/' + name + '.app', alias + '.app')
execFileSync(
  'lim',
  [
    'ios',
    'install',
    alias + '.app',
    '--asset-ttl',
    '4m',
    '--launch-mode',
    'RelaunchIfRunning',
    '--id',
    device,
    '--no-create',
    '--no-daemon',
    '--json',
  ],
  { timeout: 50000, stdio: 'ignore' },
)
console.log('MOB_INSTALLED')
