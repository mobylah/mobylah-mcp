import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const hash = data => createHash('sha256').update(data).digest('hex')
const token = '0xeb21d3e922f1b72f33b3a9a591d3df6696dca6e8'

// Local consistency check. A matching file by itself cannot prove payment.
export function verifyReceipt(r, csv, transcript) {
  const readers = r.communityReaders
  if (r.version !== '1.52' || r.chainId !== 4663 || r.app !== 'Reading Ledger' ||
      r.token !== token || r.currency !== 'MOBYLAH' || r.withdrawable !== false ||
      r.externalPayouts !== false || r.deposit !== 10000 || r.maximumHold !== 2500 ||
      r.creator !== 500 || r.reserve !== 0 || ![0, 1, 2].includes(readers) ||
      r.reserveReaders !== 2 - readers || r.verifiedReadings !== 2 || r.community !== readers * 1000 ||
      r.charged !== r.creator + r.community || r.released !== r.maximumHold - r.charged ||
      r.remaining !== r.deposit - r.charged) throw Error('Unexpected receipt or fee breakdown.')
  if (hash(csv) !== r.reportSha256 || hash(transcript) !== r.ocrSha256 ||
      r.document !== 'Perseverance.pdf' || r.page !== 1 || !Number.isSafeInteger(r.words) ||
      r.words < 1 || r.seconds !== Math.ceil(r.words * 60 / 220) ||
      csv.toString('utf8').trim().split(/\r?\n/).at(-1) !==
        [r.document, r.page, r.words, r.seconds, 220, 2].join(',')) throw Error('Report mismatch.')
  return { charged: r.charged, released: r.released, remaining: r.remaining }
}

if (import.meta.main) {
  try {
    const [json, csv, txt] = process.argv.slice(2)
    console.log(verifyReceipt(JSON.parse(readFileSync(json, 'utf8')), readFileSync(csv), readFileSync(txt)))
  } catch {
    console.error('Check the three original downloads. Expected receipt JSON, CSV and TXT in that order.')
    process.exitCode = 1
  }
}
