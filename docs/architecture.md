# Inside a paired phone

![A client sends actions through MCP to a web phone. The owner pairs and can pause the session.](images/flow.svg)

### 1. The client asks for a connection

Your MCP client or the [JavaScript examples](../examples) initialize a session at `https://mobylah.com/phone/mcp`. The client requests a short-lived code with `phone_pair`. Enter the code in the tab you want to share. Phone actions require the owner’s approval.

### 2. Screen actions reference the current revision

`phone_screen` returns the current app, revision and visible controls. A tap or typed value references a control on that revision. The next response supplies a new screen. Stop if the owner takes over or the result differs from the expected state. A timed-out action may already have happened.

### 3. The owner decides what the agent can do

The guest phone is a temporary web workspace. Keep its tab open. In [My phone](https://mobylah.com/my-phone), the owner also selects which apps to share. Installing Passes requires a separate decision. A Store request can include its first draft, so the client checks the request result before any new action.

[Agent Browser](releases/1.4-preview.md) uses a separate permission per job. The owner sees the start page, goal, optional phrase and return interval. Approval queues the job on the server. Screenshots stay in My phone. A paired agent can read its own text result until disconnection. Use **Stop task** to cancel pending visits.

[Desk](releases/1.5-preview.md) accepts a workspace name, a filter and timing. After approval, the hosted worker runs the schedule independently. Each visit opens an isolated mobile WebKit session. Before saving a draft, Desk verifies the current login, authorization, inbox revision and request. An expired login or a revoked grant stops the write. The paired client can see progress and counts for its own request.

### 4. Verify the outcome

[Release Watch](browser.md) reads GitHub on the client side, then uses the phone’s visible controls. It opens the saved note and compares the entire text. It checks the task in Calendar and Reminders before closing the session. The phone does not need GitHub credentials.

| Surface | Scope |
| --- | --- |
| [Web phone](https://mobylah.com/phone) · `/phone/mcp` | Built-in apps, owner-approved pairing and screen controls. The six Store tools also require a signed-in profile and app permissions. |
| [Store tasks](store.md) · `/phone/mcp` | Review a plan against one installed Swift edition. Each scheduled run starts with a fresh simulator. |
| [Build an App](https://mobylah.com/build) · `/build/mcp` | Prepare the source and tests for a new app. Use the phone endpoint after installing a project. |
| [Cloud Studio](https://mobylah.com/studio) · `/mcp` | Separate invitation-only workspace. Guest pairing does not grant Studio access. |
| [Optional WebKit](../examples/browser.mjs) | Local, isolated check of two public GitHub release pages. |

The repository contains the public reference client, examples and tests. Mobylah hosts the phone service. The hosted runtime and private profiles stay on the service. You can download Beacon’s Swift source and UI tests from its public Store listing.

### A separate camera request

[Lens](releases/1.7-preview.md) uses an independent, short-lived link. The first tab to accept it owns the exchange. Only an explicit send uploads a resized JPEG. The originating MCP session can read it once. The phone owner checks the reply before opening a destination or saving a card. Local scans and location pins stay out of the MCP session.

[All 18 phone tools](tools.md) · [Owner approval walkthrough](passes.md) · [Security](../SECURITY.md) · [Home](../README.md)
