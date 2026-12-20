# Agent Workers

[Open Shortlist](https://mobylah.com/apps/shortlist) · [See a hosted run](releases/1.19-preview.md) · [MCP client](../examples/connected/run.mjs)

Give the search a goal. Each check can pick one unseen result, look up its details and pass it to your installed app. If nothing fits, the check can finish without changing the app. Your original MCP client can be offline.

For a quiet first check and alerts on fresh results, use [Topic Watches](topic-watches.md).

## Try it in Shortlist

1. Install the free app, or open your copy. Select **Agent** and **New search** if you already have a result.
2. Choose **npm packages**, public search `playwright` and **Let the agent pick**.
3. Enter `Find tools to control a Playwright browser via MCP or CLI`. Set **Checks** to 2 and **Interval** to 30 seconds.
4. Select **Save CSV in Files** and approve the search. Choose **Start agent**. You can close the browser after the active schedule appears. Stay signed in.
5. Come back to **Agent**. Open the selected package, expand each check to see alternatives, or open the CSV in Files. To end a pending run early, choose **Stop checks**.

The same app can search Hacker News. For example, use the public topic `playwright` and the goal `Fix flaky browser tests` to look for a discussion. Try a different goal on the same topic to see how the choices change.

## Use your own MCP client

On [My phone](https://mobylah.com/my-phone#connect), select **Store** and **Use Live Apps**. On a fresh installation you can ask a paired agent to do this.

> Install Shortlist if needed. Ask me to approve two public npm checks for playwright, at least 30 seconds apart. Find tools to control a Playwright browser via MCP or CLI. Save a CSV for each selected result. Confirm the worker is scheduled before disconnecting.

The reference client can also request this exact workflow in a private terminal.

```sh
npm run shortlist -- --worker
# After approval and the background checks, start a new pairing to read results.
npm run shortlist -- --status
```

For a custom client, read `app_live_status` with the installed ID. Use the latest run number. The host checks the installed revision a second time during approval.

```js
const pending = await phone.call('app_worker', {
  appId: state.appId, expectedRun: state.run,
  source: 'npm', query: 'playwright', field: 'feed', constants: {},
  goal: 'Find tools to control a Playwright browser via MCP or CLI',
  runs: 2, everySeconds: 30, saveReport: true
})
// Wait for the owner to approve on the phone.
const reply = await phone.call('app_live_status', { id: pending.id })
if (reply.status !== 'scheduled') throw Error('Check owner approval.')
await phone.close()
```

The approval belongs to this installation and session. Follow the [limits and cancellation rules for connections](connected.md#lifetime-and-output). Queueing, file triggers and manual writes cannot take over this copy while the connection is active.

## What runs on the server

The paired agent proposes the goal. Mobylah runs a hosted Qwen3 0.6B model with restricted output for each check. The original chat and MCP connection do not need to stay alive.

- The provider receives the public topic and, after a choice, a public record ID. Keep secrets out of the query and goal. The server stores connection settings and history in the phone's encrypted app storage. A pairing with permission to use the app can read the current worker history.
- The host asks for 12 records and considers up to six unseen candidates. The model receives the goal, candidate text and recent selections. It can return one index or skip. A separate relevance check can veto its choice. No other candidate is silently substituted.
- The host looks up the selected public record on the same provider. For npm, that includes the latest version, declared license, dependency count and deprecation flag when available. For Hacker News, it fetches the story, points, author and reply count. It never downloads or executes the package.
- Only selected items reach the installed app. It receives a JSON string containing `source`, `query`, `items` and `mode: "choice"`. One selected record can update memory and create a CSV. The app receives no external network access or model tools.
- Reconnect with the same phone. `app_live_status` for its `local.*` ID returns `worker.history`. Each entry includes the search time, candidate IDs, action and saved records. A selected item also includes decision and detail times. Times are Unix milliseconds. Check for `skipped` or `no new results` before expecting a report. A model outage is an error and can trigger a retry.
- This is a bounded choice among search results. The worker cannot open arbitrary URLs, send messages, sign transactions or make purchases. A selection can be wrong. Review the linked source before relying on it.
