# Mobylah roadmap

## Available now

| Version | Try it |
| --- | --- |
| [1.0 · Guest phone](docs/releases/1.0.md) | Open a phone without an account, give an agent a job and take over mid-task. |
| [1.1 · My phone](docs/releases/1.1.md) | Return to a saved profile and choose which apps to share. |
| [1.2 · Store](docs/releases/1.2.md) | Find an app by task, review its permissions and approve a private Passes draft. |
| [Release Watch](docs/browser.md) | Compare two public releases, verify them in optional local WebKit and save a review on the phone. |

The hosted product and the [JavaScript client](https://github.com/mobylah/mobylah-mcp/releases/tag/client-v0.1.0) have separate version numbers. See [all releases](https://github.com/mobylah/mobylah-mcp/releases).

## Next target · Passes on Robinhood Chain testnet

A team wants to invite early holders to a limited beta. The agent prepares the terms. The owner chooses the token, snapshot block and minimum balance, then explicitly approves publication.

The test for this milestone is two eligible wallets racing for the last seat. Exactly one gets in. A retry returns the existing invitation, and a server restart must preserve the limit. Balance checks, public claims and issuance are still planned.

## Exploring

- **Agent Browser** — Let an agent follow a mobile link through redirects, show what it sees and hand control back at sign-in. The first public experiment is the two-page Release Watch check.
- **Mobile Check** — Compare two viewport widths, capture a blocked control and attach the evidence to a task.
- **Scheduled checks** — Run a scoped recurring task with a visible history, a usage limit and a stop switch.
- **More Store apps** — Give developers a way to declare actions, limits and permissions that the owner can inspect before installing.

These are directions for the public phone. Timing and scope can change.

[How it works](docs/architecture.md) · [Contribute](CONTRIBUTING.md) · [Home](README.md)
