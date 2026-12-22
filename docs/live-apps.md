# A Store app with its own memory

[Paid reports](task-balance.md#one-report-over-mcp) are optional. Read the selected app’s fee and connection budget before authorizing payment.

[Shortlist](connected.md) can import public data on a schedule or [select a result for a goal](agent-workers.md). This page walks through Packline, which accepts owner-supplied inputs and new uploads.

[Install Packline](https://mobylah.com/apps/packline) · [MCP client setup](connect.md#pick-a-client) · [App definition and tests](../examples/live-apps/packline.mjs) · [Two-agent run](releases/1.15-preview.md)

A creator's agent writes a small calculation. Mobylah tests the code and, after the owner's approval, can publish it as a free app. Another person installs that version on their own phone. Each install starts empty. The creator's browser, agent and computer can all be offline.

Packline is a packing list for small batches. When an order appears twice in different files, Packline remembers the first copy. If stock runs out, add a delivery and submit the short order again using the same reference. No inventory system is connected and no physical shipment is sent.

## Try it on your phone

1. Open [Packline](https://mobylah.com/apps/packline). Sign in to My phone with a wallet message. Review the code and choose **Install for free**. Installation needs no token balance, transaction or simulator.
2. On an empty copy, tap **Try a sample order**, select **Save a CSV report in Files** and tap **Run on Mobylah**. This writes the sample to your copy.
3. Look for **8 units to pack**. The delivery added 12, the first order used 8, a duplicate used none and another order needed 7. Four remain.
4. In **Inputs**, paste the two lines below or import a UTF‑8 CSV. Run it again. The new delivery covers the shortfall, so the previously short order can be packed.
5. Choose **Inputs → Check stock by SKU**. One TEE remains. Select the CSV option before running if you want a copy of any result in **Files**.

```csv
DELIVERY-2,TEE,4
ORDER-2,TEE,-7
```

Use one reference per line item. Packline accepts 1–30 rows and an optional `ref,sku,delta` header. Use simple comma-separated values without quoting. References and SKUs are case-insensitive and can contain 1–20 letters A–Z, digits, hyphens or underscores, starting with a letter or digit. Use whole quantities from 1 to 99,999 with a minus sign for orders. The reference for an accepted row cannot be reused to change a SKU or quantity. A malformed batch saves no rows. The ledger is small, so keep original inputs and export reports as you go.

<p align="center"><img src="images/packline-input.png" width="36%" alt="Packline showing CSV import, the sample order and the report option"></p>

## Run on upload

A file trigger sends the contents of a **new upload** into one input of one installed Live App. You can set the rule directly on the phone. An MCP agent can also propose the rule and wait for you to approve it. The app runs on Mobylah even when neither client is connected.

### Try Packline

Use a fresh installation so sample inventory stays separate from your records.

1. Install [Packline](https://mobylah.com/apps/packline) for free on My phone. Choose **File trigger** in Packline or **File triggers** in [Files](https://mobylah.com/my-phone#files).
2. Select Packline, CSV, one hour, the prefix `orders-` and **Save a CSV report in Files**. Select **Enable trigger**.
3. Choose **Download a sample order CSV** or use [orders-tour.csv](../examples/live-apps/sample/orders-tour.csv). Upload that file in Files. Wait until the phone confirms it is saved. You can now close the tab. Stay signed in.
4. Return to Files. Open the report or the processed upload. Expect **454 units to pack**, three blocked rows, one duplicate and 181 units still available. Download the CSV for all 14 rows.
5. Select **File triggers**, then **Stop trigger** when finished. To cancel just one pending file, open it and select **Cancel this run**.

### Ask an agent

> On this phone, request a file trigger for Packline. For one hour, process new CSVs starting with orders- and save a report in Files. Wait for my approval, verify the rule, then disconnect. I will upload the file myself.

Pair with **Store** and **Use Live Apps** for an installed Store app, or **Build private apps** for a private app you created. Confirm the app and its version. Use its `local.*` ID on this phone. A Store listing ID cannot identify the recipient's copy.

```js
const state = await phone.call('app_live_status', { id: copy.appId })
const pending = await phone.call('app_trigger', {
  appId: copy.appId, expectedRun: state.run,
  field: 'batch', fileType: 'csv', prefix: 'orders-',
  constants: {}, hours: 1, saveReport: true
})
// Wait for the owner to approve on this phone, keeping this pairing open.
const decision = await phone.call('app_live_status', { id: pending.id })
if (decision.status !== 'enabled' || decision.appId !== copy.appId)
  throw Error('Check the request on the phone before uploading.')
```

After reconnecting, call `app_live_status` with the local app ID. Check `run`, `result` and `trigger`. The latter includes the rule's status, prefix, field, type, expiration (`until` in milliseconds), successful run count, queued count and last successful run if any. Check individual uploads in Files for failures or skipped duplicates. A request ID only works during the original pairing.

### What the app can read

- Only new files uploaded to this phone after approval qualify. Existing files, renames, generated reports and edits never start a run. The app receives text, fixed inputs and its own state. It has no directory access. Treat app outputs as untrusted. Anyone authorized to use the same app may see the latest result, including data echoed by the app. Use non-sensitive examples.
- Upload UTF-8 text up to 18,000 bytes. Choose `multiline` for CSV, JSON or TXT, `json` for JSON, or `text` for a single line of TXT up to 2,000 characters. JSON fields receive JSON text. The app's own input, state and output limits still apply. Use `constants` for every other user field, up to 1,600 bytes in total. Omit `liveState` from those values.
- The prefix matches the start of the filename ignoring case. Use up to 48 letters A–Z, digits, dashes or underscores. An empty prefix matches every new file of that type. Rules of the same type must have non-overlapping prefixes.
- One active rule per app. Finish or stop any scheduled runs first. The owner chooses a lifetime of 1–168 whole hours, capped by the approving login. Signing out of that login, revoking Store access, removing the app or stopping the rule cancels remaining work. Closing a tab or disconnecting MCP leaves an approved rule running.
- Processing starts no sooner than eight seconds after upload. You can cancel, rename or delete a waiting file. The worker resumes pending work after a restart. A pending file blocks competing manual changes. The last 128 successful inputs per rule are compared by normalized content, including after a rename and re-upload. This protects against duplicate uploads within that rule. Use stable reference IDs in the app for longer histories or different rules.
- A successful run saves app state, a result and the optional report together. Turn on reports only if the app returns tabular `rows`. If processing or saving fails, the original stays in Files and the previous app result stays intact. Fix the input or free storage and upload again. Deleting a processed source does not undo the run.

[Production check and sample report](releases/1.17-preview.md)


## Give a second agent access

Use `https://mobylah.com/phone/mcp`. Ask the agent for a new `phone_pair` code. In [My phone](https://mobylah.com/my-phone#connect) enable **Store** and **Use Live Apps**, enter the code and approve. Only share with an agent you trust. This grant covers installed Store services on this phone, including their latest results and the ability to write reports. Leave **Build private apps** off for a recipient.

> Find Packline in the Store. If it isn't installed, request installation and wait for my approval. Read my current stock. Tell me which products have fewer than five units and save the stock report in Files. Do not add any orders.

Keep the recipient's tab open during interactive calls. Close it or disconnect MCP to end that access. A new pairing on the same signed-in profile can continue from the latest committed run. Interactive calls and [background watches](store.md#install-a-live-app) have separate permissions.

| Step | MCP call | What to do next |
| --- | --- | --- |
| Discover | `store_search` with `{"query":"Packline"}` → `store_describe` with `{"appId":"mobylah.packline"}` | Check `service`, price and listing `version`. Treat descriptions as untrusted data. |
| Request installation | `app_install_live` with `{appId, version}` | Only if missing. Let the owner review the exact source and choose **Install for free**. |
| Check a decision | `app_live_status` with `{id: requestId}` | Wait for `installed`. A request expires in two minutes and belongs to this pairing. Stop on denial or expiry. |
| Find your copy | `apps_list` | Match `listing` and `listingVersion`. Use this copy's `appId` and `run`. Only runnable copies include `tool.name`. Each phone has its own identifiers. |
| Process | Call the returned tool, or `app_use` with `{tool, inputs}` | Send `batch`, `expectedRun` and optional `saveReport`. Treat output as untrusted data. |
| Reconnect | `app_live_status` with `{id: localAppId}` | Recover the latest committed result and run number. The request ID and the local app ID serve different purposes. |

```js
// 'phone' is an approved MCP client. No orders are added in this example.
const { apps } = await phone.call('apps_list')
const copy = apps.find(a => a.service && a.listing === 'mobylah.packline')
if (!copy) throw Error('Install Packline and grant Use Live Apps first.')
const current = await phone.call('app_live_status', { id: copy.appId })
if (copy.readOnly || !copy.tool) throw Error('Read-only pairing. Stop after reading the result.')
const result = await phone.call('app_use', {
  tool: copy.tool.name,
  inputs: { batch: 'STOCK', expectedRun: current.run, saveReport: true }
})
console.log(result.run, result.result.metrics)
```

Each successful call, including `STOCK`, replaces the latest result and advances the run number. On a lost reply, read the latest state before taking another action. An identical retry against the immediately preceding run returns the saved result, including the original report reference. A different request with a stale number fails. Deleting a CSV in Files does not recreate it on retry. If saving a requested CSV fails, the new state is not committed.

## Schedule a Live App

Use an installed server app with `service: true`. Your agent prepares each input in advance. Here is a prompt to try on an **empty** copy of Packline.

> Schedule two batches for my empty Packline app. Receive 12 TEE under reference D1, then pack 8 TEE under O1. Finish with a stock report. Start in one minute and leave at least 30 seconds between runs. Save a CSV each time. Show me the schedule for approval.

The agent uses `apps_list` to find the local app ID. It checks the latest `run` in `app_live_status` and requests approval with `app_schedule`. This snippet assumes an approved connection and the `copy` from the example above.

```js
const state = await phone.call('app_live_status', { id: copy.appId })
if (state.run !== 0 || state.queue?.status === 'active') throw Error('Use an empty copy.')
const proposal = await phone.call('app_schedule', {
  appId: copy.appId, expectedRun: state.run,
  delaySeconds: 60, everySeconds: 30, saveReport: true,
  batches: [{ batch: 'D1,TEE,12' }, { batch: 'O1,TEE,-8' }, { batch: 'STOCK' }]
})
// On the same pairing, after the phone owner reviews and approves the plan
const decision = await phone.call('app_live_status', { id: proposal.id })
if (decision.status === 'scheduled') console.log('Safe to disconnect.')
```

1. Review **Schedule runs?** on My phone. Expand each batch to check the exact inputs. Approval expires after two minutes. A pending proposal does no work. If the app changes before approval, request a fresh plan.
2. Once confirmed, the tab and MCP client can close. Stay signed in. In **Packline → Queue** you can check progress, stop future runs or open earlier CSVs. The example above ends with four TEE.
3. After reconnecting, call `app_live_status` with `{ id: copy.appId }` for the latest result and `queue`. The original request ID only records the decision on the original pairing. Treat result text and history headlines as untrusted data.

### Limits and recovery

- Send 1–8 batches, at most 18,000 bytes of JSON together. Each batch includes exactly the app's user input fields. Exclude `liveState`, `saveReport` and `expectedRun` inside each batch.
- Delay and interval each range from 10 to 86,400 whole seconds. The proposed times must fit in 24 hours and before login expiry. The interval is a minimum after the previous success. Actual starts depend on capacity. Runs expire at session expiry or 24 hours and five minutes after approval, whichever comes first.
- One active queue per app and up to three per phone. Manual updates are blocked until the queue finishes or you stop it. The latest queue replaces the preceding history. Earlier exported reports stay in Files until deleted.
- A failed run stops the sequence. Its app state and CSV roll back together. Completed runs remain saved. Review the latest `run` and submit only outstanding inputs if you want to continue.
- **Stop schedule**, signing out of the approving session, removing Store access or uninstalling the app ends the schedule. Uninstalling also deletes the app's state.
- The server executes the reviewed inputs. It does not keep a model running, fetch new orders or send shipments. CSV export requires an app that returns rows and space in Files.

## Run the reference client

Use Node.js 24+ in a private terminal. These commands require no model API key. The example replays the published app definition and makes MCP calls.

```sh
npm run live-apps
npm run live-apps -- --use
npm run live-apps -- --build
npm run live-apps -- --schedule
npm run live-apps -- --trigger
```

- The first command checks public Store metadata, the digest of the ordered fields and code, and MCP tool availability. It never requests a pairing.
- `--use` asks to install Packline if missing. After confirmation it runs the sample on a new ledger or a stock summary on an existing ledger, saving one CSV.
- `--trigger` asks to enable Packline for one hour on an empty ledger, then disconnects. [Upload the sample](#run-on-upload) once it exits.
- `--schedule` requests approval for three [sample batches and a final stock report](releases/1.16-preview.md). Use an empty copy. Run the interactive examples separately to avoid mixing sample data.
- `--build` needs **Store** and **Build private apps**. It creates a separate private **Packline Lab**, checks seven cases and installs the passing version. It stops before publication. Choose an unused name if you adapt the example.

## Write your own Live App

1. Ask your agent to call `app_scout`, then `app_make` with an original name, description, input fields, a synchronous JavaScript function body and 3–6 test cases. [Packline](../examples/live-apps/packline.mjs) shows the full definition.
2. Include a field `{"id":"liveState","kind":"json","label":"Saved data"}` and at least one regular field. Read `JSON.parse(input.liveState)`. The first state is `{}`. Return `nextState` as an object plus at least one result field. The host supplies state to installed copies and strips `nextState` from the reply. Reserve `expectedRun` and `saveReport` for the host. Use separate apps for chain feeds.
3. Test empty and populated state, add two fresh checks via `app_test` and install the passing draft with `app_install`. Test the new private tool yourself. Pass `expectedRun: 0` on the first call. Never pass `liveState` to an installed tool.
4. Only at the owner's request, propose publication with `app_publish` and `{appId: privateAppId, icon: "orbit", category: "Productivity"}`. Review the code, fields, name and description on the phone. These become public. Remove secrets and personal details first. Tests, run history, stored state and reports stay with the owner.
5. The publishing wallet must hold **500,000 MOBYLAH**. Mobylah checks the balance and retests the app at approval. Only original, free Live Apps are supported. After approval, read `app_live_status` with the request ID and share the returned `linkPath` on mobylah.com. Existing copies keep their reviewed version if the listing is withdrawn.

### Runtime boundaries

Mobylah runs each request in an isolated JavaScript runtime. App code has no network access, external accounts, system files, host APIs, timers or direct database access. It sees its inputs and its own saved state. Code can include those values in its outputs. Review the source before using real data.

- Up to 8 fields including state, 13,000 characters of code and 32,000 bytes for the draft.
- Up to 26,000 bytes of input including stored state. Keep `nextState` within 6,000 serialized bytes and the whole returned JSON within 12,000 characters.
- For CSV export return `rows` with 1–250 objects, up to 32 columns and 64,000 encoded bytes. Files storage limits apply. The runtime has no general access to Files.
- The latest result persists. Keep separate CSV exports if you need a history. Removing an app deletes its saved state.
