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
  <a href="docs/tools.md"><strong>12 tools</strong></a> ·
  <a href="ROADMAP.md"><strong>Roadmap</strong></a>
</p>

**Mobylah MCP** gives your agent a web phone of its own. Watch it work across apps, tap to take control and hand it back when you’re ready.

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
  <a href="https://mobylah.com/phone#pixels"><img src="docs/images/pixels.svg" width="32%" alt="Draw a whale — open Pixels"></a>
  <a href="https://mobylah.com/phone#read"><img src="docs/images/reader.svg" width="32%" alt="Compare peaks — open Reader"></a>
  <a href="docs/passes.md"><img src="docs/images/passes.svg" width="32%" alt="Draft a pass — open the owner approval walkthrough"></a>
</p>

- **Pixels** — Draw a cyan whale on a blank canvas and save it in Photos.
- **Reader** — Look up Everest and K2, calculate the height difference and save both sources in Notes.
- **Passes** — Ask the owner to approve a private invitation draft for Robinhood Chain holders. Try the [guest Store](https://mobylah.com/my-phone#store) without a wallet. Only the organizer can open a [closed beta invitation](docs/releases/1.3-beta.md).

[Copy a task](docs/connect.md) · [See the approval screen](docs/passes.md)

## Run the JavaScript examples

Use Node.js 24 or later from the repository root. Only the optional browser check needs a separate install.

| Command | What it does |
| --- | --- |
| `npm run watch` | Compare two releases, save a note and schedule a review. |
| `npm run browser` | Add a [local mobile WebKit check](docs/browser.md) of the GitHub pages before pairing. |
| `npm run demo` | Solve a sample board offline. |
| `npm test` | Run all offline checks. |
| `npm run lights` | Solve the board on a paired phone. |
| `npm run passes` | Request a draft in [My phone](https://mobylah.com/my-phone#connect). |

Each live example opens its own MCP session. Run these examples in a private terminal. The scripts use deterministic rules and need no model key.

[1.0 Guest phone](docs/releases/1.0.md) · [1.1 My phone](docs/releases/1.1.md) · [1.2 Store](docs/releases/1.2.md) · [1.3 beta](docs/releases/1.3-beta.md) · [All releases](https://github.com/mobylah/mobylah-mcp/releases)

<details>
<summary>Access, privacy and supported apps</summary>

Pair only with an agent you trust. Use sample data. A paired tab stays available for up to 20 minutes. Disconnect on the phone to end access early.

This client targets Mobylah’s built-in web apps. Native iOS control, unrestricted browsing and unattended scheduling are outside its scope. See the [tool schemas](docs/tools.json) and [session rules](docs/tools.md).

</details>

---

<p align="center">
  <a href="https://mobylah.com"><img src="docs/images/icon.svg" width="42" alt="Mobylah website"></a><br>
  <a href="SECURITY.md">Security</a> · <a href="CONTRIBUTING.md">Contributing</a> · <a href="https://mobylah.com/phone">Open phone</a>
</p>
