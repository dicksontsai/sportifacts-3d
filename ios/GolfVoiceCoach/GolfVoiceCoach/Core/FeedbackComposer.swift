import Foundation

/// The tempo the coach compares against: the backswing takes three times as
/// long as the downswing. These are the timings the Golf Swing Lab model in
/// Sportifacts 3D plays a full swing at.
enum TempoModel {
    static let ratio = 3.0
    static let backswing = 0.80
    static let downswing = 0.27
    /// A measured ratio this close to the model counts as a match.
    static let tolerance = 0.3
}

/// Turns the numbers from a take into the sentences the coach says.
enum FeedbackComposer {
    static let minWholeBodyFraction = 0.6
    static let minPoseRate = 25.0

    static func spoken(for analysis: TakeAnalysis) -> String {
        let seconds = Int(analysis.duration.rounded())
        guard analysis.sampleCount >= 5, analysis.duration >= 1 else {
            return "That was too short for me to see anything. Say start when you are ready."
        }
        if analysis.wholeBodyFraction < minWholeBodyFraction {
            let percent = Int((analysis.wholeBodyFraction * 100).rounded())
            return "I recorded \(seconds) seconds, but I could see your whole body only \(percent) percent of the time. "
                + "Move the phone back until you fit in the picture from head to feet."
        }
        guard let last = analysis.swings.last else {
            return "I recorded \(seconds) seconds and did not find a full swing. "
                + "Hold still at address for a moment before you swing, so I can tell where it starts."
        }

        var parts: [String] = []
        if analysis.swings.count > 1 {
            parts.append("I saw \(analysis.swings.count) swings. On the last one:")
        }
        parts.append("Backswing \(number(last.backswing, decimals: 2)) seconds, "
            + "downswing \(number(last.downswing, decimals: 2)).")
        parts.append("Tempo \(number(last.ratio, decimals: 1)) to 1.")
        parts.append(verdict(for: last.ratio))
        if analysis.swings.count > 1 {
            let earlier = analysis.swings.dropLast().suffix(3).map { number($0.ratio, decimals: 1) }
            parts.append("Before that: \(earlier.joined(separator: ", ")) to 1.")
        }
        if analysis.poseRate < minPoseRate {
            parts.append("Timing is rough, because I only followed \(Int(analysis.poseRate.rounded())) frames a second.")
        }
        return parts.joined(separator: " ")
    }

    static func verdict(for ratio: Double) -> String {
        let target = number(TempoModel.ratio, decimals: 1)
        if abs(ratio - TempoModel.ratio) <= TempoModel.tolerance {
            return "That matches the \(target) to 1 model."
        }
        if ratio > TempoModel.ratio {
            return "The model is \(target) to 1, so your backswing is slow for that downswing."
        }
        return "The model is \(target) to 1, so your backswing is quick for that downswing."
    }

    /// A number as the voice should read it: "3" rather than "3.0".
    static func number(_ value: Double, decimals: Int) -> String {
        var text = String(format: "%.\(decimals)f", value)
        if text.contains(".") {
            while text.hasSuffix("0") { text.removeLast() }
            if text.hasSuffix(".") { text.removeLast() }
        }
        return text
    }
}
