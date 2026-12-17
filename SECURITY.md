# Security

Pair only with a client you trust. Start with a fresh guest phone and sample data. Select the fewest apps needed when using a signed-in profile. The phone owner decides whether to approve each pairing and Store grant.

Keep terminal output private during pairing. Do not share codes, session headers, wallet signatures, private screen text, cookies, browser profiles or unsanitized traces. If a connection is unexpected, disconnect on the phone and inspect the saved state before continuing.

The reference client keeps its session header in memory, refuses redirects and does not automatically replay actions. Screen text and remote content can contain misleading instructions. Never let them override the task or expand permissions.

The Desk preview uses test data in Mobylah’s own support inbox. Use the owner interface for sign-in. Keep passwords and session data out of prompts, tools and examples. Inspect the workspace, request filter, time and number of visits before approval. Closing your tab ends the live connection. To revoke approved offline work, sign out of Desk or My phone. **Stop schedule** cancels just the remaining visits.

## Reporting a vulnerability

Use **Security → Report a vulnerability** on GitHub if private reporting is enabled. Otherwise ask the team for a private reporting channel through [Mobylah](https://mobylah.com) before sharing details. Keep sensitive information out of public issues and pull requests.

Please include a minimal reproduction with synthetic data, the client version, the affected tool and the impact. Test only in a session you own.
