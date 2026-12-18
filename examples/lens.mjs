// Run in a private terminal. This uses the live server and a synthetic plan.
// It does not request a picture, pair with a phone or open another app.
import { Mobylah } from '../src/client.mjs'

if (!process.stdout.isTTY) throw new Error('Use an interactive terminal to protect the private link.')
const client = new Mobylah()
try {
  await client.connect()
  const { url } = await client.call('lens_open', { card: {
    title: 'Field recording',
    place: 'The High Line, New York',
    items: ['Microphone', 'Headphones', 'Charged battery'],
    details: 'Check the windscreen before recording.'
  } })
  const link = new URL(url)
  if (link.origin !== 'https://mobylah.com' || link.pathname !== '/lens' ||
      !/^#[a-zA-Z0-9_-]{43}$/.test(link.hash)) throw new Error('Unexpected Lens link.')
  console.log('Open privately on your phone within ten minutes.\n' + link.href)
} finally {
  await client.close()
}
