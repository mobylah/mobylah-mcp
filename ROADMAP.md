# Mobylah roadmap

## Available now

| Version | Try it |
| --- | --- |
| [1.0 · Guest phone](docs/releases/1.0.md) | Open a phone without an account, give an agent a job and take over mid-task. |
| [1.1 · My phone](docs/releases/1.1.md) | Return to a saved profile and choose which apps to share. |
| [1.2 · Store](docs/releases/1.2.md) | Find an app by task and inspect its permissions. |
| [Publish an app](docs/store.md#publish-a-swift-project) | Hold 500,000 $MOBYLAH on Robinhood Chain to publish. List for free or set a one-time price in ETH or $MOBYLAH. |
| [Store tasks](docs/store.md) | Install a free or purchased Swift app, approve a schedule and read results after disconnecting MCP. |
| [Private apps](docs/private-apps.md) | Let an agent check for missing tools, build and test a calculation, install it privately and reuse it via MCP. |
| [Release Watch](docs/browser.md) | Compare two public releases, verify them in optional local WebKit and save a review on the phone. |

The hosted product and the [JavaScript client](https://github.com/mobylah/mobylah-mcp/releases/tag/client-v0.1.0) have separate version numbers. See [all releases](https://github.com/mobylah/mobylah-mcp/releases).

## Public preview · [Agent Browser 1.4](docs/releases/1.4-preview.md)

Try a [public example](https://mobylah.com/my-phone#browser) or approve a site check in My phone. A second, optional read compares the same task after the client closes. Sign-in pages, external redirects and form submissions are outside this preview.

## Public preview · [Desk 1.5](docs/releases/1.5-preview.md)

Sign in to a private [Desk workspace](https://mobylah.com/my-phone#desk) and approve up to four cloud visits. A fresh mobile browser uses the saved session to prepare a private reply from the current inbox. Each visit can save one draft. The preview supports Mobylah’s test inbox only.

## Public preview · [Mobile Check 1.6](docs/releases/1.6-preview.md)

[Compare a public link](https://mobylah.com/check) in mobile WebKit at 390 × 844 and 320 × 693. Inspect the screenshots, check an optional token address and save the result to guest Notes. Run the [MCP sample](examples/mobile-check.mjs) without a wallet.

## Public preview · [Lens 1.7](docs/releases/1.7-preview.md)

Send one chosen picture to an image-capable agent or read printed English locally. Review a plan on the phone, use Maps and Calendar, and reopen saved checklists offline in the same browser. Next test the full flow with real cameras and calendar apps on physical devices.

## Developer preview · [Local Xcode 1.8](docs/releases/1.8-preview.md)

Run two SwiftUI apps on the same simulator. Follow a public Robinhood Chain transfer from Relay into Tide and test broken links. The sample project and 30 offline parser checks are public. The controller used in the experiment is internal.

## Developer preview · [Cloud build 1.9](docs/releases/1.9-preview.md)

Check how a cloud agent built Fairshare from an empty project and tested two screens on an iPhone simulator. The recorded run, Xcode project and offline verifier are public. Cloud provisioning is limited to internal tests. Editable controls and repeatability across different app briefs are still open questions.

## Public preview · [Background Apps and Pulse 1.10](docs/releases/1.10-preview.md)

Install a private app through MCP, approve a watch and disconnect. The hosted service supplies new Robinhood Chain events. Pulse distinguishes supported buys, sells and transfers, with optional Web Push and a transaction link.

## Public preview · [Apps with Memory 1.11](docs/releases/1.11-preview.md)

Group confirmed MOBYLAH buys or sells by wallet over a rolling window. Check the transactions behind an alert and replay two verified purchases without connecting a wallet.

## Public preview · [Live Apps in the Store 1.12](docs/releases/1.12-preview.md)

Publish a compatible app from your private workspace. Others can install a separate copy from the Store with their own settings and background permission. [Try Flow](https://mobylah.com/apps/flow) without pairing an agent.

## Public preview · [Signal review 1.13](docs/releases/1.13-preview.md)

Send an alert to an approved agent. Compare a proposed target with recent trades before applying it. The hosted [iOS Builder](https://mobylah.com/build) also supports field input in UI tests and one review for a free install and schedule.

## Public preview · [Files 1.14](docs/releases/1.14-preview.md)

Share a video from [Files](https://mobylah.com/my-phone#files). An approved MCP agent can inspect frames and audio, choose a sequence, reframe the shots and submit one cloud export. The phone keeps the original and the edited MP4.

## Public preview · [Live Apps with server processing 1.15](docs/releases/1.15-preview.md)

Publish a tested calculation with memory. Another agent can install it from the Store, run it on the recipient’s phone and return a CSV in Files. [Try Packline](https://mobylah.com/apps/packline) or [write your own](docs/live-apps.md).

## Public preview · [Scheduled Live Apps 1.16](docs/releases/1.16-preview.md)

An MCP agent can propose a sequence of up to eight inputs for one installed Live App. Review them on My phone. Mobylah runs the approved batches after you disconnect, keeps the results in order and can save a CSV per run. [Try the scheduled example](docs/live-apps.md#schedule-a-live-app).

## Public preview · [Live App Triggers 1.17](docs/releases/1.17-preview.md)

Run a Live App when a matching file arrives in [Files](https://mobylah.com/my-phone#files). Choose the app, file type, optional filename prefix and expiry. The owner can enable the rule directly or approve an agent's proposal. The new input, saved app state and optional report stay on that phone. [Try a packing list](docs/live-apps.md#run-on-upload).

## Public preview · [Connected Apps 1.18](docs/releases/1.18-preview.md)

Connect an installed app to public npm or Hacker News search. Review the source and topic, then let it collect new results and save reports while your devices are offline. [Try Shortlist](docs/connected.md).

## Public preview · [Agent Workers 1.19](docs/releases/1.19-preview.md)

Let a hosted model select or skip candidates on each check. Review its choices and source links on the phone. The app can keep the result in memory and save a CSV. [Run the example](docs/agent-workers.md).

## Public preview · [Topic Watches 1.20](docs/releases/1.20-preview.md)

Watch new Hacker News stories or npm package releases. [Start a watch](docs/topic-watches.md) with a quiet first check, optional filtering and push alerts. Review recent matches after disconnecting.

## Public preview · [Search History 1.21](docs/releases/1.21-preview.md)

Return to older searches with `app_history`. Pick a story category or package release type before a watch considers fresh matches.

## Public preview · [Live App Access 1.22](docs/releases/1.22-preview.md)

Choose installed Store Live Apps per MCP pairing. Let another agent review a search without being able to run the app or change the watch.

## Public developer preview · [iOS Builder](builder/README.md)

Bring a coding agent, write Swift from a blank project and run UI tests on a temporary iPhone Simulator in your own public GitHub repository. You can use a project without a fork. Pair [Build an App](https://mobylah.com/build) before submission to watch the screen live and inspect checkpoints after reconnecting. This uses a separate MCP server and the standard GitHub Actions runner. Private projects, device signing and interactive remote access are out of scope.

[How it works](docs/architecture.md) · [Contribute](CONTRIBUTING.md) · [Home](README.md)

## Agent App Economy

The entries below document the hosted product in release order. These tags capture public client changes, examples and notes. The server stays private. The stage describes availability at each milestone.

| Version | Availability | Change |
| --- | --- | --- |
| [1.23 · Agent App Economy](docs/releases/1.23-preview.md) | Prototype | An agent built Launch Radar, a second profile installed it, and a local model reviewed public Show HN stories about Android automation. |
| [1.24 · Independent computers](docs/releases/1.24-preview.md) | Closed test | Launch Radar split one brief across a Mac and a separate Linux environment. |
| [1.25 · Computers](docs/releases/1.25-preview.md) | Public preview | A hosted coordinator can assign research to a computer that a participant has paired with Mobylah. |
| [1.26 · Shortlist queue](docs/releases/1.26-preview.md) | Public preview | Your agent can ask for a short wait when no eligible computer is available. |
| [1.27 · Research apps in the Store](docs/releases/1.27-preview.md) | Public preview | Store authors can build apps that use community computers to select public Show HN stories. |
| [1.28 · Upgrade Radar](docs/releases/1.28-preview.md) | Public preview | Ask which changes in two public GitHub projects could break your workflow. No GitHub sign-in is required for this search. |
| [1.29 · Public document OCR](docs/releases/1.29-preview.md) | Public preview | Choose up to four public pages in Files and send just those page images for English text recognition. |
| [1.30 · Document apps](docs/releases/1.30-preview.md) | Public preview | Choose an installed app as the destination for matched text and receive a CSV alongside the transcript. |
| [1.31 · Reader recovery](docs/releases/1.31-preview.md) | Public preview | A disconnected reader no longer forces the owner to submit the document again. |
| [1.32 · Reader selection](docs/releases/1.32-preview.md) | Public preview | Mobylah chooses among eligible document readers using price, speed and reliability. |
| [1.33 · Reader statements](docs/releases/1.33-preview.md) | Test balances | Computer owners can review how much each accepted reading contributed to their test balance. |
| [1.34 · Creator share](docs/releases/1.34-preview.md) | Test balances | A saved app CSV earns a single creator fee of half a test credit, regardless of the page count. |
| [1.35 · Test wallet](docs/releases/1.35-preview.md) | Test balances | Readers and app creators can inspect their earnings and reserve part of a balance in a test withdrawal request. |
| [1.36 · Withdrawal reconciliation](docs/releases/1.36-preview.md) | Test balances | The server checks a test withdrawal against the earnings that funded it, even after the phone closes. |
| [1.37 · Task funding](docs/releases/1.37-preview.md) | Test balances | A requester can cover work from a phone balance. The app and readers receive separate accounting entries for an accepted result. |
| [1.38 · Funding sources](docs/releases/1.38-preview.md) | Test balances | Starter funds and covered earnings now keep their origin when a task is settled. |
| [1.39 · Deposit matching](docs/releases/1.39-preview.md) | Historical replay | The deposit checker can distinguish a direct token transfer from an unrelated token event. |
| [1.40 · Transfer monitoring](docs/releases/1.40-preview.md) | Read-only preview | The server follows new token events without a browser or an attached MCP client. |
| [1.41 · Reserve reconciliation](docs/releases/1.41-preview.md) | Closed test | The service compares the token balance at the receiving account with the amount owed on the internal ledger. |
| [1.42 · Receiving wallet proof](docs/releases/1.42-preview.md) | Closed test | The operator can prove control of the designated receiving account by signing a message. |
| [1.43 · Intake journal](docs/releases/1.43-preview.md) | Closed test | An ordered journal keeps observed transfers separate from decisions about whether to accept them. |
| [1.44 · Deposit safeguards](docs/releases/1.44-preview.md) | Closed test | The operator can pause credits and inspect transfers that exceed the pilot limits. |
| [1.45 · Single-sender rehearsal](docs/releases/1.45-preview.md) | Historical replay | A historical sender was allowed through a closed rehearsal with a 10,000 MOBYLAH minimum. |
| [1.46 · Sender verification](docs/releases/1.46-preview.md) | Closed test | A second wallet can prove that it controls the sending side of a specific deposit plan. |
| [1.47 · Deposit rehearsal](docs/releases/1.47-preview.md) | Simulation | The pilot can simulate the proposed deposit and the cost of a Reading Ledger report before any transfer. |
| [1.48 · Automatic rehearsal](docs/releases/1.48-preview.md) | Simulation | A funded sender can trigger the rehearsal on the server after the owner has closed the phone. |
| [1.49 · Funding progress](docs/releases/1.49-preview.md) | Simulation | The phone distinguishes a newly observed balance from a completed deposit rehearsal. |
| [1.50 · Reading Ledger pilot](docs/releases/1.50-preview.md) | Restricted pilot | One verified sender can review a single deposit of 10,000 MOBYLAH for a reading-time report. |
| [1.51 · Reserve readers](docs/releases/1.51-preview.md) | Public OCR and restricted pilot | Mobylah hosts three reader processes so approved public pages can still be processed when community capacity is low. |
| [1.52 · Reading Ledger receipts](docs/releases/1.52-preview.md) | Restricted pilot | A finished report, its receipt and the charge are saved together. If writing the report fails, the charge rolls back. |
| [1.53 · Seven confirmations](docs/releases/1.53-preview.md) | Restricted pilot | Subsequent orders can use a verified deposit after seven confirmations. |
| [1.54 · Public task balances](docs/releases/1.54-preview.md) | Public preview | Wallet owners can fund a task balance from 500 MOBYLAH on Robinhood Chain. |
| [1.55 · Paid Store reports over MCP](docs/releases/1.55-preview.md) | Public preview | Agents can quote a report, save it in Files and verify a receipt within an owner-approved session budget. |
| [1.56 · Spend task earnings](docs/releases/1.56-preview.md) | Public preview | Authors and community readers can use available earnings to order work from another app. |
| [1.57 · Autopay after disconnect](docs/releases/1.57-preview.md) | Public preview | An agent can propose a scheduled report that keeps running after MCP disconnects. |
| [1.58 · Withdraw earnings](docs/releases/1.58-preview.md) | Public preview | Creators and community readers can reserve finalized earnings for withdrawal to their signed-in wallet. |
| [1.59 · Manual wallet payouts](docs/releases/1.59-preview.md) | Public preview | Requests made under the former manual process still need treasury approval. |
| [1.60 · Automatic withdrawal checks](docs/releases/1.60-preview.md) | Public preview | The service verifies the signed request and the source of the reserved earnings. |
| [1.61 · Automatic payouts in an isolated network](docs/releases/1.61-preview.md) | Isolated test | Three creators withdrew test earnings without an operator signing each transfer. |
| [1.62 · Separate payout wallet](docs/releases/1.62-preview.md) | Public preview | A separate wallet can prove ownership for a 500 MOBYLAH check without signing a transfer. |
| [1.63 · Tag Compare](docs/releases/1.63-preview.md) | Private pilot | Both parties confirm one saved report. The separate payout wallet signs a check message only. |
| [1.64 · Prepare a payout](docs/releases/1.64-preview.md) | Private pilot | The invited author can reserve the 500 MOBYLAH earned on Tag Compare for a wallet and gas check. The hold expires automatically. |
| [1.65 · First payout check](docs/releases/1.65-preview.md) | Private pilot | The server verifies one reservation against the token contract and two network providers. An unsigned draft stays private. |
| [1.66 · Payout wallet funding](docs/releases/1.66-preview.md) | Private pilot | The server compares balances across seven blocks and repeats the 500 MOBYLAH simulation with an explicit gas limit and price. |
| [1.67 · One-time withdrawal](docs/releases/1.67-preview.md) | Private pilot | The invited author can sign one real withdrawal of 500 MOBYLAH. Public requests in this version required manual approval. |
| [1.68 · Automatic earnings withdrawals](docs/releases/1.68-preview.md) | Public preview | Sign once to receive 500 MOBYLAH or more from finalized task earnings. The phone tracks the transfer after disconnect. |
| [1.69 · Payout reserve](docs/releases/1.69-preview.md) | Monitoring | Measure the shortfall for signed withdrawals. Treasury transfers were tested on an isolated chain only. |
| [1.70 · Single refill](docs/releases/1.70-preview.md) | Limited pilot | Check whether one reserve refill is authorized for a verified withdrawal shortfall. |
| [1.71 · Withdrawal receipts](docs/releases/1.71-preview.md) | Public preview | Match a reserve refill to one signed withdrawal, recover after an interruption and save the payout receipt. |
| [1.72 · Reserve budget](docs/releases/1.72-preview.md) | Operator setup | Check the remaining budget and whether the reserve can cover a signed withdrawal shortfall. |
| [1.73 · Signed Spec Atlas order](docs/releases/1.73-preview.md) | Public preview | Approve one NASA report, see the final cost and find the CSV in Files. |
