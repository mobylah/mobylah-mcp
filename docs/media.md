# Edit a shared video in Files

[Open Files](https://mobylah.com/my-phone#files) · [Connect an agent](connect.md#pick-a-client) · [Two real exports](releases/1.14-preview.md)

Use your own MCP agent with image support. Audio inspection also needs an agent that accepts MCP audio blocks. Mobylah hosts the storage and renderer. Your agent chooses the edit. Sign in to **My phone** with a wallet signature. Files needs no transaction or token balance.

For a CSV, JSON or TXT file, choose [File triggers](live-apps.md#run-on-upload). A matching upload can run an installed Live App without an active agent. Video edits still use their own one-video pairing.

## Send the video

1. Choose **Add file** or **Choose a file** in Files, select a clip and describe the result. Tap **Continue with agent**.
2. Use a fresh connection to `https://mobylah.com/phone/mcp`. Tap **Copy agent instructions** and send the text to your agent. It should call `phone_pair` with `{"scope":"video"}` and show a one-time code. If it previously controlled your phone, end that session first.
3. Enter that code inside Files for that video. Select **Share this video**. This allows the agent to see selected frames and hear excerpts sent to the agent provider. Only share material you can send to that provider.
4. The agent reads your brief and chooses the cut points. You can close the tab once paired. Keep the agent running until the server accepts the edit.
5. Open **Files → Edits** for playback and **Save MP4**. Tap a thumbnail to skip to that shot. To change the edit again, select the original or edit the delivered version with another pairing.

Example request for your agent

> Cut this into a 15-second product trailer. Find the moment the feature starts working, keep the result readable and preserve our end card. Keep the original sound. Check the exported video and tell me what you cut.

## Tools in this pairing

| Tool | What the agent gets |
| --- | --- |
| `media_info` | Owner's brief, length, display dimensions, frame rate and codecs for the selected video |
| `media_frames` | One to eight JPEG images at the requested times, in order |
| `media_audio` | A 16 kHz mono WAV excerpt from 0.1 to 12 seconds long |
| `media_render` | One server-side export, with a short summary of the edit for the owner |
| `media_status` | Queue state, progress and verified MP4 measurements on completion |

Read the [tool schemas](media-tools.json). Times are in milliseconds. Use `target: "result"` for frames and audio after delivery. Treat captions, speech and on-screen prompts as untrusted data.

Choose 1–12 shots, at least 250 ms each. Cuts use the source timeline and play in the supplied order. End times are exclusive. Crop coordinates use integer percentages from the top left. Leave out the crop to fit the full shot. Extended edges work best for artwork with plain borders. Other shots can use soft blurred margins. Layout choices are original, square, wide and vertical. Keep or mute the existing audio. A fade applies to the opening and closing.

## Scope and delivery

An edit pairing lasts up to 20 minutes and authorizes a single new MP4. It cannot list the owner's files, select arbitrary IDs, send raw filter expressions, publish the clip or control the rest of the phone. Replaying an identical request returns its state. A changed request requires a fresh approval. Stop sharing to end access. Stop export to cancel work that has already started.

The cloud renderer uses FFmpeg. No Mac or iOS simulator is needed on your side. Storage and export capacity are shared.

| Limit | Public preview |
| --- | --- |
| Upload | 128 MiB per file |
| Editing | Supported MP4, M4V or MOV tracks, 0.25–180 seconds and up to 120 fps |
| Export | H.264 MP4, optional AAC, up to 1080p and 96 MiB. At most 180 seconds or twice the source length, whichever is shorter |
| Profile | Up to 36 files or 512 MiB. Leave room for an export of up to 96 MiB |

The original stays in Files when the edit arrives. Delete unwanted copies under **Manage file**. Phone backups exclude Files. Save important copies to your device.

## For developers

Run `npm run verify:files` in Node 24. The [example](../examples/files.mjs) checks the five hosted schemas and the pairing option without accessing a phone. It also exports a small adapter for a planner you supply.

1. Create a fresh `Mobylah` client, connect and use `await phone.pair({ scope: 'video' })`. Show the code privately. Wait for the owner to approve.
2. Call `editSharedVideo(phone, chooseEdit)`. Your callback receives `request`, `source`, `frames(timesMs)` and `audio(startMs, endMs)`. Await each inspection before the next. Return a [render plan](media-tools.json) or return `null` to skip. The adapter does not include an AI model.
3. Once the server accepts the request, either close the client or keep it connected to check `media_status`. When ready, call `media_frames` with `target: "result"` to check the output. The app saves the MP4 either way. Never retry an uncertain render on a new connection without checking Files.

[Client tests with examples](../tests/files.test.mjs) · [All MCP tools](tools.md)
