import Foundation

/// Body joints the coach uses, named from the golfer's own point of view.
enum BodyJoint: String, CaseIterable, Codable {
    case nose, neck
    case leftShoulder, rightShoulder
    case leftElbow, rightElbow
    case leftWrist, rightWrist
    case leftHip, rightHip
    case leftKnee, rightKnee
    case leftAnkle, rightAnkle
}

/// One joint in one video frame.
///
/// `x` and `y` are both measured in image heights, so distances are the same
/// in every direction: `y` runs from 0 at the bottom of the picture to 1 at
/// the top, and `x` runs from 0 at the left edge to `aspect` at the right.
struct PosePoint: Equatable {
    var x: Double
    var y: Double
    var confidence: Double
}

/// Everything the body tracker saw in one video frame.
/// `joints` is empty when nobody was found.
struct PoseSample {
    static let minConfidence = 0.3

    /// Seconds on the camera's clock.
    var time: Double
    /// Picture width divided by picture height.
    var aspect: Double = 9.0 / 16.0
    var joints: [BodyJoint: PosePoint] = [:]

    func point(_ joint: BodyJoint) -> PosePoint? {
        guard let point = joints[joint], point.confidence >= PoseSample.minConfidence else { return nil }
        return point
    }

    private func middle(_ a: BodyJoint, _ b: BodyJoint) -> (x: Double, y: Double)? {
        guard let p = point(a), let q = point(b) else { return nil }
        return ((p.x + q.x) / 2, (p.y + q.y) / 2)
    }

    /// Where the hands are: between the wrists when both are seen, or the one
    /// wrist that is.
    var hands: (x: Double, y: Double)? {
        if let both = middle(.leftWrist, .rightWrist) { return both }
        if let one = point(.leftWrist) ?? point(.rightWrist) { return (one.x, one.y) }
        return nil
    }

    /// Distance from the middle of the shoulders to the middle of the hips.
    /// Used as the ruler, so results do not depend on how far away the
    /// camera stands.
    var torsoLength: Double? {
        guard let top = middle(.leftShoulder, .rightShoulder),
              let bottom = middle(.leftHip, .rightHip) else { return nil }
        let dx = top.x - bottom.x
        let dy = top.y - bottom.y
        return (dx * dx + dy * dy).squareRoot()
    }

    /// True when shoulders, hips, a wrist and an ankle are all in view.
    var showsWholeBody: Bool {
        guard torsoLength != nil, hands != nil else { return false }
        return point(.leftAnkle) != nil || point(.rightAnkle) != nil
    }
}
