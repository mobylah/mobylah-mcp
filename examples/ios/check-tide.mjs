// Compile the fixture tests in a fresh directory, without opening Simulator.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const cwd = fileURLToPath(new URL('./Tide/', import.meta.url))
const temp = mkdtempSync(join(tmpdir(), 'mobylah-tide-'))
const binary = join(temp, 'check')
try {
  execFileSync('xcrun', ['swiftc', '-module-cache-path', join(temp, 'modules'),
    'Tide/Network.swift', 'Tests/NetworkChecks.swift', '-o', binary], { cwd, stdio: 'inherit' })
  execFileSync(binary, [], { cwd, stdio: 'inherit' })
} finally {
  rmSync(temp, { recursive: true, force: true })
}
