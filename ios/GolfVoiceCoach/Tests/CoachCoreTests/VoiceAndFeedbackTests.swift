import XCTest
@testable import CoachCore

final class VoiceCommandTests: XCTestCase {
    func testHearsCommands() {
        XCTAssertEqual(VoiceCommandParser.command(in: "start"), .start)
        XCTAssertEqual(VoiceCommandParser.command(in: "OK, start recording."), .start)
        XCTAssertEqual(VoiceCommandParser.command(in: "Stop recording"), .stop)
        XCTAssertEqual(VoiceCommandParser.command(in: "I'm done"), .stop)
        XCTAssertEqual(VoiceCommandParser.command(in: "say that again"), .repeatFeedback)
    }

    func testTakesTheLatestCommand() {
        XCTAssertEqual(VoiceCommandParser.command(in: "start no wait stop"), .stop)
        XCTAssertEqual(VoiceCommandParser.command(in: "stop and start"), .start)
    }

    func testIgnoresOtherWords() {
        XCTAssertNil(VoiceCommandParser.command(in: ""))
        XCTAssertNil(VoiceCommandParser.command(in: "recording"))
        XCTAssertNil(VoiceCommandParser.command(in: "nice shot, that one was starting left"))
        XCTAssertNil(VoiceCommandParser.command(in: "nonstop"))
    }
}

final class FeedbackComposerTests: XCTestCase {
    private func analysis(_ swings: [SwingTiming], duration: Double = 8, wholeBody: Double = 1,
                          rate: Double = 60) -> TakeAnalysis {
        TakeAnalysis(duration: duration, sampleCount: Int(duration * rate), poseRate: rate,
                     wholeBodyFraction: wholeBody, swings: swings)
    }

    private func swing(start: Double = 2, backswing: Double, downswing: Double) -> SwingTiming {
        SwingTiming(start: start, top: start + backswing, impact: start + backswing + downswing,
                    peakHandSpeed: 20)
    }

    func testReadsNumbersTheWayAVoiceShould() {
        XCTAssertEqual(FeedbackComposer.number(3.0, decimals: 1), "3")
        XCTAssertEqual(FeedbackComposer.number(2.96, decimals: 1), "3")
        XCTAssertEqual(FeedbackComposer.number(2.74, decimals: 1), "2.7")
        XCTAssertEqual(FeedbackComposer.number(0.80, decimals: 2), "0.8")
        XCTAssertEqual(FeedbackComposer.number(0.27, decimals: 2), "0.27")
        XCTAssertEqual(FeedbackComposer.number(10, decimals: 1), "10")
    }

    func testOneSwingOnTempo() {
        let text = FeedbackComposer.spoken(for: analysis([swing(backswing: 0.81, downswing: 0.27)]))
        XCTAssertEqual(text, "Backswing 0.81 seconds, downswing 0.27. Tempo 3 to 1. That matches the 3 to 1 model.")
    }

    func testSlowAndQuickBackswings() {
        let slow = FeedbackComposer.spoken(for: analysis([swing(backswing: 1.2, downswing: 0.3)]))
        XCTAssertTrue(slow.contains("Tempo 4 to 1."))
        XCTAssertTrue(slow.contains("backswing is slow"))
        let quick = FeedbackComposer.spoken(for: analysis([swing(backswing: 0.55, downswing: 0.27)]))
        XCTAssertTrue(quick.contains("Tempo 2 to 1."))
        XCTAssertTrue(quick.contains("backswing is quick"))
    }

    func testSeveralSwings() {
        let text = FeedbackComposer.spoken(for: analysis([
            swing(start: 1, backswing: 0.75, downswing: 0.30),
            swing(start: 4, backswing: 0.90, downswing: 0.30),
        ]))
        XCTAssertTrue(text.hasPrefix("I saw 2 swings. On the last one: Backswing 0.9 seconds"))
        XCTAssertTrue(text.contains("Before that: 2.5 to 1."))
    }

    func testNoSwingTooShortAndOutOfFrame() {
        XCTAssertTrue(FeedbackComposer.spoken(for: analysis([])).contains("did not find a full swing"))
        XCTAssertTrue(FeedbackComposer.spoken(for: analysis([], duration: 0.4)).contains("too short"))
        let cutOff = FeedbackComposer.spoken(for: analysis([], wholeBody: 0.25))
        XCTAssertTrue(cutOff.contains("only 25 percent"))
    }

    func testWarnsWhenTrackingWasSlow() {
        let text = FeedbackComposer.spoken(for: analysis([swing(backswing: 0.8, downswing: 0.27)], rate: 14))
        XCTAssertTrue(text.contains("only followed 14 frames a second"))
    }
}
