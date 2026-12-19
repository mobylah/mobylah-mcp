import { approve } from './device/lim.mjs'
const [name, sha, flag] = process.argv.slice(2)
if (flag !== '--one-run') {
  console.error(
    'Review the ZIP, your Limrun plan and available credits. One Xcode worker and one iOS simulator, each up to 7 minutes. Charges may apply. To approve just this package, use node builder/approve.mjs APP SHA256 --one-run',
  )
  process.exitCode = 1
} else
  try {
    await approve(name, sha)
    console.log(
      'One Limrun run approved for 10 minutes. Only this ZIP and this account. No device started.',
    )
  } catch {
    console.error('Cannot authorize. Verify the project, ZIP digest and Limrun login.')
    process.exitCode = 1
  }
