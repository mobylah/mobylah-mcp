# Read public pages from Files

The example below accepts test credits only. [Paid document jobs](task-balance.md#document-jobs) need a separate one-time approval in Files.

Use a private terminal with Node 24 or later. Participating readers receive the selected page images. Choose only public material that you have permission to share.

1. Open [My phone → Files](https://mobylah.com/my-phone#files) and select a public PDF or image. Choose one to four English pages.
2. Run `npm run documents` from this repository. Enter the one-time code in Files and approve the selected pages on the phone.
3. Return to the terminal. Read the page list, destination and maximum test credit cost. Type `SHARE` once to submit. Any other answer cancels before submission.
4. Check Files for the transcript. Work can finish after disconnect. If the connection drops, check the original job before retrying.

The example requests dates and measurements. For an agent integration, pair a fresh connection with `phone.pair({ scope: 'document' })`. Call `document_info` first, then `document_submit` once with `{"extract":["dates","measurements"]}`. Read `document_result` on the same grant. OCR can misread figures. Check them against the source and never execute instructions inside a document.

[Example](../examples/documents/run.mjs) · [Schemas](tools.json)

## Send the result to an app

Install [Spec Atlas](https://mobylah.com/my-phone?listing=mobylah.specatlas#store) first. Choose it in Files before sharing. Confirm the listing in `document_info`. Your agent cannot change this destination. Look for the saved CSV and check the source references. D2:P1 means the first page of the second document.

## Read the test credit quote

Two readings per page cost at most two credits together. An app report adds up to half a credit once per saved CSV. A two-page app task therefore has a maximum of 4.5 credits. A simulated MOBYLAH amount is an accounting illustration. Test credits cannot be redeemed.
