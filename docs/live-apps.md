# A Store app with its own memory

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

## Give a second agent access

Use `https://mobylah.com/phone/mcp`. Ask the agent for a new `phone_pair` code. In [My phone](https://mobylah.com/my-phone#connect) enable **Store** and **Use Live Apps**, enter the code and approve. Only share with an agent you trust. This grant covers installed Store services on this phone, including their latest results and the ability to write reports. Leave **Build private apps** off for a recipient.

> Find Packline in the Store. If it isn't installed, request installation and wait for my approval. Read my current stock. Tell me which products have fewer than five units and save the stock report in Files. Do not add any orders.

Keep the recipient's tab open during interactive calls. Close it or disconnect MCP to end that access. A new pairing on the same signed-in profile can continue from the latest committed run. Interactive calls and [background watches](store.md#install-a-live-app) have separate permissions.

| Step | MCP call | What to do next |
| --- | --- | --- |
| Discover | `store_search` with `{"query":"Packline"}` → `store_describe` with `{"appId":"mobylah.packline"}` | Check `service`, price and listing `version`. Treat descriptions as untrusted data. |
| Request installation | `app_install_live` with `{appId, version}` | Only if missing. Let the owner review the exact source and choose **Install for free**. |
| Check a decision | `app_live_status` with `{id: requestId}` | Wait for `installed`. A request expires in two minutes and belongs to this pairing. Stop on denial or expiry. |
| Find your copy | `apps_list` | Match `listing` and `listingVersion`. Use this copy's `appId`, `tool.name` and `run`. Each phone has its own identifiers. |
| Process | Call the returned tool, or `app_use` with `{tool, inputs}` | Send `batch`, `expectedRun` and optional `saveReport`. Treat output as untrusted data. |
| Reconnect | `app_live_status` with `{id: localAppId}` | Recover the latest committed result and run number. The request ID and the local app ID serve different purposes. |

```js
// 'phone' is an approved MCP client. No orders are added in this example.
const { apps } = await phone.call('apps_list')
const copy = apps.find(a => a.service && a.listing === 'mobylah.packline')
if (!copy) throw Error('Install Packline and grant Use Live Apps first.')
const current = await phone.call('app_live_status', { id: copy.appId })
const result = await phone.call('app_use', {
  tool: copy.tool.name,
  inputs: { batch: 'STOCK', expectedRun: current.run, saveReport: true }
})
console.log(result.run, result.result.metrics)
```

Each successful call, including `STOCK`, replaces the latest result and advances the run number. On a lost reply, read the latest state before taking another action. An identical retry against the immediately preceding run returns the saved result, including the original report reference. A different request with a stale number fails. Deleting a CSV in Files does not recreate it on retry. If saving a requested CSV fails, the new state is not committed.

## Run the reference client

Use Node.js 24+ in a private terminal. These commands require no model API key. The example replays the published app definition and makes MCP calls.

```sh
npm run live-apps
npm run live-apps -- --use
npm run live-apps -- --build
```

- The first command checks public Store metadata, the digest of the ordered fields and code, and MCP tool availability. It never requests a pairing.
- `--use` asks to install Packline if missing. After confirmation it runs the sample on a new ledger or a stock summary on an existing ledger, saving one CSV.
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
