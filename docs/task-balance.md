# Task balance

**Deposits are for tasks only. You can [request a withdrawal](#withdraw-earnings) of eligible earnings from completed work.** Deposits use real MOBYLAH on Robinhood Chain. A wallet signature for login does not fund the account.

## Add funds

1. Open [Task balance](https://mobylah.com/my-phone?setup=balance#computers) with the wallet that will fund the phone.
2. Select **Add MOBYLAH**, enter a whole amount and review the warning. Check the network, amount, token and receiving address in the wallet before you decide whether to confirm. Gas is separate.
3. Use the current request once. It expires after 15 minutes. Check the existing request and activity before retrying a delayed deposit. Never send a separate transfer to an address from a post or an old request.

| Limit | MOBYLAH |
| --- | ---: |
| Minimum per request | 500 |
| Maximum per request | 1,000,000 |
| Per sending wallet over 24 hours | 2,000,000 |
| Across the service over 24 hours | 5,000,000 |

A matching transfer needs seven confirmations and agreement between independent chain readers. A transaction ID alone cannot add credit. Requests with unexpected amounts or other discrepancies can require review. An orphaned deposit can be reversed. New spending pauses when the service cannot verify the balance.

The [Reading Ledger example](reading-ledger.md) documents an earlier closed pilot. Its 10,000 MOBYLAH amount does not apply to public requests.

## One report over MCP

Install an eligible Store Live App. In [Connect](https://mobylah.com/my-phone#connect), choose **Use Live Apps** and **Selected · run and read**. Tick just the installed copies the agent needs. The session budget starts at zero. Review the prices and grant only the amount you intend the agent to spend. A nonzero budget allows real charges without further approval for each one-time report.

1. Call `apps_list`. Find your installed copy by `listing` and use its `local.` app ID.
2. Call `paid_quote` with `appId` and `query` for public research sources, or `inputs` for the declared app fields. Review the exact price, currency, task, expiry and remaining session allowance. This step costs nothing.
3. Only for an authorized purchase, call `paid_run` with the returned `quote` and integer `amount`. Quotes last two minutes. If the outcome is uncertain, check `paid_receipt` with the same `quote` in that connection. Reusing the same quote cannot charge twice. A new quote can authorize another purchase.
4. Check **Files** for the CSV and **Task balance** for activity. A failed save releases the hold. A version or price change requires review.

Authors can set their own eligible Live App report fee in Task balance. Zero disables the paid option. The price for a saved report is independent of installing an app. Authors cannot pay their own listing.

## Document jobs

In **Files**, a paid public-page job has its own one-time approval. Inspect `document_info` before `document_submit`. A real order shows `currency` equal to `MOBYLAH` and a maximum that includes the report fee and reader allowance. Reserve readers carry no fee. A test-credit example must stop if it sees a real order. Share only public pages.

## Spend earnings

An author or a community reader can spend available earnings from completed paid work on another eligible app. Task balance shows remaining earnings, deposits, reservations and charges separately. Earnings are used first. Test credits cannot become real task funds.

For example, two reports at 650 earn 1,300. Paying 500 for another app’s report leaves 800 without a separate deposit. These figures come from a local multi-wallet test. They describe an internal balance, with no external payout.

If a funding transfer disappears, Mobylah follows the affected earnings through subsequent orders, reverses dependent charges and releases unaffected sources. An unrelated order keeps its balance.

## Autopay after disconnect

**Off by default.** A proposal does not authorize a charge. For one eligible Live App, the agent can use `paid_schedule` instead of `paid_run` with the unused `quote`, exact `amount` and `everyMinutes` of 60, 360, 1440 or 10080. That consumes the quote. A proposal expires after 15 minutes.

Open **Task balance → Autopay → Review**. Check the listing, inputs, report price and interval. Set a rolling 24-hour limit and a total limit for this plan. Each must cover one run. The total must cover the daily limit and cannot exceed 2,000,000 MOBYLAH. Approval gives the plan its own spending allowance independent of the MCP session budget. Multiple plans have separate limits and share the same available funds.

The first check is due about a minute after approval. Later checks run on the server even when the browser and MCP client are closed. The first valid saved result can cost money. Later checks compare against the last charged result for that plan. Upgrade Radar compares release IDs and links. Show HN compares item IDs, links, points and comment counts. Other apps compare output rows. A changed result can incur a new charge. A failed or unchanged check releases its hold. Missed checks do not run in a batch.

Use **Manage → Stop Autopay** to stop one schedule. **Stop all spending** also revokes session spending. Stopping does not undo a completed charge. Closing a browser or ending MCP alone leaves approved plans active.

## Try Upgrade Radar

Run `node examples/task-balance/run.mjs` with Node 24+ for a fully offline walkthrough.

For a live quote, first install Upgrade Radar from the Store, then run `node examples/task-balance/run.mjs --quote` in a private terminal. Follow the pairing instructions above. The example accepts only `mobylah.upgraderadar`, the public `microsoft/playwright` repository and a price of 500 MOBYLAH.

To request a daily schedule, start a new session with `node examples/task-balance/run.mjs --propose` and explicitly type `PROPOSE`. Review or decline the proposal on the phone. The example never calls `paid_run`, authorizes a schedule or transfers tokens. Enabling the schedule yourself allows real spending after disconnect. Do not put secrets into app inputs or share your pairing code.

## Withdraw earnings

You can spend available earnings on tasks or reserve eligible earnings for a transfer to the wallet you used to sign in. A deposit, promotional credit, test payout, private pilot balance or unsaved report does not qualify. Earnings from a paid report can become spendable before its source deposit reaches network finality. Withdrawal eligibility waits for finality throughout the chain of paid tasks.

1. Open [Task balance](https://mobylah.com/my-phone?setup=balance#computers) and select **Withdraw earnings**.
2. Review finalized earnings, the receiving wallet and the amount. You cannot enter a different destination.
3. Sign the request message in your wallet. Check the origin, token, wallet and amount. A request does not require a token approval, wallet transfer or gas payment from you.
4. Track the request in **History**. While it is **In review**, you can cancel it. Cancelling or declining returns the reserved amount to earnings. Autopay and connected agents cannot spend a reservation.

| Withdrawal limit | MOBYLAH |
| --- | ---: |
| Minimum per request | 500 |
| Maximum per request | 100,000 |
| Per wallet over 24 hours | 100,000 |
| Across the service over 24 hours | 500,000 |

Use whole tokens. One open request per wallet. Open reservations and completed payouts in the last 24 hours count against the limits. Mobylah charges no service fee and covers transfer gas. Timing depends on manual review and network finality. A request never guarantees immediate payment.

## Automatic checks

The service checks your signed request, the receiving wallet, the reservation and the paid tasks that funded it. This includes earlier reports when someone used their earnings to pay for another report. Mobylah checks pending requests in the background and repeats verification before manual approval.

- **Checks passed · Awaiting manual approval** means that the request passed the automated checks. No transfer has been confirmed yet.
- **Manual review required** applies when an additional review is needed, including for a smart contract wallet.
- **Verification on hold** means the checks could not establish the source of the earnings or the request details. The amount stays reserved until the request is resolved or cancelled.

The public service requires manual transfer approval. Signing in, granting an MCP budget and enabling Autopay do not give an agent withdrawal rights.

## Track a payout

After a reviewer opens a wallet transfer, the request is locked. **Awaiting transfer** means the payment is still unresolved. **Confirming** means the service found the transfer on Robinhood Chain and is waiting for finality. Do not submit another request for the same amount.

Mobylah checks the sender, reserved transaction nonce, token contract, recipient, amount, transaction receipt, transfer event and canonical block with two RPC providers. A transaction hash alone cannot complete the payout. **Paid** requires at least seven confirmations and network finality. Use the transaction link in History to inspect it.

If a transfer disappears before finality, the request stays reserved while the service checks its replacement. A verified, finalized failure or cancellation returns the reservation. When the providers disagree, the service pauses instead of paying again. Neither MCP nor Autopay can sign an outbound transfer.

The release check used three wallets on an isolated local chain. Two paid reports earned 1,300 MOBYLAH. A 1,000 withdrawal left 300 after a server restart. All figures in that example are test amounts.

## Check the payout mode

Run the offline example with Node 24 or later.

```sh
node examples/payout-status/run.mjs
```

Add `--live` to read the public [service status](https://mobylah.com/task-status). The example sends one GET request without a wallet, session or MCP connection. It cannot submit a request, display a private balance or tell you whether a specific transfer was paid.

The public service uses `automaticChecks: true`, `manualApproval: true` and `automaticPayouts: false`. The `withdrawals` flag by itself says nothing about who signs a transfer.

### Isolated test of automatic payouts

In the 1.61 test, three app creators signed separate requests after six paid reports. A separate signing process handled payouts of 500, 1,000 and 110,000 test tokens. The local network enforced a minimum of 500 and no additional amount cap beyond eligible earnings. Public withdrawal limits remain unchanged.

The test deliberately interrupted a response after submission. The restarted server located the original transaction. Each recipient received exactly one transfer. A separate test interrupted delivery before submission and retried the same signed bytes. No live tokens moved in these checks.

## Separate payout wallet

Version 1.62 introduced a short-lived proof of control for a separate payout wallet. The proof cannot authorize a transfer. Version 1.67 adds a [one-time withdrawal](#one-time-withdrawal) with a separate signature.

The operator can open **Task balance → Review payouts → Payout check** to inspect the 500 MOBYLAH rehearsal. It compares the selected recipient with a signed request for exactly 500 in finalized earnings. The check cannot create a request, convert a manual request to automatic approval, or lock an earning. A funded wallet alone does not authorize a payout.

The public status example reports a verified identity only when the service confirms a recent proof. The public response omits the addresses, balances and request IDs. A verified identity says nothing about the amount available for a particular user.

For a regular withdrawal, use **Withdraw earnings** with your signed-in wallet. A reviewer still signs the transfer. No deposit or activation fee is required to request your earnings.

## Private release audit

Tag Compare is available only to the two invited accounts. The service checks the published targets and Git tags for previews 1.52 through 1.62. Both accounts can download the CSV before deciding. The report digest, recipient, customer, amount, origin and expiration appear in the confirmation message.

The author confirms delivery. The customer approves a one-time internal charge of 500 MOBYLAH from the original pilot deposit. Either account can go first. Confirmations expire in 24 hours and can be cancelled until both have been recorded. The service checks that the original deposit still covers the order and the saved report matches the agreed digest before settling. Only the direct earning for this report can qualify under this pilot. The rest of the deposit stays restricted to spending on tasks.

## Payout rehearsal

The separate wallet signs a short-lived, non-binding message containing the network, token, sender, recipient, amount and a unique challenge. The reference binds the check to a chain snapshot and a matching manual request or a signed preparation hold when one exists. The service can check the parameters before the earner has made a request.

Run `node examples/payout-status/run.mjs --live` for the public status. A recent message check is independent of the wallet's token and gas balances. It cannot establish that a particular person has earned money or received a transfer. For that, use your own Task balance and the confirmed transfer receipt. Public withdrawals remain manual.

## Prepare a payout

The 1.64 pilot is limited to the invited author of one settled Tag Compare report. The customer’s signature on the order confirms internal payment for that report. Preparing a payout requires a separate message from the author.

1. Sign in with the author wallet. Open **Task balance → Payout preparation**. If you see the customer account, sign out under **My phone** and reconnect with the author wallet.
2. Check the recipient, network and order in **Wallet details**. Choose **Reserve 500 MOBYLAH**. The message states the amount, wallets, order, reference and deadlines. Reject any transaction or token approval prompt.
3. The service holds those earnings for up to 24 hours. During the hold the same earnings cannot pay for a task or enter the withdrawal queue. Choose **Release reservation** to restore them sooner.
4. The server checks the separate wallet in the background. Choose **Refresh status** to see the latest result. When both network providers agree on funds and gas, the service checks an exact 500 MOBYLAH transfer using read-only calls. The wallet proof must match the current reservation.

A successful simulation leaves the tokens in place. Funding the separate wallet never authorizes a transfer. The recipient does not need to send tokens or pay gas to use this check. A hold cannot turn into a manual or automatic transfer.

The public `preparationOnly` flag reports the capability. It discloses no beneficiary, balance, reservation reference or individual result. Agents cannot sign or cancel a hold. Ordinary withdrawal requests still require manual approval.

## First payout check

Signing in opens the author account. Only the additional **Reserve 500 MOBYLAH** message places a hold. If **Release reservation** is visible, the hold already exists. Use **Refresh status** to check it again without signing. The server continues to check the reservation after you close the page.

| What you see | What it means |
| --- | --- |
| Available to reserve | The author can request a hold. Signing in alone leaves the earnings available. |
| Checking reservation | The server is verifying the signed hold, its source and a fresh wallet proof. |
| Waiting for funds | The separate payout wallet lacks tokens or gas. Recipients never need to fund it. |
| Confirming funds | Both balances cover the check at the latest shared block. The earlier balance check is pending. Do not send more. |
| Wallet activity detected | The wallet has already used its first transaction nonce. The first payout check stops. |
| Gas exceeds budget | The estimated maximum fee exceeds the pilot budget of 0.000005 ETH. |
| Simulation passed | Both providers checked the balances and repeated the 500 MOBYLAH call with the proposed gas settings. No top-up is needed. A payout requires separate authorization. |

### Funding the payout wallet

The operator manages a separate payout wallet. Recipients never have to pay to unlock their earnings. The funding check runs on the server while the phone is closed. It never credits an incoming transfer to anyone’s task balance.

The check compares the wallet’s MOBYLAH and ETH balances at the latest block shared by both providers and six blocks earlier. Both snapshots must cover 500 MOBYLAH and the maximum fee for this draft. A reference estimate while funds are missing cannot pass the simulation. Once covered, both providers repeat the call from the payout wallet using the exact recipient, amount, gas price and gas limit. Any excess stays in the wallet.

Open **Wallet details** to review the last check. A stale result, conflicting data, changed network history or a released hold prevents the server from displaying a valid draft. The public `fundingCheck` flag only documents support for these checks. It never contains a balance, recipient, deposit or payment status.

The pilot binds one settled report, its reservation, the sender, recipient, token, network, first nonce and 500 MOBYLAH amount to a private reference. The server checks the contract code and decimals and quotes gas at a shared block. A new block or fee estimate can change the unsigned transaction hash. Only a confirmed on-chain transaction can provide a payment receipt.

Releasing the reservation or reaching its deadline invalidates the draft. The `firstPayout` field describes the unsigned check only. A real transfer needs the new instruction below.

## One-time withdrawal

Version 1.67 covers one settled Tag Compare report and its invited author. Other withdrawals still need an operator’s signature. An agent cannot initiate this pilot payment through MCP.

1. Sign in with the invited author wallet and open **Task balance → Payout preparation**. Once the checks pass, review the full recipient address and the 500 MOBYLAH amount.
2. Choose **Withdraw 500 MOBYLAH** only if you want the actual transfer. Read the **Real withdrawal 1.67** message. Check that it names your address, the correct report, Robinhood Chain and exactly 500 MOBYLAH. Signing this instruction authorizes the service to send funds automatically. Reject any request to send funds, pay a fee or approve token spending.
3. After acceptance, you can close the tab. The service releases the old hold and locks the same earnings for withdrawal in a single database transaction. Mobylah pays gas. There is no service fee.
4. Return to **Task balance** to open the transaction in the explorer. The service checks the token transfer with two providers. The status changes to **Paid** after confirmation and network finality.

The message must reach the service within five minutes. The service has a separate submission deadline shown in the message. If the time expires before the first attempt, the earnings become available again. Once submission might have occurred, a timeout keeps the funds locked for reconciliation. Refresh status instead of signing again. The service can retry only the same transaction with the same hash.

The public `privateWithdrawal` field describes this capability. It discloses no participant, request state or transfer hash. Run `node examples/payout-status/run.mjs --live` to check the public mode.
