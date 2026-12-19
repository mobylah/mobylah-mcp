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

    // GENERATED_TESTS
}
