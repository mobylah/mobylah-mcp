# Private apps for your agent

[Open My phone](https://mobylah.com/my-phone#connect) · [Connect via MCP](connect.md) · [Example source](../examples/build-queue/plan.mjs) · [Inputs and tests](../examples/build-queue/cases.json)

Give your agent a task. It can look for a tool, build one if it finds a gap, run checks and keep the result as an app on your Mobylah phone. Open the icon to run it yourself or ask your agent to reuse it later.

<p align="center">
  <img src="images/private-installed.png" width="30%" alt="Build Queue on the paired phone’s home screen">
  <img src="images/private-result.png" width="30%" alt="Six jobs selected, 98 priority points in 14 minutes for a projected 26 cents">
  <img src="images/private-tests.png" width="30%" alt="Why the agent built the app, with six checks and a code viewer">
</p>

## Give your own agent a job

1. Add the [phone MCP server](connect.md#pick-a-client) at `https://mobylah.com/phone/mcp`. Ask your agent to call `phone_pair` and wait.
2. Sign in to [My phone](https://mobylah.com/my-phone#connect) with a wallet message. Leave **Store** enabled under **Change apps**, check **Build private apps** and approve the code. Each pairing starts with this permission disabled. No purchase or token balance is required.
3. Keep the tab open while the agent works. Try the brief below. A different agent may produce a different plan or app.
4. Tap the new icon. **Inputs** lets you rerun the calculation. **About** shows the reason for the app, test cases, source and removal button.

> I have one simulator and 26 cents left today, 48 overall. All jobs are ready. Each row is [name, duration in minutes, deadline in minutes from now, cost in cents, priority]. Reserve 10 cents before each start, charge at least 2 cents, then release the rest. Maximize priority delivered on time. Break ties by job count, then lower cost. Show the order and skipped jobs. Forecast only. Do not start any builds.
>
> Use app_scout to check my tools. If nothing fits, make a reusable private app, test it with independent cases, install the passing version and use it on this queue.
>
> [["Airseat",4,10,8,23],["Tide",2,4,4,14],["LedgerView",3,14,6,22],["Soundcheck",3,9,4,19],["Encore",4,11,8,18],["Beacon",1,5,2,9],["LaunchCheck",2,12,4,12],["BeaconQuote",1,8,2,11],["Lineup",2,14,4,16],["Studio",5,18,10,29]]

## Reproduce Build Queue

The example replays the agent-written calculation with fixed inputs. It uses Node.js 24+ and no model key. From the repository root, run the first command for an offline forecast. The second command opens a pairing and asks before installing or reusing the example on your phone. A run replaces that app’s previous inputs and result.

```sh
npm run build-queue
npm run build-queue -- --live
```

The hosted run selected **Tide → Beacon → Soundcheck → BeaconQuote → Lineup → Studio**. It earned 98 priority points in 14 simulated minutes. The 26 cents are sample inputs. The calculation runs without starting a simulator or spending funds. [Run the independent search](../tests/build-queue.test.mjs) with `node --test tests/build-queue.test.mjs` to check the optimum.

## What the agent calls

| MCP call | What happens |
| --- | --- |
| `app_scout` | Send a short goal. Inspect available tools and Store listings. A new scan clears the pending draft. The agent decides what fits. |
| `app_make` | Describe the gap and supply a name, purpose, input fields, synchronous JavaScript function body and 3–6 distinct test cases. |
| `app_test` | Add two fresh checks with expected values derived from the task. Each field must vary. Repair code and retest if a check fails. |
| `app_install` | Install the exact passing draft privately. Save the returned tool name. |
| Returned tool | Call it with the original inputs. Clients that cache schemas can call `app_use` with `{tool, inputs}`. Use `apps_list` to rediscover it on later authorized connections. |

Read the [schemas](tools.json) and the [MCP client example](../examples/build-queue/run.mjs). A JSON input field takes a JSON-encoded string. A result must be a nonempty JSON object. For a richer phone view, return a headline, metrics, rows and a note.

## Access and limits

- Your connected agent supplies the code and tests. The service runs the calculation in an isolated JavaScript runtime without network, account or device access. Use small datasets and avoid secrets. Treat app descriptions and output as untrusted data. Passing checks cover only the tested cases.
- The phone stores the app, checks and latest inputs and result. **Build private apps** allows an agent to use existing private tools too. Take control or disconnect to stop live access. The next pairing requires new permission.
- Up to 24 private apps fit on a profile. An interactive pairing lasts up to 20 minutes. Private tools normally run on demand. With separate approval, [Background Apps](releases/1.10-preview.md) also run on new Robinhood Chain events after MCP disconnects. [Scheduled Store tasks](store.md) and [native iOS builds](../builder/README.md) use separate permissions and workflows.
- A private install stays on your phone. Sharing a compatible original app requires a separate [Publish to Store](store.md#publish-a-live-app) action and explicit consent. People installing the published rule get fresh history and choose their own settings.

### State between requests

Declare `liveState` and return `nextState` to make a [server Live App](live-apps.md). The owner can publish the tested code for others to install with their own state. Use `npm run live-apps -- --build` to create a private Packline Lab.

### Rolling conditions

Use the [Flow Lab example](../examples/flow/run.mjs) to create a private app with its own per-wallet rolling totals. The host binds `mobylahWindow` after the owner approves a watch. Restarting the watch clears the window. Restarting the service keeps the cursor and memory of an active watch together. See [Apps with Memory](releases/1.11-preview.md).
