# Release Watch

**Two dependencies shipped. You have time to review one.** Compare the latest public releases, keep the original links in Notes and put the first review on tomorrow’s calendar.

[Watch the 18-second run](https://github.com/mobylah/mobylah-mcp/releases/download/v1.2.0/Mobylah-Release-Watch.mp4) · [See the client](../examples/review.mjs) · [Open the phone](https://mobylah.com/phone)

![Playwright and Mobile MCP on a Mobylah guest phone](images/review.jpg)

## Try it without a phone

Use Node.js 24+ in a terminal. No access token, model key or package install is required for this path.

```sh
git clone https://github.com/mobylah/mobylah-mcp.git
cd mobylah-mcp
npm run watch -- --preview
```

Replace the defaults with any two distinct public GitHub repositories that publish releases.

```sh
npm run watch -- --preview microsoft/playwright mobile-next/mobile-mcp
```

The command requests public metadata from GitHub and prints the exact note and task. A missing release, unsupported tag, oversized title or rate limit stops the run before pairing.

## Add a mobile browser check

The optional check runs **locally** in a fresh Playwright WebKit context at 390 × 844. It visits the two public GitHub release pages and checks the final link, tag, publication time and presence of a breaking changes heading against the API. A mismatch stops the run. No personal browser profile is used.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright@1.66.0
npx playwright install webkit
npm run browser -- --preview
```

This downloads a browser. Skip this step if you only want the API version. The example supports GitHub releases only. It does not provide a general browser inside the guest phone.

## Save the review

1. Open a [guest phone](https://mobylah.com/phone) in a fresh tab. Keep the home screen visible.
2. Run `npm run watch`, or `npm run browser` if you installed WebKit. Review the proposed note, then type `yes` in the terminal.
3. Select **Connect agent**, enter the one-time code and approve. Return to the terminal and press Enter.
4. Watch the client save and reopen the note, check Reminders, add tomorrow’s task in Calendar and verify the result in Reminders. Tap the phone to interrupt it.

The reminder lives in the web phone. It schedules a review for a person. It does not run an unattended upgrade. When the client finishes, it disconnects. To try again, return to the home screen in the same tab and pair again. Matching notes and existing or completed tasks are reused. A different note under the same title stops the run. If the connection drops, inspect both apps before retrying.

## What decided the recorded run?

| Public release | Published (UTC) | Breaking Changes heading |
| --- | --- | --- |
| [Playwright v1.66.0](https://github.com/microsoft/playwright/releases/tag/v1.66.0) | Dec 10, 2026 | Yes |
| [Mobile MCP 1.0.22](https://github.com/mobile-next/mobile-mcp/releases/tag/1.0.22) | Dec 12, 2026 | No |

The [comparison](../examples/releases.mjs) prioritizes an explicit Markdown heading. If both or neither are flagged it uses publication time, then repository name to resolve ties. The absence of a heading says nothing about upgrade safety. Release bodies never become phone instructions. Today’s result may differ.

The clip uses actual guest-phone screens with condensed timing. The first run wrote one note and one reminder. A second run on that phone wrote neither. This is a deterministic reference client. To have your own MCP agent choose the steps, give it the following task with public release links and access to a web reader.

> Compare the two releases. Choose one for me to review tomorrow and explain why. Pair with my Mobylah guest phone and wait for my approval. Check Notes and Reminders first. Save the decision with both source links and add one reminder if missing. Reopen both to verify. Stop if I take over.

[Connect an agent](connect.md) · [Phone actions](../examples/watch.mjs) · [Tests](../tests/watch.test.mjs) · [Home](../README.md)
