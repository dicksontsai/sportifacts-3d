import Foundation
@testable import CoachCore

/// Makes the tracked frames of a made-up golfer, so the swing finder can be
/// tested against timings that are known exactly.
///
/// The hands ride a circle around a point between the shoulders. Each swing
/// is: stand still, swing back smoothly, then one smooth move from the top
/// through the ball to the finish, and hold.
struct SyntheticSwing {
    var framesPerSecond = 60.0
    var still = 1.0
    var backswing = 0.80
    var downswing = 0.27
    var hold = 1.0
    /// Tracking jitter, in image heights.
    var jitter = 0.003
    var swings = 1
    var backswingDegrees = 170.0
    var finishDegrees = 150.0
    /// Seconds into each swing between which the wrists are out of view.
    var handsHidden: ClosedRange<Double>?
    var showsAnkles = true
    var seed: UInt64 = 1

    /// How far through a smooth move the hands are, for a share of its time.
    static func ease(_ u: Double) -> Double {
        let v = min(max(u, 0), 1)
        return 10 * v * v * v - 15 * v * v * v * v + 6 * v * v * v * v * v
    }

    /// Seconds from the top to the finish, chosen so the hands pass the ball
    /// exactly `downswing` seconds after the top.
    var topToFinish: Double {
        let target = backswingDegrees / (backswingDegrees + finishDegrees)
        var low = 0.0
        var high = 1.0
        for _ in 0..<50 {
            let middle = (low + high) / 2
            if SyntheticSwing.ease(middle) < target { low = middle } else { high = middle }
        }
        return downswing / ((low + high) / 2)
    }

    var period: Double { still + backswing + topToFinish + hold }

    func samples() -> [PoseSample] {
        var random = Jitter(seed: seed)
        let back = backswingDegrees * Double.pi / 180
        let finish = finishDegrees * Double.pi / 180
        let through = topToFinish
        let count = Int(period * Double(swings) * framesPerSecond)
        var result: [PoseSample] = []
        for i in 0..<count {
            // Start the clock well above zero, like a camera's clock.
            let time = Double(i) / framesPerSecond
            let t = time.truncatingRemainder(dividingBy: period)
            let angle: Double
            if t < still {
                angle = 0
            } else if t < still + backswing {
                angle = -back * SyntheticSwing.ease((t - still) / backswing)
            } else if t < still + backswing + through {
                angle = -back + (back + finish) * SyntheticSwing.ease((t - still - backswing) / through)
            } else {
                angle = finish
            }
            let handX = 0.28 + 0.26 * sin(angle)
            let handY = 0.60 - 0.26 * cos(angle)

            var joints: [BodyJoint: PosePoint] = [:]
            func put(_ joint: BodyJoint, _ x: Double, _ y: Double) {
                joints[joint] = PosePoint(x: x + random.next() * jitter, y: y + random.next() * jitter,
                                          confidence: 0.9)
            }
            put(.leftShoulder, 0.32, 0.62)
            put(.rightShoulder, 0.24, 0.62)
            put(.leftHip, 0.31, 0.40)
            put(.rightHip, 0.25, 0.40)
            if showsAnkles {
                put(.leftAnkle, 0.33, 0.06)
                put(.rightAnkle, 0.23, 0.06)
            }
            let hidden = handsHidden.map { $0.contains(t) } ?? false
            if !hidden {
                put(.leftWrist, handX + 0.01, handY)
                put(.rightWrist, handX - 0.01, handY)
            }
            result.append(PoseSample(time: 5000 + time, aspect: 9.0 / 16.0, joints: joints))
        }
        return result
    }
}

/// Repeatable bell-curve noise, the same on every machine.
struct Jitter {
    private var state: UInt64

    init(seed: UInt64) { state = seed &* 2862933555777941757 &+ 3037000493 }

    private mutating func uniform() -> Double {
        state = state &* 6364136223846793005 &+ 1442695040888963407
        return (Double(state >> 11) + 0.5) / 9007199254740992.0
    }

    mutating func next() -> Double {
        let a = uniform()
        let b = uniform()
        return (-2 * log(a)).squareRoot() * cos(2 * Double.pi * b)
    }
}
