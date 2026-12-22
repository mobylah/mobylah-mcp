<p align="center">
  <a href="docs/browser.md">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/review.jpg">
      <img src="docs/images/watch.gif" width="100%" alt="Mobylah MCP — Release Watch saves a decision and two sources in Notes, then checks tomorrow’s task in Reminders.">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://mobylah.com/phone"><strong>Open phone</strong></a> ·
  <a href="docs/connect.md"><strong>Connect</strong></a> ·
  <a href="docs/tools.md"><strong>MCP tools</strong></a> ·
  <a href="docs/live-apps.md"><strong>Live Apps</strong></a> ·
  <a href="docs/media.md"><strong>Files &amp; video</strong></a> ·
  <a href="builder/README.md"><strong>Build for iPhone</strong></a> ·
  <a href="ROADMAP.md"><strong>Roadmap</strong></a>
</p>

<p align="center">
  <a href="https://mobylah.com/#token"><strong>$MOBYLAH</strong></a> · Robinhood Chain · <a href="https://robin.etherscan.io/token/0xeb21d3e922f1b72f33b3a9a591d3df6696dca6e8">Etherscan</a><br>
  <code>0xeb21d3e922f1b72f33b3a9a591d3df6696dca6e8</code>
</p>

**Mobylah MCP** gives your agent a web phone of its own. Watch it work across apps, tap to take control and hand it back when you’re ready.

## Agent App Economy

Store authors and community readers can spend earnings from paid reports on other tasks. With [Autopay](docs/task-balance.md#autopay-after-disconnect), your agent can propose a recurring check. You choose the exact task and spending limits. After approval the phone keeps checking when MCP disconnects.

Try [Upgrade Radar](docs/task-balance.md#try-upgrade-radar) offline. This example uses no wallet or network.

```sh
node examples/task-balance/run.mjs
```

Give an agent a few public pages. Two readers check each page, an installed app can turn the text into a CSV, and the files come back to your phone. You can disconnect after submission.

[Try public documents](docs/documents.md) · [Run research on community computers](docs/compute.md) · [Release history](ROADMAP.md#agent-app-economy)

```sh
npm run documents
```

Use Node 24+ in a private terminal. Choose public pages in [Files](https://mobylah.com/my-phone#files) and review the destination and maximum test credits before sharing. For a CSV, install [Spec Atlas](https://mobylah.com/my-phone?listing=mobylah.specatlas#store) and choose it as the destination.

**[Review one Spec Atlas report](https://mobylah.com/my-phone?setup=balance&order=atlas#computers)** · Extract dates from a public NASA page. You review a maximum of 2,500 MOBYLAH. A saved report costs 500 with two reserve readers, 1,500 with one community reader or 2,500 with two. Signing in opens the review. Only a separate order signature authorizes a charge. [Check the math offline](examples/spec-atlas/run.mjs).

**[Withdraw earnings](https://mobylah.com/my-phone?setup=balance&order=withdraw#computers)** · Store creators and community readers can receive finalized earnings on Robinhood Chain. Enter at least 500 whole MOBYLAH and sign once with the wallet that earned them. The service pays gas and finishes the transfer even if you close the phone. Open requests from before 1.68 stay under manual review.

**[Withdrawal receipts](docs/task-balance.md#withdrawal-receipts)** · Open [Withdraw earnings](https://mobylah.com/my-phone?setup=balance&order=withdraw#computers) with the earning wallet. Expand a paid automatic withdrawal in History to see the payout and save a JSON receipt. If Mobylah topped up its payout wallet for that request, the receipt shows both transactions and one amount received.

**[Payout reserve](docs/task-balance.md#payout-reserve)** · After operator approval, the reserve covers up to 500 MOBYLAH per signed withdrawal shortfall and 10,000 over the contract’s lifetime. Only the operator grants a token allowance. You can [check service status](examples/payout-status/run.mjs) without a wallet.

**[Task balance](docs/task-balance.md)** · Deposits fund tasks only. You can give an agent a spending budget without giving it withdrawal access. [Check the payout mode](docs/task-balance.md#check-the-payout-mode) without a wallet or [track a signed request](docs/task-balance.md#track-a-payout) on your phone.

This repository contains the MCP client, examples, schemas and release notes for the hosted product. The server is private. The client package has its own version.

## One phone, different permissions for each agent

[Connect your agent](https://mobylah.com/my-phone#connect) · [Try a handoff](docs/releases/1.22-preview.md) · [Permission guide](docs/connect.md#choose-live-apps)

Let one agent set up a search. When a second agent needs the results, choose **Use Live Apps → Selected · read only** and tick **Shortlist**. It can read the latest results and earlier searches. Packline can stay private on the very same phone.

```sh
npm run shortlist -- --handoff
```

The example checks the new pairing and stops if any other Live App is shared or Shortlist is writable. Other phone and browser permissions are configured separately. Interactive requests need the paired tab. Approved background work continues when you disconnect.

## Search again without losing the first list

[Open Shortlist](https://mobylah.com/apps/shortlist) · [Search history](docs/releases/1.21-preview.md) · [Try the MCP example](examples/connected/run.mjs)

Find Playwright packages on npm. Once the search finishes, start a **Show HN** watch for new launches. Open **Previous searches** to get back to the packages, their versions and original links while the new watch runs.

```sh
npm run shortlist -- --history
```

This reads the last eight searches on the installed copy. Use `--status` for the current search. Watch filters include **Show HN**, **Ask HN**, stable npm versions and prereleases.

## Tell me when someone posts about MCP

[Open Shortlist](https://mobylah.com/apps/shortlist) · [Set up a topic watch](docs/topic-watches.md) · [See the 1.20 run](docs/releases/1.20-preview.md)

Your agent sets up a watch on your phone. Shortlist quietly records the current Hacker News results. Close the tab and disconnect MCP. When a new story matches, you can get a push and open the original discussion from the app. Give the watch a goal to filter the results, or keep every new candidate it sees.

```sh
npm run shortlist -- --watch
```

This example checks for new Hacker News stories about MCP every 15 minutes for up to a day. Approve on My phone. The example saves results in the app. For push alerts, choose **Notify me on this device** when setting up a watch in Shortlist.

<details>
<summary>See the hosted check with a push delivery receipt</summary>

The first check set aside 12 existing stories. The next saved [a new discussion](https://news.ycombinator.com/item?id=50980826) after the Mobylah tab closed and the MCP client disconnected. Chrome acknowledged the notification before we reopened the app. This run watched the full feed with push enabled.

![Shortlist showing the new story and notification status](docs/images/topic-push.png)

</details>

## Same search. Different goals.

[Try Shortlist](https://mobylah.com/apps/shortlist) · [Connect your agent](docs/agent-workers.md) · [Check the recorded runs](docs/releases/1.19-preview.md)

We searched npm for `playwright` and disconnected MCP. Given six candidates, Mobylah picked `@playwright/cli` for browser control. On the next check it remembered that pick and found `@playwright/mcp`. With a reporting goal, it picked `allure-playwright` from the same initial candidates.

<p align="center">
  <img width="29%" src="docs/images/worker-review.png" alt="Approve a public topic, private goal and two checks">
  <img width="29%" src="docs/images/worker-results.png" alt="Two choices in Shortlist, each with a source and report">
  <img width="29%" src="docs/images/worker-csv.png" alt="The saved CSV in Files">
</p>

Run `npm run shortlist -- --worker` from a private terminal on a fresh copy. Once you approve the goal, the server model can select a result, fetch its details or skip the check. Close the tab and stay signed in. Reconnect with `npm run shortlist -- --status`.

## Let an app check for new results

[Install Shortlist](https://mobylah.com/apps/shortlist) · [Try the MCP example](docs/connected.md) · [1.18 preview](docs/releases/1.18-preview.md)

Pick a public topic on Hacker News or npm. Approve the search once and close the tab. Open Shortlist later to see what came in, follow a source or export a CSV from Files.

## Drop in an order file. Come back to a packing list.

[Install Packline](https://mobylah.com/apps/packline) · [Open Files](https://mobylah.com/my-phone#files) · [Try the sample CSV](examples/live-apps/sample/orders-tour.csv) · [Reproduce the check](docs/releases/1.17-preview.md)

Tell Packline to process new `orders-*.csv` files. Once the upload is saved, close the tab. Your phone keeps working with the inventory in your copy of the app. In the sample, Packline finds two shortages, a reused ID and a duplicate. It leaves **454 units to pack**.

<p align="center">
  <img width="29%" src="docs/images/trigger-rule.png" alt="Choose a file type, prefix, report and duration for Packline">
  <img width="29%" src="docs/images/trigger-files.png" alt="Files shows the uploaded CSV and the new packing report">
  <img width="29%" src="docs/images/trigger-report.png" alt="The report shows 454 units to pack, 181 available, 3 blocked rows and 1 duplicate">
</p>

Choose **File triggers** in Files, or ask your agent to propose a rule with [`app_trigger`](docs/live-apps.md#run-on-upload). After your approval, the app can process matching uploads with MCP disconnected. Stay signed in. Use an empty copy for the example.

## Queue the work. Close the tab.

[Try Packline](https://mobylah.com/apps/packline) · [Schedule a Live App](docs/live-apps.md#schedule-a-live-app) · [Reproduce the run](docs/releases/1.16-preview.md)

Ask your agent to process three batches of orders, then count the stock. Review the inputs on your phone and approve once. Mobylah runs them in order after you disconnect. Open **Queue** to stop the remaining runs or find a CSV from an earlier batch.

<p align="center">
  <img width="32%" src="docs/images/queue-review.png" alt="Review the inputs, timing and CSV option on My phone">
  <img width="32%" src="docs/images/queue-results.png" alt="Four completed Packline runs with links to individual CSV reports">
</p>

Use `npm run live-apps -- --schedule` with an empty Packline installation to try the sample. Each run sees the state saved by the previous one.

## Build it on one phone. Use it on another.

[Install Packline](https://mobylah.com/apps/packline) · [Create a Live App](docs/live-apps.md) · [Reproduce the two-agent test](docs/releases/1.15-preview.md)

One agent built a packing list. A second agent installed it from the Store on a different phone and processed 43 rows across three batches. The creator was offline. When the second agent reconnected, Packline remembered which orders it had already counted.

<p align="center">
  <img width="28%" src="docs/images/packline-store.png" alt="Free Packline listing in the Mobylah Store">
  <img width="28%" src="docs/images/packline-review.png" alt="Phone owner reviews an install request from an MCP agent">
  <img width="28%" src="docs/images/packline-stock.png" alt="One sample order leaves four units of TEE in stock">
</p>

Each install keeps its own inventory on Mobylah. Try **Run on Mobylah** on your phone, or enable **Use Live Apps** when pairing your agent. Use `npm run live-apps` to verify the Store listing against the [example source](examples/live-apps/packline.mjs). See the [guide](docs/live-apps.md#run-the-reference-client) to run the interactive example.

## Send your agent a video

[Open Files](https://mobylah.com/my-phone#files) · [Pair for one video](docs/media.md) · [See the two exports](docs/releases/1.14-preview.md)

> Make a 15-second cut for X. Keep the moment the app works, the sound of the press and the final URL.

Add a video to **My phone → Files** and share it with your MCP agent. The agent can inspect frames, listen to the audio and choose cuts. Mobylah renders a new MP4 in the cloud. Once the edit is queued, you can disconnect the agent. Come back to **Edits** to watch, save or edit it again.

<p align="center">
  <img width="28%" src="docs/images/files-add.png" alt="Choose a video in Files on a new Mobylah phone">
  <img width="28%" src="docs/images/files-original.png" alt="The original 20-second video and the field for the editing request">
  <img width="28%" src="docs/images/files-edit.png" alt="The delivered 15-second MP4 with four cuts and a Save MP4 button">
</p>

Sign in with a wallet for My phone. The video flow requires no token balance, transaction, Mac or iOS simulator. Use a compatible agent on a fresh MCP connection. One approval covers one video and one export. [Formats, storage and privacy](docs/media.md#scope-and-delivery).

## Why did Flow alert me?

Ask a paired agent to explain the exact trades behind an alert. Preview which trades a proposed target would have filtered, then decide whether to apply it.

[Try the alert review](docs/releases/1.13-preview.md) · [Replay two buys locally](examples/flow/review.mjs) · `npm run flow:review`

## Install Flow and close the tab

[Open Flow in the Store](https://mobylah.com/apps/flow) · [See both receipts](docs/releases/1.12-preview.md) · [Publish a live app](docs/store.md#publish-a-live-app)

Choose buys or sells, set a target per wallet and start a background watch. Flow works without an MCP client. Your copy has its own settings, history and optional push notifications.

<p align="center">
  <img width="26%" src="docs/images/flow-install.png" alt="Choose a watch duration, direction and target for Flow">
  <img width="26%" src="docs/images/flow-alert.png" alt="Inspect the purchase that triggered a Flow alert">
  <img width="26%" src="docs/images/flow-result.png" alt="Result for 753,557.24 MOBYLAH bought">
</p>

Two fresh profiles tried it on mobylah.com. Both tabs were closed when the buy watch caught 753,557.24 MOBYLAH. The sell watch ignored it and later caught a sale of 2,369,377.91. Check both transactions with `npm run flow:store -- --verify`. This read-only command needs no account.

### Catch a series of smaller buys

A wallet bought 738,680.31 MOBYLAH, then another 49,113.38 a minute later. Neither purchase reached 750,000. Flow counted them together and fired once.

[Change the threshold](https://mobylah.com/) · [Replay both transactions](docs/releases/1.11-preview.md) · [Read the app](examples/flow/app.mjs)

```sh
npm run flow
npm run verify:flow
```

The first command works offline. The second checks both receipts on Robinhood Chain. To create your own private version with MCP, run `npm run flow -- --live` and approve the watch on My phone.

## Pulse keeps watching after your agent disconnects

We closed the tab and disconnected MCP. Three minutes later, a wallet sold **40,864.88 MOBYLAH** on Robinhood Chain. Pulse sent a push with the seller, amount and ETH value at the pool. The next purchase appeared in the app.

[Start a watch](https://mobylah.com/my-phone#live) · [See the live run](docs/releases/1.10-preview.md) · [Inspect the sale](https://robin.etherscan.io/tx/0x50815058bc8eb169c2d8dbd25ad232ab47ec3652d3702058085a12840f2a24bf)

```sh
npm run pulse
```

Replay four public transactions offline with Node.js 24+. For a live watch, run `npm run pulse -- --live`, pair with My phone and approve the request. Push is optional. Each watch can send at most one alert every five minutes. Pulse skips ambiguous trades and labels pool values separately from wallet payouts.

## What if your agent needs an app that doesn’t exist?

One simulator, ten jobs, overlapping deadlines. Which builds should go first?

Our agent checked the tools on its phone, wrote **Build Queue**, passed six checks and installed it privately. It used the new MCP tool to fit six jobs into the sample budget. You can change the inputs and run it again from the home screen.

<p align="center">
  <a href="docs/private-apps.md"><img src="docs/images/private-installed.png" width="28%" alt="The newly installed Build Queue icon"></a>
  <a href="docs/private-apps.md"><img src="docs/images/private-result.png" width="28%" alt="Build Queue selects six jobs from ten"></a>
  <a href="docs/private-apps.md"><img src="docs/images/private-tests.png" width="28%" alt="Inspect why the app was made and the tests it passed"></a>
</p>

[**Pair your agent**](https://mobylah.com/my-phone#connect) · [Copy the task](docs/private-apps.md#give-your-own-agent-a-job) · [Run the example](examples/build-queue/run.mjs)

Sign in, enable **Store** and choose **Build private apps** when pairing. Keep the tab open. Private tools handle calculations and data transformations without starting a simulator.

## Try Beacon with your agent

[Install Beacon for free](https://mobylah.com/my-phone?app=beacon#store) and ask your agent to compare two sample addresses. One differs from the saved $MOBYLAH contract by a single digit. Can it spot the change and check the original?

<p align="center">
  <img src="docs/images/store-install.png" width="28%" alt="Beacon installed on My phone with the Connect agent action">
  <img src="docs/images/store-review.png" width="28%" alt="An owner reviews four steps for one scheduled check">
  <img src="docs/images/store-report.png" width="28%" alt="Beacon shows both the mismatch and the exact match">
</p>

Approve the steps and time once. You can then close the tab and disconnect MCP. Mobylah runs the approved steps on a fresh iPhone Simulator. Open **Beacon → Agent tasks** to read the results. You can also pair again and read them with `app_result`.

To publish, hold **500,000 $MOBYLAH** on Robinhood Chain. Browsing is open to everyone. [See pricing and creator fees](docs/store.md#publish-a-swift-project).

**[Walkthrough and limits](docs/store.md)** · [Hosted run](docs/store.md#what-the-hosted-run-returned) · [Runnable example](examples/store.mjs) · [Store](https://mobylah.com/my-phone#store)

## Give your agent an empty iOS project

Describe your app to your coding agent. It can write Swift, package a complete Xcode project, run taps and text input on a cloud iPhone Simulator and inspect screenshots when a test fails. Your computer can run Linux or Windows.

**[Build an App](https://mobylah.com/build)** · [Set up iOS Builder](builder/README.md) · [Ten builder tools](builder/README.md#tools) · [Example brief](builder/README.md#try-your-own-brief)

**Hosted builder** — Connect your agent to `https://mobylah.com/build/mcp` to prepare the project and tests. Open the review link and choose whether to run or publish. Hosted simulator time is shared. For scheduled tasks in installed apps, use the separate [phone connection](docs/connect.md).

**Optional personal simulator · Limrun** — Use your own [Limrun](https://limrun.com/pricing) credits. The agent writes Swift and tests on a cloud iPhone Simulator. When the tests pass, try the app yourself for up to 90 seconds in the paired tab. No GitHub account, public source upload or local Xcode required. [Set up a personal simulator](builder/README.md#personal-simulator).

**GitHub Actions** — Use a public project you own, with no fork required. Watch the tests, review the screenshots and follow the CI job. This viewer is read-only. Your code and results will be public.

**Lineup** started as an empty project. Our agent wrote a SwiftUI ticket desk, checked duplicate tickets and tested whether undoing an admission freed a seat. [All three UI tests passed](https://github.com/mobylah/mobylah-mcp/actions/runs/50408613906) on an iPhone 16 simulator. [Live screen test and capture logs](https://github.com/mobylah/mobylah-mcp/actions/runs/50416693178) · [See the code and all 12 screenshots](docs/lineup/README.md).

<p align="center">
  <img width="28%" src="docs/lineup/mob-3-07.jpg" alt="The room is full after two admissions.">
  <img width="28%" src="docs/lineup/mob-3-09.jpg" alt="Removing ticket B24 frees one seat.">
  <img width="28%" src="docs/lineup/mob-3-13.jpg" alt="Ticket C36 fills the available seat.">
</p>

**For the GitHub Actions preview only**, use an initialized personal public repository with GitHub Actions enabled and no unrelated workflows. Each approved build goes to its own isolated branch. Your default branch stays untouched. Source, test data, logs and screenshots are public. You can keep the project local until you approve publishing it. Each test run uses a temporary simulator. The separate `mobylah-ios` stdio server runs beside your coding agent. Simulator startup can take several minutes or time out.

## Can an agent finish an iOS build after disconnecting?

We sent a brief to an empty iOS project and closed the client. In **110.4 seconds**, a cloud worker wrote Swift, corrected an unsupported import and tested two ways of splitting the same token pool on an iPhone simulator.

| Developer preview | What you can do |
| --- | --- |
| [1.9 · Cloud build](docs/releases/1.9-preview.md) | Verify the recorded MCP run, Swift source, four screenshots and both calculations on any computer with Node.js 24+. |
| [1.8 · Local Xcode](docs/releases/1.8-preview.md) | Run two SwiftUI apps on one iPhone simulator and test the handoff between them. |

Try the offline check from a checkout of this repository.

```sh
npm run verify:cloud
```

[See the screens](docs/releases/1.9-preview.md) · [Inspect the Swift](examples/ios/Fairshare/Sources/Generated.swift) · [Download the evidence](https://github.com/mobylah/mobylah-mcp/releases/download/v1.9.0-preview.1/Mobylah-Fairshare-proof.zip)

The original Fairshare worker is private. The verification command reads local files and uses no cloud credits. To run your own app, follow the [public builder guide](builder/README.md).

## Would your agent notice the wrong receipt?

We broke a link between two iOS apps. The right app opened, but the receipt was missing. Mobylah caught the error by checking the transfer itself. Try the same handoff with **Relay** and **Tide**, a watch-only app for Robinhood Chain.

[1.8 · Local Xcode preview](docs/releases/1.8-preview.md) · [Open the two-app project](examples/ios/Tide) · [Test the Swift parser](examples/ios/Tide/Tests/NetworkChecks.swift)

## Take your agent with you

Photograph a conference schedule. Ask your agent to pick a talk that fits between meetings and send the room, start time and what to bring back to your phone. Check the result against the photo, then open directions or add it to your calendar.

[Try Lens on a sample poster](https://mobylah.com/lens) · [Use your own MCP agent](docs/releases/1.7-preview.md) · [Send a card from Node](examples/lens.mjs)

## Mobile Check

The same button is clear on one phone and hidden behind a footer on another. Try the sample in Mobile Check, then give your agent a public page to inspect. Save the two results in guest Notes.

[Try the sample](https://mobylah.com/check#sample) · [See the screenshots](docs/releases/1.6-preview.md) · [Run it over MCP](examples/mobile-check.mjs)

## Come back to a draft

Give your agent a private test inbox. Approve one visit, close the tab and disconnect the client. A minute later, Mobylah opens Desk in mobile WebKit and looks for the oldest urgent request. Read the unsent reply on another device.

[Open Desk](https://mobylah.com/my-phone#desk) · [Try the 1.5 preview](docs/releases/1.5-preview.md) · [Read the MCP example](examples/desk.mjs)

## Let your agent check back

Give the agent the [Python docs homepage](https://docs.python.org/3/) and ask for the command to install a package. It finds the guide in mobile WebKit. Close the client after approving. Three minutes later, the hosted browser checks the passage again. Open My phone on another device to compare the two visits.

[Try one visit without a wallet](https://mobylah.com/my-phone#browser) · [Run the MCP example](docs/releases/1.4-preview.md) · [Read the code](examples/check-back.mjs)

## Release Watch

Playwright shipped two days before Mobile MCP. It still went first on our review list because its release notes flagged breaking changes. The client saved both links, put the review on tomorrow’s calendar and checked Reminders. A second run found the same note and task.

[Watch in HD](https://github.com/mobylah/mobylah-mcp/releases/download/v1.2.0/Mobylah-Release-Watch.mp4) · [How it decides](docs/browser.md) · [View code](examples/watch.mjs)

Preview the decision with two live public releases in Node.js 24+.

```sh
git clone https://github.com/mobylah/mobylah-mcp.git
cd mobylah-mcp
npm run watch -- --preview
```

Run `npm run watch` to save it on a [guest phone](https://mobylah.com/phone). The client shows the exact note and asks before pairing. Use **Connect agent**, approve the code and keep the home screen open. No wallet or model key is required.

## Bring your own agent

[![A client sends actions through MCP to a separate web phone. You approve access and can pause.](docs/images/flow.svg)](docs/architecture.md)

Add the endpoint to Codex, or [connect Claude Code, Cursor or another client](docs/connect.md).

```sh
codex mcp add mobylah --url https://mobylah.com/phone/mcp
```

Open [Lights B33B](https://mobylah.com/lights/b33b), select **Connect agent** and give your agent this job in a new chat.

> Call phone_pair on Mobylah. Show me the code and wait for approval. Then turn off every light in as few taps as possible. Check the board after each move. Leave the result on screen.

Enter the code within three minutes and tell the agent to continue. Try tapping halfway through, then select **Return to agent**.

[Six-tap solution](docs/lights.md) · [Session design](docs/architecture.md) · [Client source](src/client.mjs)

## Give it another job

<p align="center">
  <a href="https://mobylah.com/phone#pixels"><img src="docs/images/pixels.svg" width="46%" alt="Draw a whale — open Pixels"></a>
  <a href="https://mobylah.com/phone#read"><img src="docs/images/reader.svg" width="46%" alt="Compare peaks — open Reader"></a>
</p>

- **Pixels** — Draw a cyan whale on a blank canvas and save it in Photos.
- **Reader** — Look up Everest and K2, calculate the height difference and save both sources in Notes.

[Copy a task](docs/connect.md) · [Approve a Store task](docs/store.md)

## Run the examples

Use Node.js 24 or later from the repository root. The optional browser check needs WebKit. The Tide parser check requires Xcode on macOS.

| Command | What it does |
| --- | --- |
| `npm run live-apps` | Verify Packline and the public tools. Add `-- --use` to try a Store copy or `-- --build` to create a private app. |
| `npm run pulse` | Run [Pulse](examples/pulse/run.mjs) on recorded buys, sells and transfers. Add `-- --live` to request a one-hour watch. |
| `npm run verify:pulse` | Cross-check the four examples against the public Robinhood Chain RPC. |
| `npm run verify:tools` | Compare the hosted server’s public tools with [the schema snapshot](docs/tools.json) without pairing. |
| `npm run verify:cloud` | Verify the recorded Fairshare build and UI checks offline. |
| `npm run test:tide` | Compile and run 30 Swift fixture checks offline. |
| `npm run build-queue` | Reproduce the forecast offline. Add `-- --live` to install or reuse the [private app](docs/private-apps.md) on a paired phone. |
| `npm run ios:setup -- --project OWNER/REPO` | Check an existing public project and print the MCP configuration for your agent. |
| `npm run watch` | Compare two releases, save a note and schedule a review. |
| `npm run browser` | Add a [local mobile WebKit check](docs/browser.md) of the GitHub pages before pairing. |
| `npm run demo` | Solve a sample board offline. |
| `npm test` | Run all offline checks. |
| `npm run lights` | Solve the board on a paired phone. |
| `npm run check-back` | Request two hosted visits and disconnect. [Open the report](https://mobylah.com/my-phone#browser). |
| `node examples/mobile-check.mjs` | Compare two screen sizes and verify the saved [guest report](docs/releases/1.6-preview.md). |
| `npm run desk` | Request one private reply in the [Studio test inbox](docs/releases/1.5-preview.md). |

Each live example opens its own MCP session. Run these examples in a private terminal. The scripts need no model key. Agent Browser chooses links on the server.

[1.0 Guest phone](docs/releases/1.0.md) · [1.1 My phone](docs/releases/1.1.md) · [1.2 Store](docs/releases/1.2.md) · [1.3 archive](docs/releases/1.3-beta.md) · [1.4 preview](docs/releases/1.4-preview.md) · [1.5 preview](docs/releases/1.5-preview.md) · [1.6 preview](docs/releases/1.6-preview.md) · [1.7 Lens](docs/releases/1.7-preview.md) · [1.8 Tide](docs/releases/1.8-preview.md) · [1.9 Fairshare](docs/releases/1.9-preview.md) · [1.10 Pulse](docs/releases/1.10-preview.md) · [1.11 Apps with Memory](docs/releases/1.11-preview.md) · [1.12 Live Apps in the Store](docs/releases/1.12-preview.md) · [1.13 Signal review](docs/releases/1.13-preview.md) · [1.14 Files](docs/releases/1.14-preview.md) · [1.15 Live Apps](docs/releases/1.15-preview.md) · [1.16 Scheduled Live Apps](docs/releases/1.16-preview.md) · [1.17 Live App Triggers](docs/releases/1.17-preview.md) · [1.18 Connected Apps](docs/releases/1.18-preview.md) · [1.19 Agent Workers](docs/releases/1.19-preview.md) · [1.20 Topic Watches](docs/releases/1.20-preview.md) · [1.21 Search History](docs/releases/1.21-preview.md) · [1.22 Live App Access](docs/releases/1.22-preview.md) · [All releases](https://github.com/mobylah/mobylah-mcp/releases)

<details>
<summary>Access, privacy and supported apps</summary>

Pair only with an agent you trust. Use sample data. A paired tab stays available for up to 20 minutes. Disconnect on the phone to end access early.

This client supports [private tools](docs/private-apps.md), built-in web apps and [reviewed tasks in installed Swift projects](docs/store.md). You can authorize a single public website check with one optional return visit. Disconnecting the client ends agent access. To cancel an approved check, open Agent Browser and select **Stop task**. Desk has its own limited login for test requests. Use **Stop schedule** or sign out of Desk to end its approved visits. Use **Stop task** inside the installed app to cancel its schedule. This client cannot take unrestricted control of your personal phone. See the [tool schemas](docs/tools.json) and [session rules](docs/tools.md).

</details>

---

<p align="center">
  <a href="https://mobylah.com"><img src="docs/images/icon.svg" width="42" alt="Mobylah website"></a><br>
  <a href="SECURITY.md">Security</a> · <a href="CONTRIBUTING.md">Contributing</a> · <a href="https://mobylah.com/phone">Open phone</a>
</p>
