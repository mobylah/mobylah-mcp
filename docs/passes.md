# A private beta invitation with Passes

An agent can find a suitable app in the Mobylah Store, show the owner the proposed work and resume the task after approval. This example prepares terms for a potential Robinhood Chain holder beta.

<p align="center">
  <img src="images/approval.jpg" width="36%" alt="Deep Blue draft awaiting the owner's decision">
  <img src="images/preview.jpg" width="36%" alt="Saved Deep Blue private draft with 32 seats and a minimum of 750 tokens">
</p>

## Run it

1. Open [My phone](https://mobylah.com/my-phone#connect). Sign in with your own wallet on Robinhood Chain using the site’s sign-in message. The example never handles a key or asks you to send funds.
2. Choose **Connect agent → Change apps**. Leave only **Store** selected. Save the selection.
3. Run `npm run passes` in a private terminal. Enter the code on the phone and approve pairing.
4. Return to the terminal and press Enter. Review the **separate** Passes request on your phone. Confirm the title **Deep Blue**, 32 seats and a minimum of 750 whole tokens. Contract and snapshot stay undecided.
5. Approve or decline on the phone. Press Enter in the terminal after deciding. Approval installs Passes if necessary and saves one private draft. The client verifies its preview and disconnects.

The approval window lasts up to two minutes. Approval allows this connection to create up to ten private drafts and read the drafts it created. This example requests one. **Decline** stops the example. A saved draft stays on the profile after disconnect. To clean up, open Passes and delete the Deep Blue draft individually.

## Use your own agent instead

> Find an app for planning a Robinhood Chain holder beta. Draft a private invitation called Deep Blue with 32 seats and a 750 token minimum. Leave contract and snapshot blank. Ask me to approve on the phone, then verify the preview. Do not publish anything.

## How the client avoids duplicates

| Step | Tool | Expected result |
| --- | --- | --- |
| Find | `store_search` | The app ID is `mobylah.passes`. |
| Inspect | `store_describe` | Check permissions, version, limits, supported actions and price. |
| Request | `store_request_install` | Include the draft and a unique request key. Keep the pending request ID. |
| Wait | Owner decision | Only the owner can approve the request on the phone. |
| Verify | `app_result` | A completed request already has a draft ID. Stop if declined, expired or revoked. |
| Preview | `app_run` | Use `campaign.preview` with the returned draft ID and a new request key. Check that the result is private. |

The initial request includes the draft. A second `campaign.draft` would create an additional one. For an uncertain result, inspect the original request before continuing. Request keys apply within a single connection.

The MCP example ends at a private draft. Anyone can try a sample in the [guest Store](https://mobylah.com/my-phone#store). The [1.3 beta](releases/1.3-beta.md) adds separate organizer-only invitations and one Mobile Check per successful claim.

[Example code](../examples/passes.mjs) · [Tool reference](tools.md) · [Home](../README.md)
