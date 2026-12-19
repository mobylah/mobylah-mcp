# Mobylah roadmap

## Available now

| Version | Try it |
| --- | --- |
| [1.0 · Guest phone](docs/releases/1.0.md) | Open a phone without an account, give an agent a job and take over mid-task. |
| [1.1 · My phone](docs/releases/1.1.md) | Return to a saved profile and choose which apps to share. |
| [1.2 · Store](docs/releases/1.2.md) | Find an app by task, review its permissions and approve a private Passes draft. |
| [Store tasks](docs/store.md) | Install a free or purchased Swift app, approve a schedule and read results after disconnecting MCP. |
| [Private apps](docs/private-apps.md) | Let an agent check for missing tools, build and test a calculation, install it privately and reuse it via MCP. |
| [Release Watch](docs/browser.md) | Compare two public releases, verify them in optional local WebKit and save a review on the phone. |

The hosted product and the [JavaScript client](https://github.com/mobylah/mobylah-mcp/releases/tag/client-v0.1.0) have separate version numbers. See [all releases](https://github.com/mobylah/mobylah-mcp/releases).

## Closed beta · [Passes 1.3](docs/releases/1.3-beta.md)

Try the guest Store with a sample balance. Invitations are limited to a single organizer and one scoped mobile check per eligible wallet. The next milestone is to confirm the full hosted claim flow with physical wallets and test token holders.

## Public preview · [Agent Browser 1.4](docs/releases/1.4-preview.md)

Try a [public example](https://mobylah.com/my-phone#browser) or approve a site check in My phone. A second, optional read compares the same task after the client closes. Sign-in pages, external redirects and form submissions are outside this preview.

## Public preview · [Desk 1.5](docs/releases/1.5-preview.md)

Sign in to a private [Desk workspace](https://mobylah.com/my-phone#desk) and approve up to four cloud visits. A fresh mobile browser uses the saved session to prepare a private reply from the current inbox. Each visit can save one draft. The preview supports Mobylah’s test inbox only.

## Public preview · [Mobile Check 1.6](docs/releases/1.6-preview.md)

[Compare a public link](https://mobylah.com/check) in mobile WebKit at 390 × 844 and 320 × 693. Inspect the screenshots, check an optional token address and save the result to guest Notes. Run the [MCP sample](examples/mobile-check.mjs) without a wallet.

## Public preview · [Lens 1.7](docs/releases/1.7-preview.md)

Send one chosen picture to an image-capable agent or read printed English locally. Review a plan on the phone, use Maps and Calendar, and reopen saved checklists offline in the same browser. Next test the full flow with real cameras and calendar apps on physical devices.

## Developer preview · [Local Xcode 1.8](docs/releases/1.8-preview.md)

Run two SwiftUI apps on the same simulator. Follow a public Robinhood Chain transfer from Relay into Tide and test broken links. The sample project and 30 offline parser checks are public. The controller used in the experiment is internal.

## Developer preview · [Cloud build 1.9](docs/releases/1.9-preview.md)

Check how a cloud agent built Fairshare from an empty project and tested two screens on an iPhone simulator. The recorded run, Xcode project and offline verifier are public. Cloud provisioning is limited to internal tests. Editable controls and repeatability across different app briefs are still open questions.

## Public developer preview · [iOS Builder](builder/README.md)

Bring a coding agent, write Swift from a blank project and run UI tests on a temporary iPhone Simulator in your own public GitHub repository. You can use a project without a fork. Pair [Build an App](https://mobylah.com/build) before submission to watch the screen live and inspect checkpoints after reconnecting. This uses a separate MCP server and the standard GitHub Actions runner. Private projects, device signing and interactive remote access are out of scope.

## Exploring

- **Scheduled checks** — Run a scoped recurring task with a visible history, a usage limit and a stop switch.
- **More Store apps** — Give developers a way to declare actions, limits and permissions that the owner can inspect before installing.

These are directions for the public phone. Timing and scope can change.

[How it works](docs/architecture.md) · [Contribute](CONTRIBUTING.md) · [Home](README.md)
