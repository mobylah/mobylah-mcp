import XCTest

private struct Command: Decodable {
    let action: String
    let target: String?
    let text: String?
}

final class MobylahUITests: XCTestCase {
    @MainActor
    private func snapshot(_ app: XCUIApplication, _ name: String) {
        let image = XCTAttachment(screenshot: app.screenshot())
        image.name = name
        image.lifetime = .keepAlways
        add(image)
    }

    @MainActor
    func runSteps(_ encoded: String, number: Int) throws {
        continueAfterFailure = false
        let steps = try JSONDecoder().decode([Command].self, from: XCTUnwrap(Data(base64Encoded: encoded)))
        let app = XCUIApplication()
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_US"]
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 8))
        defer { app.terminate() }
        snapshot(app, "mob-\(number)-00")
        for (index, step) in steps.enumerated() {
            let marker = String(format: "mob-%d-%02d", number, index + 1)
            guard app.state == .runningForeground else {
                XCTFail("\(marker) App left the foreground")
                return
            }
            if step.action == "swipeUp" { app.swipeUp(); continue }
            if step.action == "swipeDown" { app.swipeDown(); continue }
            if step.action == "capture" { snapshot(app, marker); continue }

            let value = try XCTUnwrap(step.target)
            let isCheck = step.action == "expect"
            let predicate = isCheck ? NSPredicate(format: "label == %@", value)
                : NSPredicate(format: "identifier == %@ OR label == %@", value, value)
            let elements = app.descendants(matching: .any).matching(predicate)
            let item = elements.firstMatch
            guard item.waitForExistence(timeout: 5), item.isHittable else {
                snapshot(app, marker)
                let labels = app.descendants(matching: .any).allElementsBoundByIndex
                    .prefix(24).map(\.label).filter { !$0.isEmpty }.joined(separator: " / ")
                XCTFail("\(marker) Expected visible \(value). Found \(labels.prefix(600))")
                return
            }
            if isCheck {
                snapshot(app, marker)
                continue
            }
            guard elements.count == 1, item.isEnabled else {
                snapshot(app, marker)
                XCTFail("\(marker) Use a unique enabled control for \(value)")
                return
            }
            item.tap()
            if step.action == "type" {
                // The software keyboard service can start late on a newly booted simulator.
                // Hardware keyboard mode can accept text without showing a software keyboard.
                _ = app.keyboards.firstMatch.waitForExistence(timeout: 4)
                item.typeText(try XCTUnwrap(step.text))
            }
        }
    }

    @MainActor
    func testFlow1() throws { try runSteps("W3siYWN0aW9uIjoidHlwZSIsInRhcmdldCI6InRpY2tldCIsInRleHQiOiJRMDcifSx7ImFjdGlvbiI6InRhcCIsInRhcmdldCI6IkNoZWNrIGluIn0seyJhY3Rpb24iOiJleHBlY3QiLCJ0YXJnZXQiOiJVbmtub3duIHRpY2tldCJ9LHsiYWN0aW9uIjoiZXhwZWN0IiwidGFyZ2V0IjoiSW5zaWRlOiAwIG9mIDIifV0=", number: 1) }

    @MainActor
    func testFlow2() throws { try runSteps("W3siYWN0aW9uIjoidHlwZSIsInRhcmdldCI6InRpY2tldCIsInRleHQiOiJBMTcifSx7ImFjdGlvbiI6InRhcCIsInRhcmdldCI6IkNoZWNrIGluIn0seyJhY3Rpb24iOiJleHBlY3QiLCJ0YXJnZXQiOiJXZWxjb21lIEExNyJ9LHsiYWN0aW9uIjoidHlwZSIsInRhcmdldCI6InRpY2tldCIsInRleHQiOiJBMTcifSx7ImFjdGlvbiI6InRhcCIsInRhcmdldCI6IkNoZWNrIGluIn0seyJhY3Rpb24iOiJleHBlY3QiLCJ0YXJnZXQiOiJBbHJlYWR5IGluc2lkZSJ9LHsiYWN0aW9uIjoiZXhwZWN0IiwidGFyZ2V0IjoiSW5zaWRlOiAxIG9mIDIifV0=", number: 2) }

    @MainActor
    func testFlow3() throws { try runSteps("W3siYWN0aW9uIjoidHlwZSIsInRhcmdldCI6InRpY2tldCIsInRleHQiOiJBMTcifSx7ImFjdGlvbiI6InRhcCIsInRhcmdldCI6IkNoZWNrIGluIn0seyJhY3Rpb24iOiJ0eXBlIiwidGFyZ2V0IjoidGlja2V0IiwidGV4dCI6IkIyNCJ9LHsiYWN0aW9uIjoidGFwIiwidGFyZ2V0IjoiQ2hlY2sgaW4ifSx7ImFjdGlvbiI6InR5cGUiLCJ0YXJnZXQiOiJ0aWNrZXQiLCJ0ZXh0IjoiQzM2In0seyJhY3Rpb24iOiJ0YXAiLCJ0YXJnZXQiOiJDaGVjayBpbiJ9LHsiYWN0aW9uIjoiZXhwZWN0IiwidGFyZ2V0IjoiQXQgY2FwYWNpdHkifSx7ImFjdGlvbiI6InRhcCIsInRhcmdldCI6IlVuZG8gbGFzdCBlbnRyeSJ9LHsiYWN0aW9uIjoiZXhwZWN0IiwidGFyZ2V0IjoiSW5zaWRlOiAxIG9mIDIifSx7ImFjdGlvbiI6InR5cGUiLCJ0YXJnZXQiOiJ0aWNrZXQiLCJ0ZXh0IjoiQzM2In0seyJhY3Rpb24iOiJ0YXAiLCJ0YXJnZXQiOiJDaGVjayBpbiJ9LHsiYWN0aW9uIjoiZXhwZWN0IiwidGFyZ2V0IjoiV2VsY29tZSBDMzYifSx7ImFjdGlvbiI6ImV4cGVjdCIsInRhcmdldCI6Ikluc2lkZTogMiBvZiAyIn1d", number: 3) }
}
