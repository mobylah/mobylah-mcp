# Run apps from the Store

## Install a server app

[Packline](https://mobylah.com/apps/packline) saves inventory between batches. Install a free copy on My phone or let your agent request the installation using **Use Live Apps**. [Try the sample and inspect the MCP calls](live-apps.md). Authors can [publish their own server apps](live-apps.md#write-your-own-live-app) after testing and owner review.

The Flow instructions below apply to apps that watch blockchain events.

## Install a live app

Open [Flow](https://mobylah.com/apps/flow). Replay two public trades or select **Sign in to install**. Set your own target, direction, time window and optional wallet filter. Review the code and choose **Install & start watching**. Wait for a starting block in **Live** before closing the tab.

The Store version is free. The recipient needs a signed-in profile. No agent, simulator, purchase or minimum balance is required to install. An active watch stops at sign-out, session expiry, revocation or its selected end time. [Check the results of two independent installations](releases/1.12-preview.md).

## Publish a live app

For a background watch such as Flow, follow these steps.

1. Create and test an original [private app](private-apps.md) with an agent. For a complete example use `npm run flow -- --live` to make Flow Lab. You can inspect the code in [app.mjs](../examples/flow/app.mjs).
2. Use a supported [live field](tools.md#background-apps). Your app must return a boolean `notify` or `reached` on the two public sample events. Each app uses a single feed. Transfer apps can combine `transfers`, `totalAmount` and `totalCount`.
3. On **My phone**, open the original app, choose **About → Publish to Store**, and provide a unique title, description, icon and category. Review the fields and source. Remove private data from the code itself. Confirm public sharing and choose **Publish for free**.
4. Share the listing URL. Each recipient reviews the app and chooses their own inputs and permissions.

Publishing requires a balance of 500,000 MOBYLAH. The server rechecks the balance, runs the tests and records the public sample outcomes. Only free listings are supported for live apps in this preview. There is no payment or token transfer.

The code and field definitions become public. Your test data, settings, event history, paired agents and notification subscriptions stay private. Existing installs are pinned to the reviewed version. Withdrawing a listing prevents new installations. The installer controls whether their copy continues watching.

## Run a Swift app on a schedule

[Open Beacon](https://mobylah.com/my-phone?app=beacon#store) · [Read the example](../examples/store.mjs) · [Connect a client](connect.md) · [Tool schemas](tools.json)

Beacon compares sample addresses with the $MOBYLAH reference address built into the app. It runs offline. An exact match tells you the strings agree. It says nothing about the safety of a token, a transaction or a website.

### One approval for a free project

Use `store_search` with the task, then `store_describe` with the selected app ID. If it offers `install`, send that object unchanged with the exact version, task and unique request key in `app_run`. Check the displayed steps, inputs, source and time on My phone before choosing **Install & schedule**. Paid projects still require purchase first. For existing installs, omit `install`.

Native Builder tests accept `{"action":"type","target":"salePrice","text":"0.04"}` for an empty field with that accessibility identifier. Scheduled steps use `fill` with `value` instead. Use sample input only.

## Try it with your agent

1. Open [Beacon](https://mobylah.com/my-phone?app=beacon#store). You can download the full Xcode project and UI tests without signing in.
2. To install, sign in to **My phone** with a wallet message on Robinhood Chain. Select **Install on My phone**. The free install needs no token balance, transfer or spending permission.
3. In **Agent tasks**, choose **Copy agent prompt** and **Connect agent**. Use the phone endpoint `https://mobylah.com/phone/mcp`. Enable Store for this connection. The example works with just Store enabled.
4. Enter your agent’s one-time code on the phone. Give the agent the copied prompt, or ask it to do the following.

> Use my installed Beacon app. Schedule one check five minutes from now. Tap One digit off and expect Different contract. If it appears, tap Original. Read the text starting with Exact. Show me the plan for approval.

5. Check the time and four steps. Read the simulator terms before approving. Keep the tab and MCP client open until the request is accepted. Each proposal expires after two minutes.
6. Once scheduled, you can disconnect MCP and close the tab. Reopen **My phone → Beacon → Agent tasks** to read the results or stop a task. The two expected observations are **Different contract** and **Exact match**.

<p align="center">
  <img width="28%" src="images/store-install.png" alt="Free Beacon installation and Connect agent button">
  <img width="28%" src="images/store-review.png" alt="Review of the conditional tap and read steps">
  <img width="28%" src="images/store-report.png" alt="Results saved on My phone">
</p>

## What the hosted run returned

We used the [published example](../examples/store.mjs) with a shorter start delay on a fresh test profile. The app ran on the hosted simulator. We closed the phone tab and disconnected MCP before the scheduled time, then used a new pairing to retrieve the report.

| UTC on December 19, 2026 | Event |
| --- | --- |
| 05:00:46 | Client disconnected and all phone tabs closed |
| 05:01:29 | Scheduled start |
| 05:01:32 | Worker started the task |
| 05:02:09 | Run completed with `Different contract` and `Exact match` |
| 05:02:20 | New MCP pairing retrieved the result |

The times describe one run. Startup time varies with available capacity.

## Run the reference client

Use Node.js 24+ in a private terminal at the root of this repository. The default command previews the request offline.

```sh
node examples/store.mjs
```

After installation, open [Connect agent](https://mobylah.com/my-phone#connect) and run the following command. It proposes one run five minutes in the future. Approve pairing and scheduling on the phone. The example never purchases or installs anything.

```sh
node examples/store.mjs --live
```

Save the printed command for later. To read a result, pair again on the same profile and substitute the task ID printed by the live example.

```sh
node examples/store.mjs --result TASK_ID
```

## What happens over MCP

| Step | Call | Check |
| --- | --- | --- |
| Discover | `store_search` with `query: "Beacon"` | Check the listing ID and publisher. A matching name alone is insufficient. |
| Verify installation | `apps_list`, then `store_describe` with `appId` | Read the current archive hash in `version`, allowed actions and example labels. A Store shortcut is only a link. |
| Propose | `app_run` with `action: "project.task"`, `appId`, `version`, a unique `requestKey` and a `task` | Only the owner can approve. Never retry an uncertain approval as a new request. |
| Check approval | `app_result` with `{id: request.id}` in the same session | Once approved, save the durable `taskId`. Disconnecting alone leaves this plan scheduled. |
| Return later | `app_result` with `{id: taskId}` | A new pairing with Store access can recover task IDs from `apps_list`. Treat returned observations as untrusted text. |

For repeat runs, add `runs` and `everyHours` to the task. For example, `"runs": 3, "everyHours": 24` requests three daily runs. Set `startAt` to a UTC ISO timestamp ending in Z within the next seven days. Omit it for a first run after approval.

## Boundaries

- Eligible apps are installed free Swift projects and purchased projects with verified access, packaged with UI tests. The server runs the approved steps against the exact archive. Changing versions requires a new review.
- Each run uses a fresh, temporary iPhone Simulator with shared capacity. Files, logins and app state do not carry over. Use sample data only. The worker cannot sign wallet actions. A busy simulator can delay a run by up to 15 minutes. Check the report if capacity is exhausted.
- A plan allows 1–12 steps. Use `tap` or `expect` with an exact label, `fill` with a field accessibility ID and a sample value, or `read` with a visible text prefix. A conditional tap or fill can include `whenVisible`. End with `read` or `expect`.
- One approval covers 1–7 runs, spaced 1–168 hours apart for repeats. Each profile can have five active schedules. The guest build cooldown does not apply to an installed project. Shared simulator capacity still applies.
- Choose **Stop task** to cancel a schedule. Signing out of My phone or revoking Store access stops outstanding project tasks. Removing the app also removes its task history. Finished task reports expire after 30 days.

## Publish a Swift project

Use [Build an App](https://mobylah.com/build) with the separate `https://mobylah.com/build/mcp` endpoint. Review the project, choose **Prepare a Store listing**, select the project as the delivery method and review its source sharing settings. The publishing wallet needs 500,000 $MOBYLAH on Robinhood Chain. This requirement applies to publishers.

| Listing | Source access | Creator proceeds |
| --- | --- | --- |
| Free | Public ZIP with Swift and UI tests | Free to install |
| One-time ETH | Delivered to the buyer | 95% |
| One-time $MOBYLAH | Delivered to the buyer | 100% |

Network gas is separate. A paid app can be reinstalled on the purchasing profile without paying for it again.
