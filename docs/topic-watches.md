# Topic Watches

[Open Shortlist](https://mobylah.com/apps/shortlist) · [Pair your agent](connect.md) · [MCP example](../examples/connected/run.mjs) · [Hosted check](releases/1.20-preview.md)

> Watch Hacker News for MCP. Let me know when a new story about building a server appears. Keep the original discussion link.

## On your phone

1. Install **Shortlist** from the Store and open **Agent**. If a search has finished, choose **New search**.
2. Choose **Watch for new matches**, **Hacker News stories**, and the public topic `MCP`. To watch the newest stories across topics, enter `*`.
3. Under **Include**, choose **All results**, **Show HN** or **Ask HN**. For npm, choose all, stable versions or prereleases. For a narrower watch, turn on **Ask the agent to filter results** and describe your goal. Leave it off to save all candidates considered on each check.
4. Pick a duration and interval. **Notify me on this device** enables Web Push where supported. On iPhone, add My phone to the Home Screen and open it there first. Leave CSV off unless you need files.
5. Confirm and select **Start watch**. The first successful check establishes a baseline without importing results. After that, you can close the tab and disconnect MCP. Stay signed in.
6. Open the notification or return to Shortlist. View source links and recent activity. Choose **Stop watching** to cancel future checks.

## With an agent

Use Node.js 24 or later. From the repository root, run the following commands in a private terminal.

```sh
npm run shortlist
npm run shortlist -- --watch
```

The first command verifies the public listing and required MCP tool names without connecting a phone. The second uses a fresh Shortlist. Approve **Store** and **Use Live Apps** on [My phone](https://mobylah.com/my-phone#connect), then review any install and watch requests. The example watches `MCP` on Hacker News every 15 minutes for up to a day, with in-app history only. The client exits after confirmation. To read your results in a fresh session, run `npm run shortlist -- --status`.

For a goal with push alerts, use the installed `local.*` ID and latest `run` from `app_live_status`. The owner must be present to approve a proposal. Never put a private term in `query`.

```js
const pending = await phone.call('app_monitor', {
  appId: state.appId, expectedRun: state.run,
  field: 'feed', constants: {},
  source: 'hn', query: 'MCP',
  goal: 'Find stories about building an MCP server',
  minutes: 1440, everySeconds: 900, notify: true, saveReport: false
})
// Wait for the owner to approve the exact settings on My phone.
const decision = await phone.call('app_live_status', { id: pending.id })
if (decision.status !== 'scheduled') throw Error('Check approval on My phone.')
```

On reconnect, read the installed copy with `app_live_status({ id: state.appId })`. The `worker.watch` object includes `baselineAt` once ready, `checks`, total saved item `count`, up to 12 recent `matches` and the latest push status when enabled. `worker.history` separately holds the last 12 checks, including quiet checks and skips. Starting a new search archives a summary of the last one. Files and the app's own memory have separate lifetimes.

## Previous searches

Open **Agent → Previous searches** or call `app_history` with the same local id. The response contains `appId` and `previous`, newest first. Each entry holds the public topic, source, filter, last check time, counts and up to 12 recent matches with source links. There are up to eight earlier searches on this installed copy. The current search stays in `app_live_status`. A run stopped before its first successful check takes no archive slot. Uninstalling removes the archive.

```sh
npm run shortlist -- --history
```

## Source filters

The optional `app_monitor` field `filter` defaults to `all`. On `hn`, `show` and `ask` request the corresponding story category and require a matching title prefix. On `npm`, `stable` and `prerelease` select versions without and with a prerelease suffix respectively. They filter the versions returned by search. Early builds absent from those results will be missed. Filters run before the model and never change the goal.

```sh
npm run shortlist -- --show
```

This requests a one-day watch on a fresh Shortlist, every 15 minutes, with the Show HN filter on all topics. It needs your review. It saves matches in the app with push and CSV off.

## Scope and limits

- The server polls a public search API for npm packages (`npm`) or Hacker News stories (`hn`). The source receives the public topic and, for filtered matches, the selected ID. The selection goal stays on Mobylah. Keep secrets out of every field.
- Each check reads up to 12 search hits and considers up to six fresh candidates. A new npm release is identified by name and version. Hacker News uses story IDs and publication time. Delayed indexing, ranking changes, busy feeds and missed polls can hide results. A watch is a sample of search results.
- With an empty goal, all considered candidates go into the app as `mode: "feed"`. With a goal of 8–180 characters, the [hosted model](agent-workers.md) can select one or skip the batch. Only the selected item gets a detail lookup and reaches the app as `mode: "choice"`. Skips stay quiet. Treat external results as untrusted.
- Choose 5–10,080 minutes, limited by your sign-in. The first check is due after 15 seconds. Allow time for at least one follow-up. Checks are 5 minutes to 24 hours apart, with intervals down to 60 seconds for watches of up to 10 minutes. Source failures can retry twice. Capacity delays can extend the interval. Each watch reserves its first check up front and draws on the shared [hourly budget](connected.md#lifetime-and-output) as subsequent checks come due.
- An active watch reserves this copy of the app. Signing out, removing Store permission, uninstalling or session expiry ends access. A stop cancels pending work. Requests already sent cannot be recalled. CSV export requires valid rows and free space. An app or export failure stops the watch and rolls back that check.
- Push is optional. The notification contains a generic message. Open the app to read the actual match. `accepted` means the push provider accepted the alert. `delivered` means the browser service worker acknowledged displaying it. This does not prove that someone read it. If the subscription changes, start a new watch to bind the new device.
