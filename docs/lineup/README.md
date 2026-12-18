# Lineup · Who gets the last seat?

We asked an MCP coding agent to build a small SwiftUI app for a soundcheck. The room holds two people. Three people have valid tickets. Can the third person get in after the door staff undo the last check-in?

[Source and Xcode project](https://github.com/mobylah/mobylah-mcp/tree/286aa3ef0b4f2a8729653511c792e762078bb6c2/App) · [UI test steps](https://github.com/mobylah/mobylah-mcp/blob/286aa3ef0b4f2a8729653511c792e762078bb6c2/App/plan.json) · [GitHub Actions run](https://github.com/mobylah/mobylah-mcp/actions/runs/50408613906) · [MCP report](report.json)

**Three tests passed on an iPhone 16 Simulator running iOS 18.5 with Xcode 16.4.** GitHub Actions built the app and ran XCTest in the maintainer repository. A fresh MCP client retrieved the report with `ios_report` and the screenshots with `ios_screen`. The images below are the JPEGs returned by MCP. Each test begins with a fresh launch. Consecutive checks can capture the same screen.

### Unknown ticket

| Open | Enter Q07 | Confirm zero admissions |
| --- | --- | --- |
| ![Ready](mob-1-00.jpg) | ![Unknown ticket](mob-1-03.jpg) | ![Zero of two](mob-1-04.jpg) |

### Duplicate ticket

| Open | Admit A17 | Try A17 again | Confirm one admission |
| --- | --- | --- | --- |
| ![Ready](mob-2-00.jpg) | ![Welcome A17](mob-2-03.jpg) | ![Already inside](mob-2-06.jpg) | ![One of two](mob-2-07.jpg) |

### Capacity and undo

| [Open](mob-3-00.jpg) and admit A17 and B24, then try C36 | Undo B24 | Retry C36 | Confirm a full room |
| --- | --- | --- | --- |
| ![At capacity](mob-3-07.jpg) | ![Removed B24](mob-3-09.jpg) | ![Welcome C36](mob-3-12.jpg) | ![Two of two](mob-3-13.jpg) |

This run used synthetic codes. Earlier attempts encountered runner delays and simulator startup timeouts. The current workflow separates compilation, initial launch and UI testing. A successful build alone does not mark the tests as passed.

[Connect your own agent and start a blank app](../../builder/README.md)
