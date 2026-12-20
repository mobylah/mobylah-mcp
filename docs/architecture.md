# Inside a paired phone

![A client sends actions through MCP to a web phone. The owner pairs and can pause the session.](images/flow.svg)

### 1. The client asks for a connection

Your MCP client or the [JavaScript examples](../examples) initialize a session at `https://mobylah.com/phone/mcp`. The client requests a short-lived code with `phone_pair`. Enter the code in the tab you want to share. Phone actions require the owner’s approval.

### 2. Screen actions reference the current revision

`phone_screen` returns the current app, revision and visible controls. A tap or typed value references a control on that revision. The next response supplies a new screen. Stop if the owner takes over or the result differs from the expected state. A timed-out action may already have happened.

### 3. The owner decides what the agent can do

The guest phone is a temporary web workspace. Keep its tab open. In [My phone](https://mobylah.com/my-phone), the owner also selects which apps to share. When an agent proposes a scheduled Store task, the owner reviews the steps and schedule on the phone. The client can follow the result with `app_result`.

[Agent Browser](releases/1.4-preview.md) uses a separate permission per job. The owner sees the start page, goal, optional phrase and return interval. Approval queues the job on the server. Screenshots stay in My phone. A paired agent can read its own text result until disconnection. Use **Stop task** to cancel pending visits.

[Desk](releases/1.5-preview.md) accepts a workspace name, a filter and timing. After approval, the hosted worker runs the schedule independently. Each visit opens an isolated mobile WebKit session. Before saving a draft, Desk verifies the current login, authorization, inbox revision and request. An expired login or a revoked grant stops the write. The paired client can see progress and counts for its own request.

### 4. Verify the outcome

[Release Watch](browser.md) reads GitHub on the client side, then uses the phone’s visible controls. It opens the saved note and compares the entire text. It checks the task in Calendar and Reminders before closing the session. The phone does not need GitHub credentials.

| Surface | Scope |
| --- | --- |
| [Files](https://mobylah.com/my-phone#files) · `/phone/mcp` | A video-scoped session can inspect one clip and queue one [cloud export](media.md). The owner can retrieve the MP4 after disconnecting. |
| [Web phone](https://mobylah.com/phone) · `/phone/mcp` | Built-in apps, owner-approved pairing and screen controls. Store tools also require a signed-in profile and app permissions. |
| [Store tasks](store.md) · `/phone/mcp` | Review a plan against one installed Swift edition. Each scheduled run starts with a fresh simulator. |
| [Build an App](https://mobylah.com/build) · `/build/mcp` | Prepare the source and tests for a new app. Use the phone endpoint after installing a project. |
| [Cloud Studio](https://mobylah.com/studio) · `/mcp` | Separate invitation-only workspace. Guest pairing does not grant Studio access. |
| [Optional WebKit](../examples/browser.mjs) | Local, isolated check of two public GitHub release pages. |

The repository contains the public reference client, examples and tests. Mobylah hosts the phone service. The hosted runtime and private profiles stay on the service. You can download Beacon’s Swift source and UI tests from its public Store listing.

### State on a signed-in phone

A [server Live App](live-apps.md) has a public version and a private installation on each recipient’s phone. The host runs the reviewed code with the saved state in an isolated runtime. It commits a new result, state and optional CSV together if the run number still matches. The author supplies no infrastructure and receives no access to the installation.

With an approved [file trigger](live-apps.md#run-on-upload), saving a matching upload also queues its file ID. A server worker checks consent, version and file availability again before committing the result. It records completion in the same transaction as the app state and optional report. Generated reports cannot trigger new runs. Queued uploads can survive a restart. The browser and MCP client do not need to stay connected.

For a [connected app](connected.md), the host reads an approved public source, normalizes each record and passes a JSON string into one declared field. The isolated app has no network handle. The host rechecks the owner's session, Store access and app revision before saving. A completed check commits the app result, private state and optional CSV together. Stopping a check prevents a late response from writing to the phone.

[Agent Workers](agent-workers.md) use the same host boundaries. Qwen chooses an index or abstains. A semantic check can reject the selection. The host constructs the detail lookup from the original provider and the chosen public ID. Model output never becomes an execution command or URL. Only a confirmed result updates app memory. An abstention still updates the check history.

### A separate camera request

[Lens](releases/1.7-preview.md) uses an independent, short-lived link. The first tab to accept it owns the exchange. Only an explicit send uploads a resized JPEG. The originating MCP session can read it once. The phone owner checks the reply before opening a destination or saving a card. Local scans and location pins stay out of the MCP session.

### Background execution

A paired client can ask for a watch on one version of an installed app. Approval happens on the phone. The hosted worker stores progress and supplies confirmed events to the isolated calculation. The client may then disconnect. Push is optional. The phone owner can inspect recent results and stop the watch. [Follow a live run](releases/1.10-preview.md).

[Phone tools](tools.md) · [Store tasks](store.md) · [Security](../SECURITY.md) · [Home](../README.md)
