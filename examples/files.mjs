import { Mobylah } from '../src/client.mjs'
import { isDeepStrictEqual } from 'node:util'
import schemas from '../docs/media-tools.json' with { type: 'json' }

// Start with a video-scoped phone_pair and wait for the owner in Files.
// A vision-capable agent supplies chooseEdit. This adapter never opens a local
// file, sends media to another endpoint or guesses a fallback cut.
export async function editSharedVideo(phone, chooseEdit) {
  const { request, source } = await phone.call('media_info')
  const read = {
    frames: async timesMs => (await phone.call('media_frames', { timesMs })).images,
    audio: async (startMs, endMs) => (await phone.call('media_audio', { startMs, endMs })).audio
  }
  const plan = await chooseEdit({ request, source, ...read })
  if (!plan) return { status: 'skipped' }
  return phone.call('media_render', plan)
}

// Run this file directly to check the live service without pairing or exporting.
if (import.meta.main) {
  const phone = new Mobylah()
  try {
    await phone.connect()
    const tools = await phone.tools()
    const pair = tools.find(t => t.name === 'phone_pair')
    if (!pair?.inputSchema?.properties?.scope?.enum?.includes('video')) {
      throw Error('Video pairing is unavailable.')
    }
    for (const schema of schemas) {
      const actual = tools.find(t => t.name === schema.name)
      if (!isDeepStrictEqual(actual, schema)) throw Error('Review schema for ' + schema.name)
      console.log('OK', schema.name)
    }
    console.log('Video pairing is available. No phone was paired.')
  } finally {
    await phone.close()
  }
}
