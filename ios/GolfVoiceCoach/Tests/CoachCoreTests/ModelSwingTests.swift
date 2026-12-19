import Foundation
import XCTest
@testable import CoachCore

/// Runs the swing finder on the Golf Swing Lab model's own swing, as a camera
/// on a tripod would see it. The model says exactly when its swing starts,
/// reaches the top and meets the ball, so this shows how far off the app's
/// timing is. The swings are in Fixtures/model-swings.json, which
/// Tools/export-reference.mjs writes.
final class ModelSwingTests: XCTestCase {
    struct Reference: Decodable {
        struct Mark: Decodable {
            var id: String
            var t: Double
        }
        struct Swing: Decodable {
            var club: String
            var fps: Double
            var startsAt: Double
            var backswing: Double
            var downswing: Double
            var marks: [Mark]
            /// For each view, for each frame, for each joint: across and up, in metres.
            var frames: [String: [[[Double]]]]
        }
        var joints: [String]
        var swings: [Swing]
    }

    static func loadReference() throws -> Reference {
        let folder = try XCTUnwrap(Bundle.module.resourceURL)
        let url = folder.appendingPathComponent("Fixtures/model-swings.json")
        return try JSONDecoder().decode(Reference.self, from: Data(contentsOf: url))
    }

    /// The frames as the body tracker would report them: a picture 2.4 m tall
    /// with the golfer's feet near the bottom, measured in picture heights.
    static func samples(_ swing: Reference.Swing, view: String, joints: [String]) -> [PoseSample] {
        let pictureHeight = 2.4
        return (swing.frames[view] ?? []).enumerated().map { index, frame in
            var sample = PoseSample(time: 100 + Double(index) / swing.fps)
            for (name, point) in zip(joints, frame) {
                guard let joint = BodyJoint(rawValue: name) else { continue }
                sample.joints[joint] = PosePoint(x: (point[0] + 1.2) / pictureHeight,
                                                 y: (point[1] + 0.15) / pictureHeight, confidence: 0.9)
            }
            return sample
        }
    }

    func testEveryJointHasAName() throws {
        let reference = try Self.loadReference()
        XCTAssertEqual(Set(reference.joints), Set(BodyJoint.allCases.map { $0.rawValue }))
    }

    func testFindsTheModelSwingFromBothCameraPositions() throws {
        let reference = try Self.loadReference()
        XCTAssertFalse(reference.swings.isEmpty)
        for swing in reference.swings {
            for view in ["faceOn", "downTheLine"] {
                let label = "\(swing.club) \(view)"
                let analysis = MotionAnalyzer.analyze(Self.samples(swing, view: view, joints: reference.joints))
                XCTAssertEqual(analysis.wholeBodyFraction, 1, accuracy: 0.001, label)
                XCTAssertEqual(analysis.swings.count, 1, label)
                guard let found = analysis.swings.first else { continue }
                print(String(format: "MODEL %@: start %.3f (true %.3f), backswing %.3f (true %.3f), downswing %.3f (true %.3f), tempo %.2f (true %.2f)",
                             label, found.start, swing.startsAt, found.backswing, swing.backswing,
                             found.downswing, swing.downswing, found.ratio, swing.backswing / swing.downswing))
                // How close the timing is today. Tighten these as it improves.
                XCTAssertEqual(found.start, swing.startsAt, accuracy: 0.08, label)
                XCTAssertEqual(found.backswing, swing.backswing, accuracy: 0.08, label)
                XCTAssertEqual(found.downswing, swing.downswing, accuracy: 0.04, label)
                XCTAssertEqual(found.ratio, swing.backswing / swing.downswing, accuracy: 0.5, label)
            }
        }
    }
}
