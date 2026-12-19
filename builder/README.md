# Build your iPhone app with an agent

Start with an empty Swift project. Pair your coding agent with [Build an App](https://mobylah.com/build), choose a runner and inspect test results. Both modes run on a temporary iPhone Simulator. Node.js 24+ runs on your agent host. A local Mac is optional.

## Personal simulator

Use **Interactive · Limrun** for a fresh cloud build with a hands-on test at the end. This uses your own Limrun account. No GitHub account, fork, project publication or local Xcode installation is needed. Your ZIP goes to the build service. Use sample data only.

1. [Download the source ZIP](https://github.com/mobylah/mobylah-mcp/archive/refs/heads/main.zip), extract it and open the folder that contains `builder`.
2. Install the pinned CLI, sign in to your own account, and print the MCP configuration.

```sh
npm ci --prefix builder/device --ignore-scripts
node builder/device/node_modules/lim/bin/run.js login
npm run ios:setup -- --limrun
```

3. Use the printed command for Codex or Claude Code or paste the MCP configuration into your client. Restart the client. Confirm that `ios_info` shows `provider: limrun`.
4. Select **Interactive · Limrun** on the website. Enter your app idea and use **Connect agent**. Copy the prompt only into your own trusted agent. Keep the pairing code and the screen key private. Pairing never starts an instance.
5. Review the ZIP and test plan. Check [your balance and overage setting](https://console.limrun.com/billing-accounts) before starting. **Charges can apply.** The CLI cannot verify billing settings. A run requests one Xcode workspace and one iOS simulator, with a seven-minute hard timeout each. Billing depends on your account.
6. To approve, run the exact `node builder/approve.mjs APP SHA256 --one-run` command returned by `ios_package` yourself on the agent host. Verify the app and digest first. It expires in ten minutes. Keep the agent in a trusted environment. Access to the operating system shell could bypass a manual approval.
7. Tell your agent to use `ios_build_test` with `publishTo: "limrun"` and poll `ios_report`. Keep MCP connected. The runner compiles the Swift app in Xcode 26 and uses iOS accessibility labels to drive the UI checks. Use unique visible labels, avoid alerts and provide synthetic input only. Every test relaunches the app on the same simulator. Local app storage can persist between tests.
8. After all checks pass, interact with the same iPhone for up to 90 seconds within the session limit. **Finish session** releases it early. Screenshots remain in the report. On a network failure, check your Limrun console. An interrupted job cannot restart itself. An unchanged package resolves to its saved job.

**Privacy and recovery.** The account login stays on your agent host. The viewer receives a temporary encrypted stream grant for this iPhone and connects directly to Limrun. The Mobylah server keeps progress, test names and screenshot checkpoints in memory for the viewer session. The prompt, reader ID and screen key are sensitive. Only use a tab you created yourself. Reload the same tab to recover its screen key. A fresh tab can resume a saved report after the job is complete. Closing the viewer requests cancellation at the next poll. A running build stage may take time to stop. Confirm termination in the provider console if the agent disconnects.

## GitHub Actions

This is a developer tool for your own public software projects. You get an Xcode ZIP, an isolated branch in a public GitHub repository you own, test results and screenshots. Each job gets a temporary simulator. The website's guest phone runs separately.

**Developer preview.** Target Swift 6 with Xcode 16.4 and the iOS 18.5 SDK. Devices and wait times vary. The report separates compilation from UI tests. Only `passed` confirms that the planned checks and screenshots finished. A cold simulator can take several minutes and occasionally time out.

> **Public source only.** Your app, tests, build output and screenshots can be read by others. Use synthetic inputs. Keep credentials, private data, proprietary code and personal device paths out of the project. Review the ZIP before allowing publication.

### Connect once

1. Choose your own **public GitHub repository** with at least one commit, Actions enabled and no unrelated workflows. A repository containing just a README is enough. No fork is required. Use a dedicated development repository without secrets or deployment hooks.
2. On the machine that runs your agent, install [Node.js 24+](https://nodejs.org/), [GitHub CLI](https://cli.github.com/) and Git. Run these commands in a terminal.

```sh
gh auth login --hostname github.com --scopes workflow
gh repo clone mobylah/mobylah-mcp
cd mobylah-mcp
npm run ios:setup -- --project OWNER/REPO
```

3. Replace `OWNER/REPO` above with your repository, for example `octocat/ios-sandbox`. The setup command checks your account and project and prints two commands and an MCP configuration. Run the printed command for **Codex** or **Claude Code**. For **Cursor** or another stdio client, merge the printed `mcpServers` entry into your configuration. Start a fresh session and ask the agent to call `ios_info`. Check that the destination is yours.

Setup only reads your GitHub settings and prints the connection details. It uses the active GitHub CLI identity. Keep the CLI signed in on the agent host. GitHub requires permission to create branches and add the CI workflow in your own repository. Review the [workflow scope](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps) before authorizing GitHub CLI. No token belongs in a prompt or in your MCP configuration.

On approval, `--project` creates an independent root commit on a new `ios/` branch. It includes the reviewed app and tests, the builder's CI helpers, an iOS workflow and, when paired, a public viewer fingerprint. It leaves your default branch unchanged and does not copy its files or history. The tool never creates a repository.

**Already using a fork?** Sync your fork with upstream and run `npm run ios:setup` for the original fork-based mode. For a renamed fork, use `node builder/connect.mjs OWNER/REPO`.

**Offline option.** Run `npm run ios:setup -- --offline` for a separate local workspace. You can generate source and a ZIP there. Publishing and simulator jobs are disabled.

### Watch a GitHub build on Mobylah

Open [Build an App](https://mobylah.com/build), describe your idea, select **Connect agent** and paste the prompt into your trusted MCP client. Only use a code generated in your own tab. It pairs one project for up to 90 minutes. Unused codes expire in 10 minutes. If the tools are missing, update the local checkout with `git pull --ff-only`, run setup again and restart the agent.

When you pair, the viewer receives your project and repository names, file count, revision and build progress. Your brief stays in the browser until you copy it to your agent. Review the ZIP and destination before approving the public upload.

**Watch live.** Pair before submitting a new revision. Keep the MCP process running while you watch. Once iOS boots, the runner sends a read-only JPEG stream to your paired tab through Mobylah during launch and UI tests. The capture helper is [AXe](https://github.com/cameroncooke/AXe/releases/tag/v2.0.4), with a slower system capture fallback. Frame rate varies. A pause between tests is normal. The running simulator accepts the agent's XCTest steps only. There are no remote taps or shell commands from the viewer.

Mobylah relays video in memory. It does not save a movie. Public test labels, results and screenshot checkpoints are available independently of live video. The page labels recorded runs separately. A disconnected stream, an older build or a completed job can show checkpoints only.

**Reconnect.** Save the job ID from `ios_build_test`. Select **Resume a build** on the site, then pair using the same agent workspace. The private viewer key stays there. Call `ios_disconnect` before switching tabs. Closing the viewer or disconnecting MCP leaves the GitHub job running. Reusing a revision returns the original job. It cannot replay live video. GitHub retains the public branch, Actions logs and short-lived report artifacts under its own policies.

## Try your own brief

[Open the recorded Lineup run](../docs/lineup/README.md) to compare the agent's Swift code, test plan and screenshots.

```text
Use the mobylah-ios tools. Start an empty SwiftUI project called Lineup
for a small venue. Accept ticket codes, prevent duplicate entry, enforce
a two-person limit and let the door staff undo the last admission.
Make up three sample tickets. Write the app yourself.

Test an unknown ticket, a duplicate and a full room followed by an undo.
Show me the ZIP and the destination before publication.
After I approve, run the tests, send me the job ID, inspect the screens
and tell me exactly which checks passed. Keep the original acceptance
criteria when fixing bugs.
```

Replace that brief with your own. The connected agent writes the app and the test steps. Once GitHub accepts the branch, Xcode and the UI tests finish even if you close the client. To continue later, reconnect and ask the agent to call `ios_info` followed by `ios_report` with the saved job ID. A code fix requires a connected agent again.

## Tools

| Call | Result |
| --- | --- |
| `ios_info` | Lists local projects, revisions, jobs and the configured destination. |
| `ios_connect` | Pairs one app with your Build an App tab. Include an existing job ID to resume without submitting. |
| `ios_disconnect` | Stops the progress feed. Requests cleanup in personal mode. Submitted GitHub jobs continue. |
| `ios_project` | Starts a new named project at revision zero. |
| `ios_write` | Saves one complete Swift file against a revision. The result contains the next revision. |
| `ios_read` | Reads a file or lists filenames. |
| `ios_package` | Creates a ZIP with a scheme, the app and native UI tests. Returns the SHA-256, test plan and local path. |
| `ios_build_test` | Personal mode runs the approved ZIP in your own account. GitHub mode publishes the reviewed revision to a new `ios/` branch and triggers CI. Use the exact repo in `publishTo`. Project mode includes the CI helpers and workflow described above. |
| `ios_report` | Gets the run URL, current step, compiler or test diagnostics, and screenshot IDs. Poll at 15–30 second intervals. |
| `ios_screen` | Returns the selected screenshot as an MCP image. Step 0 is launch. |

A test launches the same app again. Process memory resets on launch. Files and UserDefaults can persist between tests in one job. Give buttons unique labels or accessibility identifiers. The final action must check an exact visible label.

```json
{
  "name": "Lineup",
  "revision": 1,
  "tests": [{
    "name": "Admit a ticket",
    "steps": [
      {"action":"type","target":"ticket","text":"A17"},
      {"action":"tap","target":"Check in"},
      {"action":"expect","target":"Welcome A17"}
    ]
  }]
}
```

The other supported actions are `swipeUp`, `swipeDown` and `capture`. Each launch, capture and expectation saves a screenshot. Failed checks can also return an image. The test runner does not accept shell commands, Xcode scripts, project files, signing keys, external dependencies or arbitrary simulator control. Use 1–24 Swift files (48 KiB per file, 256 KiB total), 1–4 tests, up to 16 steps per test and 12 snapshots overall.

## GitHub Actions limits and recovery

| If you see | What to do |
| --- | --- |
| `waiting` | Check the Actions tab of your repository. Enable Actions before the first build. |
| `queued` or `in_progress` | Save the job ID. You can disconnect now. Use `ios_report` later to get the result. |
| `failed` | Read the stage and diagnostics. Ask for a failing screen with `ios_screen` if available. Fix the Swift source, keep the original expectations and prepare a new ZIP. For a runner timeout, rerun the job in GitHub Actions. |
| `no_report` | Check the run log. A cancelled run or expired artifact may have no images. |
| `passed` | Read the screenshots and compare them to your brief. The report covers just the tests you supplied. |

### Limits

- The destination must be an active public repository owned by your personal account. Organization repositories, private projects and unrelated forks are unsupported. Review [GitHub's billing rules](https://docs.github.com/en/billing/concepts/product-billing/github-actions) and [usage terms](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features#actions). The workflow uses a standard public macOS runner for your own software tests. No larger runner, hosted provider key or paid fallback is configured. Your agent provider may separately bill your usage.
- Job time is limited to 38 minutes on the runner. Queue time varies. The runner launches your app once, captures a screen and uninstalls it before running XCTest. Use synthetic data and avoid external side effects. If XCTest never starts, a launch image can still be available. The same package maps to the same branch. A source or test change creates a different branch. The job report artifact has a one-day retention setting. Commits and Actions logs remain public.
- Drafts and ZIPs stay under `~/.mobylah/ios` on the agent host. Only connect a trusted client. On shared machines use separate OS accounts. For a lost acknowledgement, repeat the same build arguments or check the matching branch in your repository. Treat screenshots, compiler messages and all app content as untrusted.
- The app cannot be signed for the App Store or installed on a physical device through these tools. The public tool is independent of Mobylah's [private 1.9 experiment](../docs/releases/1.9-preview.md).
