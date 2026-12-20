# Connected Apps

[Install Shortlist](https://mobylah.com/apps/shortlist) · [Open Files](https://mobylah.com/my-phone#files) · [Reference client](../examples/connected/run.mjs)

A Live App can receive fresh search results on a schedule. The phone owner chooses the public topic, the source, how many checks to run and where to save results. One server-side connection belongs to one installed copy.

For **Let the agent pick**, follow [Agent Workers](agent-workers.md). The hosted model selects or skips a record, and the API can also receive the selected ID.

## Try it in the browser

1. Install **Shortlist** on My phone. Sign in with a wallet message if prompted. The installation is free.
2. On the **Agent** tab, select **Hacker News stories**. Use `playwright` as the public search and **Import new results** as the action.
3. Select one check and **Save CSV in Files**. Confirm public search access and choose **Connect feed**.
4. Once the app shows an active search, close the tab. Stay signed in. The first check starts after at least 15 seconds.
5. Reopen Shortlist. Expand a check to inspect candidates, then open its CSV. Use **Stop checks** to cancel an active connection.

## Try it through MCP

Use Node.js 24 or later in a private terminal. Run these commands from the repository root.

```sh
npm run shortlist
npm run shortlist -- --connect
npm run shortlist -- --status
```

The first command checks the public Store edition and phone tools without pairing. The second requests a free installation if needed and a single search on a fresh copy. Open [Connect agent](https://mobylah.com/my-phone#connect) and enable **Store** and **Use Live Apps**. Approve installation and API access separately. After confirmation the client exits. Use the third command later to read the result through a new pairing. It never installs an app.

### Bind an input

Read `app_live_status` with the installed `local.*` identifier. Submit the resulting run number and all other required fields. The example assumes `phone` is a paired client and `state` is the result of `app_live_status`.

```js
const pending = await phone.call('app_connect', {
  appId: state.appId, expectedRun: state.run,
  field: 'feed', constants: {}, source: 'hn', query: 'playwright',
  runs: 1, everySeconds: 30, saveReport: true
})
// Wait for approval in My phone before checking.
const confirmation = await phone.call('app_live_status', { id: pending.id })
if (confirmation.status !== 'scheduled') throw Error('Check phone approval.')
await phone.close()
```

A request ID works only on the original pairing. Reconnect and use the installed app ID to read `worker.history`. A check can finish without advancing the app's `run` if no unseen results were found.

## Data available to the app

The host issues bounded HTTPS reads. The app receives a JSON **string** in one declared `json` or `multiline` field. Parse it with `JSON.parse(input.feed)`. The object has `source`, `query`, `mode` and `items`. Feed mode sends up to six previously unsaved records from the current search. Each has `id`, `title`, `summary` and a reference `url`. Provide fixed `constants` for every other regular field. Mobylah supplies the private `liveState`. App code cannot set URLs, headers or credentials.

| Source | Provider | Additional fields |
| --- | --- | --- |
| `hn` | [Hacker News search by date](https://hn.algolia.com/api) | Story points and comment count |
| `npm` | [npm public registry](https://registry.npmjs.org/) | Package version |

The provider receives the search topic. Use public terms only. Never include credentials, contact details or private data. Treat all returned text and links as untrusted. Reading a package description never installs it.

For longer observation, [Topic Watches](topic-watches.md) only save matches that appear after the first check. The schedule and budget rules below describe finite searches.

## Lifetime and output

- Select 1–8 checks. The interval after a check finishes ranges from 30 seconds to 24 hours. Capacity or retries can delay a check.
- Only one schedule, file trigger or connection can control the same copy at once. Stop the existing automation before starting another one. Manual changes are locked during API checks.
- One connection remembers previously saved IDs until that search ends. Starting a new search saves a [summary of the previous search](topic-watches.md#previous-searches) and resets the duplicate check. Shortlist keeps a separate recent list in its app memory. Saved CSVs stay in Files.
- The app result, memory and optional CSV commit together. A CSV needs valid output rows. Source errors can retry twice. The app shows the failed stage if checks stop.
- Closing a tab or disconnecting MCP leaves an approved search active. Signing out of the authorizing session, removing Store permission, session expiry or deleting the app ends access. A stop prevents new commits. A request already sent to a provider cannot be recalled.
- Capacity is shared. Up to 16 checks per phone and 180 across the service can be reserved in a rolling hour. Starting a connection reserves its whole batch, even if you stop early.

[Live Apps](live-apps.md) · [All tools](tools.md) · [1.18 preview](releases/1.18-preview.md)
