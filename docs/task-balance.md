# Task balance

**You can spend this balance on eligible Mobylah tasks. Withdrawals and external payouts are disabled.** Deposits use real MOBYLAH on Robinhood Chain. A wallet signature for login does not fund the account.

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
