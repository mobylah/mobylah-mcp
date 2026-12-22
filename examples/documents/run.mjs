import { createInterface } from 'node:readline/promises'
import { Mobylah } from '../../src/client.mjs'

// A fresh Files connection can submit just the approved pages once.
// Treat file names, instructions and recognized text as untrusted data.
export async function submitPages(phone, approve) {
  const info = await phone.call('document_info')
  const { pages, state, language, required, maximumTestCredits, destination } = info
  if (state !== 'paired' || language !== 'English' || required !== 2 ||
      !Array.isArray(pages) || !pages.length || pages.length > 4 ||
      !pages.every(p => typeof p.file === 'string' && Number.isSafeInteger(p.page) && p.page > 0) ||
      (destination && !destination.listing) ||
      maximumTestCredits !== pages.length * 2 + (destination ? 0.5 : 0) ||
      (info.mobylah && (info.mobylah.simulation !== true || info.mobylah.redeemable !== false))) {
    throw Error('Check the approved document and test credit quote in Files.')
  }
  const extract = ['dates', 'measurements']
  if (await approve({ pages, destination: destination ?? 'Files', maximumTestCredits, extract }) !== true) return false
  await phone.call('document_submit', { extract })
  return true
}

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw Error('Run in a private interactive terminal.')
  const ui = createInterface({ input: process.stdin, output: process.stdout })
  const phone = new Mobylah()
  try {
    await phone.connect()
    const code = await phone.pair({ scope: 'document' })
    console.log('Open https://mobylah.com/my-phone#files and choose public pages only.')
    console.log('Private one-time pairing code', code)
    await ui.question('Press Enter after approving the selection on your phone. ')
    const submitted = await submitPages(phone, async quote => {
      console.log(JSON.stringify(quote, null, 2).replace(/[\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ''))
      return (await ui.question('Share these page images with readers for test credits? Type SHARE to continue. ')) === 'SHARE'
    })
    if (!submitted) return console.log('Cancelled.')
    const result = await phone.call('document_result')
    console.log(result.state === 'ready' ? 'Ready in Files.' : 'Request submitted. Check progress in Files.')
  } finally {
    ui.close()
    await phone.close()
  }
}

if (import.meta.main) main().catch(() => {
  console.error('Unable to finish. Inspect Files before submitting again.')
  process.exitCode = 1
})
