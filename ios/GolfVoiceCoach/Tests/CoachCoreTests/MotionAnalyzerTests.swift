import XCTest
@testable import CoachCore

final class MotionAnalyzerTests: XCTestCase {
    func testFindsOneSwingAtSixtyFrames() {
        for seed in UInt64(1)...8 {
            var take = SyntheticSwing()
            take.seed = seed
            let analysis = MotionAnalyzer.analyze(take.samples())
            XCTAssertEqual(analysis.swings.count, 1, "seed \(seed)")
            guard let swing = analysis.swings.first else { continue }
            XCTAssertEqual(swing.start, take.still, accuracy: 0.08, "seed \(seed)")
            XCTAssertEqual(swing.backswing, 0.80, accuracy: 0.08, "seed \(seed)")
            XCTAssertEqual(swing.downswing, 0.27, accuracy: 0.05, "seed \(seed)")
            XCTAssertEqual(swing.ratio, 3.0, accuracy: 0.6, "seed \(seed)")
            XCTAssertEqual(analysis.wholeBodyFraction, 1, accuracy: 0.001)
            XCTAssertEqual(analysis.poseRate, 60, accuracy: 1)
        }
    }

    func testFindsOneSwingAtThirtyFrames() {
        for seed in UInt64(1)...8 {
            var take = SyntheticSwing()
            take.framesPerSecond = 30
            take.seed = seed
            let analysis = MotionAnalyzer.analyze(take.samples())
            XCTAssertEqual(analysis.swings.count, 1, "seed \(seed)")
            guard let swing = analysis.swings.first else { continue }
            XCTAssertEqual(swing.backswing, 0.80, accuracy: 0.10, "seed \(seed)")
            XCTAssertEqual(swing.downswing, 0.27, accuracy: 0.06, "seed \(seed)")
        }
    }

    func testFindsEverySwingInOneTake() {
        var take = SyntheticSwing()
        take.swings = 3
        let analysis = MotionAnalyzer.analyze(take.samples())
        XCTAssertEqual(analysis.swings.count, 3)
        for (index, swing) in analysis.swings.enumerated() {
            XCTAssertEqual(swing.start, take.still + Double(index) * take.period, accuracy: 0.08)
            XCTAssertEqual(swing.backswing, 0.80, accuracy: 0.08)
            XCTAssertEqual(swing.downswing, 0.27, accuracy: 0.05)
        }
    }

    func testSlowBackswingReadsAsHigherRatio() {
        var slow = SyntheticSwing()
        slow.backswing = 1.2
        slow.downswing = 0.30
        var quick = SyntheticSwing()
        quick.backswing = 0.6
        quick.downswing = 0.25
        let slowRatio = MotionAnalyzer.analyze(slow.samples()).swings.first?.ratio ?? 0
        let quickRatio = MotionAnalyzer.analyze(quick.samples()).swings.first?.ratio ?? 0
        XCTAssertEqual(slowRatio, 4.0, accuracy: 0.9)
        XCTAssertEqual(quickRatio, 2.4, accuracy: 0.5)
        XCTAssertGreaterThan(slowRatio, quickRatio + 0.6)
    }

    func testPracticeSwingAndShortSwingCount() {
        var practice = SyntheticSwing()
        practice.backswing = 1.0
        practice.downswing = 0.45
        XCTAssertEqual(MotionAnalyzer.analyze(practice.samples()).swings.count, 1)

        var short = SyntheticSwing()
        short.backswingDegrees = 100
        short.finishDegrees = 90
        XCTAssertEqual(MotionAnalyzer.analyze(short.samples()).swings.count, 1)
    }

    func testStandingStillIsNotASwing() {
        var take = SyntheticSwing()
        take.backswingDegrees = 0.001
        take.finishDegrees = 0.001
        XCTAssertTrue(MotionAnalyzer.analyze(take.samples()).swings.isEmpty)
    }

    func testSlowArmRaiseIsNotASwing() {
        var take = SyntheticSwing()
        take.backswing = 2.0
        take.downswing = 1.2
        XCTAssertTrue(MotionAnalyzer.analyze(take.samples()).swings.isEmpty)
    }

    func testShortLossOfHandsIsBridged() {
        var take = SyntheticSwing()
        take.handsHidden = 1.30...1.40
        XCTAssertEqual(MotionAnalyzer.analyze(take.samples()).swings.count, 1)
        take.handsHidden = 1.85...1.95
        XCTAssertEqual(MotionAnalyzer.analyze(take.samples()).swings.count, 1)
    }

    func testLongLossOfHandsIsNotGuessed() {
        var take = SyntheticSwing()
        take.handsHidden = 1.2...1.7
        XCTAssertTrue(MotionAnalyzer.analyze(take.samples()).swings.isEmpty)
    }

    func testCutOffFeetLowerTheWholeBodyShare() {
        var take = SyntheticSwing()
        take.showsAnkles = false
        let analysis = MotionAnalyzer.analyze(take.samples())
        XCTAssertEqual(analysis.wholeBodyFraction, 0, accuracy: 0.001)
        XCTAssertTrue(FeedbackComposer.spoken(for: analysis).contains("whole body"))
    }

    func testEmptyAndNobodyTakes() {
        XCTAssertTrue(MotionAnalyzer.analyze([]).swings.isEmpty)
        let nobody = (0..<120).map { PoseSample(time: Double($0) / 60) }
        let analysis = MotionAnalyzer.analyze(nobody)
        XCTAssertTrue(analysis.swings.isEmpty)
        XCTAssertEqual(analysis.wholeBodyFraction, 0)
        XCTAssertEqual(analysis.duration, 119.0 / 60, accuracy: 0.001)
    }
}
