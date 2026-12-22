# Task balance

**Deposits are for tasks only. You can [request a withdrawal](#withdraw-earnings) of eligible earnings from completed work.** Deposits use real MOBYLAH on Robinhood Chain. A wallet signature for login does not fund the account.

## One Spec Atlas report

[Open the order review](https://mobylah.com/my-phone?setup=balance&order=atlas#computers) with your paying wallet. The link and sign-in are free. Review the NASA Perseverance page and your available task balance. Leave the review if you only want to see the quote.

Choose **Sign one order** to authorize one job from your existing task balance. Verify the amount, origin, wallet and document in the message. This installs or reuses Spec Atlas, saves the page in Files and shares that one public page with OCR readers. There is no recurring charge. No agent connection is required.

The order holds 2,500 MOBYLAH until the readers agree and the app saves a CSV with results. Mobylah earns the 500 app fee. Each participating community reader earns 1,000. Reserve readers earn zero.

| Community readers | Reserve readers | Final charge | Released |
| ---: | ---: | ---: | ---: |
| 0 | 2 | 500 | 2,000 |
| 1 | 1 | 1,500 | 1,000 |
| 2 | 0 | 2,500 | 0 |

An unsuccessful job releases the full hold. Reopen the link with the same wallet or choose **Refresh order** to see the original job. Once paid, look for the displayed CSV name in [Files](https://mobylah.com/my-phone#files). This link is for a single completed report per phone.

Run `node examples/spec-atlas/run.mjs` to compare all three prices offline. It never connects a wallet or submits a job.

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

Open [Withdraw earnings](https://mobylah.com/my-phone?setup=balance&order=withdraw#computers) with the wallet that earned the tokens. Store creators and community readers can withdraw finalized earnings from completed, paid work. Deposits, test credits and unconfirmed earnings stay out of the withdrawal balance.

1. Enter a whole amount starting at 500 MOBYLAH. The maximum shown is the smaller of your available finalized earnings and the unreserved tokens in the payout wallet. There is no separate per-request or daily cap for new automatic requests.
2. Select **Review request**. Check the network, exact amount and receiving address. The destination is the wallet you used to sign in. Mobylah covers network gas and charges no service fee.
3. Choose **Sign request** and review the message in your wallet. This signature authorizes a real transfer to your wallet. You never need to fund the payout wallet, approve a token allowance or share a key.
4. Close the tab if you like. The server finishes processing in the background. Only one withdrawal per wallet can be open at a time.

The owner must sign each request. An MCP session, a task budget or an Autopay approval cannot authorize a withdrawal. Requests submitted before 1.68 keep their original approval process.

## Automatic checks

The service verifies the wallet signature and traces earnings back through completed tasks to finalized deposits. Income can become spendable on tasks before it qualifies for withdrawal. Reserved earnings cannot be spent on tasks or withdrawn again.

The service checks available tokens, gas and the proposed transfer before sending it. If the payout wallet needs funding or checks are unavailable, check back later. You can cancel while queued. A transfer already in progress may take time to appear.

## Track a payout

Reopen **Task balance → Withdraw earnings** with the same wallet and select **Refresh status**. If the connection dropped during submission, check the existing request before you do anything else.

| Status | What happens next |
| --- | --- |
| Queued | Your amount is reserved. You may still cancel and release it. |
| Processing | The service has locked the request to a transaction number. Keep the request open. |
| Confirming | Follow the transaction link while the service checks the canonical block and waits for network finality. |
| Paid | The token transfer has been verified. The entry remains in History. |
| Returned | A finalized failure released the reservation. Check the available balance before retrying. |

The service checks the transaction and the token transfer event with two network providers. If a network reply is lost, the service can retry the same signed transaction. An inconclusive result keeps the reservation in place.

## Check the payout mode

Run the example with Node.js 24 or newer.

```sh
node examples/payout-status/run.mjs
node examples/payout-status/run.mjs --live
```

The first command uses offline data. The second makes a read-only request to [the public status endpoint](https://mobylah.com/task-status). The result describes service availability. A private withdrawal can be tracked only in your own account.

## Payout reserve

An earnings withdrawal sends tokens to the wallet that signed the request. A refill moves tokens from the intake wallet to the dedicated payout wallet. These operations have separate permissions. Automatic withdrawals remain active when funds are available. Version 1.69 introduced monitoring. Version 1.70 introduced a single-use pilot. Version 1.71 links a refill to its withdrawal.

The monitor compares both wallet balances at the same chain block. It totals active signed requests, subtracts available payout tokens, and checks whether the intake can cover the difference while preserving funds for other obligations. It adds no buffer. Pending manual requests and completed withdrawals do not trigger refills. The operator funds ETH for gas manually.

The status example also reads `refill` from [the public endpoint](https://mobylah.com/task-status). In observe mode, `transfersEnabled` is false. The endpoint publishes no wallet addresses, request amounts or transaction details.

| Status | Meaning |
| --- | --- |
| `covered` | The current signed queue has no token shortfall. This can include an empty queue. |
| `needed` | A token shortfall was detected. Check the separate pilot stage. |
| `shortfall` | A transfer would leave insufficient backing for other obligations. |
| `gas` | Payout gas is insufficient. ETH top-ups are manual. |
| `checking` | A current, consistent observation is pending. |
| `paused` | Monitoring is paused or the underlying checks are unavailable. |

### Reserve budget

From 1.72 the service reports `refill.mode` as `budget`. The contract has a lifetime budget of 10,000 MOBYLAH. It covers at most 500 per signed request and sends only the missing amount to the designated payout wallet. A larger shortfall cannot be split across repeated calls for the same request. If the payout wallet already has enough, no refill is needed.

Only the operator uses the reserve page. The operator must revoke the previous allowance before granting the new one. Ordinary users never need to grant a token allowance to withdraw earnings.

- `revoke_previous` means the earlier permission is still present.
- `awaiting_approval` and `approval_pending` mean the replacement permission is not yet active.
- `armed` enables checks for an eligible shortfall. `pending` means a refill is being verified.
- `refill.remaining` is the unspent lifetime budget as a decimal string. `refill.refills` counts confirmed refills. Both may be null during startup.
- `spent`, `revoked` and `stopped` disable further refills. Reapproving the token cannot reset the contract budget.

A remaining budget does not guarantee liquidity. Read the stage, coverage and payout status separately. Run `node examples/payout-status/run.mjs --live` for a read-only check.

### Single refill pilot

The operator deploys a contract, verifies its code and grants it an allowance of exactly 500 MOBYLAH from the intake wallet. **People withdrawing earnings never need to approve a token allowance.** The existing withdrawal minimum of 500 applies to the user's request. The internal refill can be smaller.

A new signed request must exceed the payout wallet balance before the pilot can use that permission. The service checks the signature, finalized earnings, other obligations and available gas. The contract rechecks the wallet balances and moves exactly the shortfall to a fixed destination. It can succeed once. Its remaining allowance cannot fund another refill. The operator may revoke any unused approval. If the current payout balance covers a request, the normal withdrawal path applies.

In versions 1.70 and 1.71, `refill.mode` is `single` and `refill.limit` is 500. Read `refill.stage` separately from `refill.status`.

| Pilot stage | Meaning |
| --- | --- |
| `awaiting_gas`, `deploying` | The operator needs to fund the executor or wait for deployment. |
| `awaiting_approval`, `approval_pending` | The contract needs an operator approval or more confirmations. |
| `armed` | A verified shortfall may use the permission. This does not indicate a transfer. |
| `pending`, `spent` | The operator is reconciling the single attempt or the contract has been used. |
| `checking`, `paused`, `stopped`, `relay_gas`, `check_allowance` | Additional funding is unavailable. |

The payout wallet's existing balance can still cover eligible requests independently of this pilot. The public status describes the service only. Check your own withdrawal on the phone.

### Withdrawal receipts

1. Open [Withdraw earnings](https://mobylah.com/my-phone?setup=balance&order=withdraw#computers) with the wallet that requested the payout.
2. In **History**, expand **Withdrawal receipt** for a paid automatic request. The phone lists the 15 most recent requests.
3. Check **Your payout** on the explorer or choose **Save receipt · JSON**. The file contains your wallet address and transaction details. Keep it private.

A direct payout has one transaction. When a refill was needed, the receipt also shows **Reserve top-up**. For example, if the payout wallet holds 125 MOBYLAH and a signed request is for 500, the reserve moves 375 internally. The recipient gets 500 once. Only the payout counts against earnings. The service fee is zero.

If the connection drops, reopen the same request. Mobylah looks up the original transaction and checks the token transfer and contract event against the request on two providers. A disagreement keeps the request pending. The refill needs seven confirmations before the payout can proceed. A receipt becomes available after the payout reaches finality.

The [public status](https://mobylah.com/task-status) reports `refill.reconciliation` for the single-use pilot. This field cannot confirm your own payment.

| State | Meaning |
| --- | --- |
| `idle` | No withdrawal has locked the pilot. |
| `checking` | A request is waiting for a matching transfer and confirmations. |
| `unused` | The payout wallet had enough funds before the signer issued a refill. |
| `verified` | The refill matches the request. The payout is still pending. |
| `complete` | The linked payout reached finality. |
| `failed` | The refill succeeded but the payout failed. The earnings were returned. |

## Separate payout wallet

The payout wallet is separate from the deposit wallet. It has no public signing tool. The earlier [proof of control](releases/1.62-preview.md), [reservation](releases/1.64-preview.md) and [one-time payment](releases/1.67-preview.md) were limited pilots.

## Local verification

Four recipient wallets received 500, 550,001, 1,000 and 1,500 test tokens on an isolated chain, including a contract wallet. The test covered duplicate submissions, interrupted responses, restarts and replacement of a block before finality. The final ledger contained four automatic debits and the canonical chain contained four matching transfers. An earlier manual request stayed pending.
