# Reading Ledger receipt check

The 1.52 pilot is limited to a preapproved wallet pair and one order. This example is historical. For current limits see [Task balance](task-balance.md). Do not send tokens to try the example. External withdrawals and payouts are disabled.

The pilot sets aside 2,500 of a 10,000 MOBYLAH deposit. A verified reading-time report requires two matching readers. The creator share is 500. Each community reader adds 1,000 and each Mobylah reserve reader adds zero.

| Community readers | Reserve readers | Charge | Hold released | Internal balance |
| --- | --- | --- | --- | --- |
| 0 | 2 | 500 | 2,000 | 9,500 |
| 1 | 1 | 1,500 | 1,000 | 8,500 |
| 2 | 0 | 2,500 | 0 | 7,500 |

The released amount is already included in the balance. An expired order with no deliverable releases the full hold.

Download the original JSON receipt, CSV and text file from the same completed order. Keep them private. With Node 24 or later, run the following command from the repository and replace the paths with your three files.

```sh
npm run verify:receipt -- /path/to/receipt.json /path/to/report.csv /path/to/transcript.txt
```

This offline check compares the two file hashes and report row against the receipt, then checks the fee breakdown and balance. It cannot authenticate a receipt, confirm a blockchain transfer or prove the accuracy of a transcript. Editing a file or its line endings changes the hash.

[Verifier](../examples/receipts/verify.mjs) · [Offline tests with synthetic data](../tests/receipts.test.mjs)

## Confirmation policy for subsequent orders

From 1.53, a qualifying transaction can be used after seven confirmations. The service keeps checking the canonical chain. If the deposit disappears, it reverses dependent orders and removes the affected credit. Seven confirmations do not guarantee finality. The original receipt example above keeps its pilot terms.
