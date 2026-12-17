<p align="center">
  <a href="https://mobylah.com/lights/b33b">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/images/cover-dark.svg">
      <img src="docs/images/cover.svg" width="100%" alt="Mobylah MCP — A phone for your AI agent. Try the six-tap Lights challenge in a guest web phone.">
    </picture>
  </a>
</p>

<p align="center">
  <a href="docs/connect.md"><strong>Connect</strong></a> ·
  <a href="docs/tools.md"><strong>12 tools</strong></a> ·
  <a href="docs/passes.md"><strong>Passes</strong></a> ·
  <a href="src/client.mjs"><strong>Client source</strong></a>
</p>

**Mobylah MCP** gives your agent a web phone of its own. Watch it work, tap to take control and hand it back when you’re ready.

## Try the six-tap challenge

[Open board B33B](https://mobylah.com/lights/b33b) in a fresh tab and select **Connect agent**. The guest phone needs no wallet or account.

**Codex** on macOS or Linux · [Claude Code, Cursor and other clients](docs/connect.md)

```sh
codex mcp add mobylah --url \
https://mobylah.com/phone/mcp
```

In a new chat, ask your agent to solve the board.

> Call phone_pair on Mobylah. Show me the code and wait for approval. Then turn off every light in as few taps as possible. Check the board after each move. Leave the result on screen.

Enter the code on the phone within three minutes. Approve and tell the agent to continue. Keep the tab open. **Tap the screen halfway through** to pause the agent, then select **Return to agent**.

<details>
<summary>See how the example solves B33B</summary>

The cover illustrates a run of the [example client](examples/lights.mjs). It reads the tiles and calculates a shortest path. Each tap flips the selected tile and its horizontal and vertical neighbors. The client checks the returned board before using the next control ID.

```text
Board   b33b → b31c → b390 → a080 → 2c00 → c800 → 0000
Tap        —     15     13      8      5      2      1
Lights    10      8      7      3      3      3      0
```

The [offline test](tests/lights.test.mjs) checks all 4,096 reachable boards. Your agent can take a different route to the same result.

</details>

## Give it another job

<p align="center">
  <a href="https://mobylah.com/phone#pixels"><img src="docs/images/pixels.svg" width="32%" alt="Draw a whale — open Pixels"></a>
  <a href="https://mobylah.com/phone#read"><img src="docs/images/reader.svg" width="32%" alt="Compare peaks — open Reader"></a>
  <a href="docs/passes.md"><img src="docs/images/passes.svg" width="32%" alt="Draft a pass — open the owner approval walkthrough"></a>
</p>

- **Pixels** — Draw a cyan whale on a blank canvas and save it in Photos.
- **Reader** — Look up Everest and K2, calculate the height difference and save both sources in Notes.
- **Passes** — Ask the owner to approve a private invitation draft for Robinhood Chain holders. Passes saves drafts only, without checking balances or sending invitations.

[Copy a task](docs/connect.md) · [See the approval screen](docs/passes.md)

## Run the JavaScript examples

Use Node.js 24 or later from the repository root. No packages to install.

| Command | What it does |
| --- | --- |
| `npm run demo` | Solve a sample board offline. |
| `npm test` | Run all offline checks. |
| `npm run lights` | Solve the board on a paired phone. |
| `npm run passes` | Request a draft in [My phone](https://mobylah.com/my-phone#connect). |

The two live examples use separate MCP sessions. Run them in a private terminal. Both work without a model key.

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
