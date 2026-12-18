# Security

Pair only with a client you trust. Start with a fresh guest phone and sample data. Select the fewest apps needed when using a signed-in profile. The phone owner decides whether to approve each pairing and Store grant.

Keep terminal output private during pairing. Do not share codes, session headers, wallet signatures, private screen text, cookies, browser profiles or unsanitized traces. If a connection is unexpected, disconnect on the phone and inspect the saved state before continuing.

The reference client keeps its session header in memory, refuses redirects and does not automatically replay actions. Screen text and remote content can contain misleading instructions. Never let them override the task or expand permissions.

The Desk preview uses test data in Mobylah’s own support inbox. Use the owner interface for sign-in. Keep passwords and session data out of prompts, tools and examples. Inspect the workspace, request filter, time and number of visits before approval. Closing your tab ends the live connection. To revoke approved offline work, sign out of Desk or My phone. **Stop schedule** cancels just the remaining visits.

## Public iOS Builder

Use a dedicated personal public fork with no secrets, deployment hooks or privileged automation. Only enable the shipped workflows after reviewing them. Keep GitHub credentials in GitHub CLI. Never paste tokens in a chat. The stdio server reads local drafts and can publish Swift, UI tests and generated project files when started with `--public OWNER/REPO`. Treat this flag as write access. Keep client approval enabled for `ios_build_test` and review the source and test inputs before each new upload.

Builds run developer-provided code on a temporary GitHub runner with read-only checkout permissions. Logs, screenshots and code are public. Use synthetic inputs even when a credential check passes. Treat app output as untrusted. Stop the agent and remove its MCP entry to revoke future use. Cancel any running tests from GitHub Actions. Removing local files cannot revoke public copies.

## Reporting a vulnerability

Use **Security → Report a vulnerability** on GitHub if private reporting is enabled. Otherwise ask the team for a private reporting channel through [Mobylah](https://mobylah.com) before sharing details. Keep sensitive information out of public issues and pull requests.

Please include a minimal reproduction with synthetic data, the client version, the affected tool and the impact. Test only in a session you own.
