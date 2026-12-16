import Foundation

/// The three moments of one swing, in seconds from the start of the take.
struct SwingTiming: Equatable, Codable {
    /// The hands leave their address position.
    var start: Double
    /// The hands change direction at the top.
    var top: Double
    /// The hands are back where they started.
    var impact: Double
    /// Fastest hand speed on the way down, in torso lengths per second.
    var peakHandSpeed: Double

    var backswing: Double { top - start }
    var downswing: Double { impact - top }
    var ratio: Double { downswing > 0 ? backswing / downswing : 0 }
}

/// What the coach measured in one take.
struct TakeAnalysis: Equatable, Codable {
    /// Seconds between the first and last tracked frame.
    var duration: Double
    var sampleCount: Int
    /// Tracked frames per second.
    var poseRate: Double
    /// Share of tracked frames that showed the whole body, 0 to 1.
    var wholeBodyFraction: Double
    var swings: [SwingTiming]
}

/// Finds swings in a take by following the hands.
///
/// A swing is: hands still at address, hands move away and up, hands almost
/// stop at the top, hands come back fast through where they started. All
/// speeds are in torso lengths per second, so camera distance does not matter.
enum MotionAnalyzer {
    struct Settings {
        /// The hand path is resampled to this many points per second.
        var gridRate = 60.0
        /// A longer stretch without hands in view cannot be part of a swing.
        var maxGap = 0.25
        /// The downswing must reach this hand speed.
        var minPeakSpeed = 4.0
        /// At the top the hands slow to this share of the downswing peak.
        var topSpeedFraction = 0.35
        /// Hands slower than this count as still, unless tracking is noisier.
        var minStillSpeed = 0.4
        var maxStillSpeed = 1.5
        /// The backswing starts where the speed last sat under this share of
        /// the backswing's own peak.
        var startSpeedFraction = 0.06
        /// The backswing must reach this hand speed.
        var minBackswingSpeed = 1.0
        var minBackswing = 0.3
        var maxBackswing = 2.5
        var minDownswing = 0.1
        var maxDownswing = 0.7
        /// The hands must rise this far from address to the top.
        var minRise = 0.4
        /// At impact the hands must come back this close to address.
        var maxImpactMiss = 1.0
        /// Time after impact that belongs to the same swing.
        var followThrough = 0.4
        /// The most the start may be placed before the hands visibly move.
        var maxStartLead = 0.1
    }

    static func analyze(_ samples: [PoseSample], settings: Settings = Settings()) -> TakeAnalysis {
        guard let first = samples.first, let last = samples.last, samples.count >= 2 else {
            return TakeAnalysis(duration: 0, sampleCount: samples.count, poseRate: 0,
                                wholeBodyFraction: 0, swings: [])
        }
        let duration = last.time - first.time
        let wholeBody = samples.filter { $0.showsWholeBody }.count
        var analysis = TakeAnalysis(
            duration: duration,
            sampleCount: samples.count,
            poseRate: duration > 0 ? Double(samples.count - 1) / duration : 0,
            wholeBodyFraction: Double(wholeBody) / Double(samples.count),
            swings: [])

        let torsos = samples.compactMap { $0.torsoLength }.sorted()
        guard !torsos.isEmpty else { return analysis }
        let torso = torsos[torsos.count / 2]
        guard torso > 0.01 else { return analysis }

        var track: [HandPoint] = []
        for sample in samples {
            if let hands = sample.hands {
                track.append(HandPoint(t: sample.time - first.time, x: hands.x / torso, y: hands.y / torso))
            }
        }
        guard track.count >= 8, let path = HandPath(track: track, settings: settings) else { return analysis }
        analysis.swings = findSwings(in: path, settings: settings)
        return analysis
    }

    // MARK: - Hand path

    struct HandPoint {
        var t: Double
        var x: Double
        var y: Double
    }

    /// The hand path on an even time grid, with speed at every point.
    struct HandPath {
        let t0: Double
        let rate: Double
        var x: [Double] = []
        var y: [Double] = []
        /// False where the hands were out of view for too long.
        var seen: [Bool] = []
        /// Hand velocity and its size, in torso lengths per second.
        var vx: [Double] = []
        var vy: [Double] = []
        var speed: [Double] = []

        var count: Int { x.count }
        func time(_ index: Double) -> Double { t0 + index / rate }

        init?(track: [HandPoint], settings: Settings) {
            guard let first = track.first, let last = track.last, last.t > first.t else { return nil }
            t0 = first.t
            rate = settings.gridRate
            let n = Int((last.t - first.t) * rate) + 1
            guard n >= 8 else { return nil }

            var rawX = [Double](repeating: 0, count: n)
            var rawY = [Double](repeating: 0, count: n)
            seen = [Bool](repeating: true, count: n)
            var j = 0
            for i in 0..<n {
                let t = first.t + Double(i) / rate
                while j + 2 < track.count && track[j + 1].t < t { j += 1 }
                let a = track[j]
                let b = track[min(j + 1, track.count - 1)]
                let span = b.t - a.t
                let u = span > 0 ? min(max((t - a.t) / span, 0), 1) : 0
                rawX[i] = a.x + (b.x - a.x) * u
                rawY[i] = a.y + (b.y - a.y) * u
                if span > settings.maxGap { seen[i] = false }
            }

            // Light smoothing: a three-point average.
            x = rawX
            y = rawY
            for i in 1..<(n - 1) {
                x[i] = (rawX[i - 1] + rawX[i] + rawX[i + 1]) / 3
                y[i] = (rawY[i - 1] + rawY[i] + rawY[i + 1]) / 3
            }

            // Speed across a tenth of a second, which keeps tracking jitter
            // out of the answer.
            let reach = max(1, Int((rate * 0.05).rounded()))
            vx = [Double](repeating: 0, count: n)
            vy = [Double](repeating: 0, count: n)
            speed = [Double](repeating: 0, count: n)
            for i in 0..<n {
                let a = max(0, i - reach)
                let b = min(n - 1, i + reach)
                let seconds = Double(b - a) / rate
                vx[i] = (x[b] - x[a]) / seconds
                vy[i] = (y[b] - y[a]) / seconds
                speed[i] = (vx[i] * vx[i] + vy[i] * vy[i]).squareRoot()
            }
        }
    }

    // MARK: - Swings

    static func findSwings(in path: HandPath, settings: Settings) -> [SwingTiming] {
        let n = path.count
        guard n >= 8 else { return [] }

        // How fast "still" hands appear to move in this take.
        let sorted = path.speed.sorted()
        let quiet = sorted[n / 10]
        let stillSpeed = min(max(settings.minStillSpeed, 3 * quiet), settings.maxStillSpeed)

        // Fastest moments first: the downswing is the fastest part of a swing.
        var peaks: [Int] = []
        for i in 1..<(n - 1)
        where path.speed[i] >= settings.minPeakSpeed
            && path.speed[i] >= path.speed[i - 1]
            && path.speed[i] > path.speed[i + 1] {
            peaks.append(i)
        }
        peaks.sort { path.speed[$0] > path.speed[$1] }

        var taken: [ClosedRange<Int>] = []
        var swings: [SwingTiming] = []
        let tail = Int(settings.followThrough * path.rate)
        for peak in peaks {
            if taken.contains(where: { $0.contains(peak) }) { continue }
            guard let found = swing(around: peak, in: path, stillSpeed: stillSpeed, settings: settings) else { continue }
            let range = found.startIndex...min(n - 1, found.impactIndex + tail)
            if taken.contains(where: { $0.overlaps(range) }) { continue }
            taken.append(range)
            swings.append(found.timing)
        }
        return swings.sorted { $0.start < $1.start }
    }

    private struct FoundSwing {
        var timing: SwingTiming
        var startIndex: Int
        var impactIndex: Int
    }

    private static func swing(around peak: Int, in path: HandPath, stillSpeed: Double,
                              settings: Settings) -> FoundSwing? {
        let speed = path.speed
        let rate = path.rate
        let n = path.count
        let peakSpeed = speed[peak]

        // Walk back from the fastest moment to early in the downswing, where
        // the hands are already clearly heading down.
        let topLimit = max(0, peak - Int(settings.maxDownswing * rate))
        var early = peak
        while early > topLimit && speed[early] > settings.topSpeedFraction * peakSpeed { early -= 1 }
        guard speed[early] <= settings.topSpeedFraction * peakSpeed, speed[early] > 0 else { return nil }
        let downX = path.vx[early] / speed[early]
        let downY = path.vy[early] / speed[early]
        func downward(_ i: Int) -> Double { path.vx[i] * downX + path.vy[i] * downY }

        // Top: the moment the hands turn around, so they stop moving in the
        // downswing's direction.
        var top = early
        while top > topLimit && downward(top) > 0 { top -= 1 }
        guard downward(top) <= 0 else { return nil }
        var topExact = Double(top)
        if top < n - 1 {
            let before = downward(top)
            let after = downward(top + 1)
            if after > before { topExact += min(max(-before / (after - before), 0), 1) }
        }

        // Backswing: keep walking back over its fastest part and down the
        // other side.
        let backLimit = max(0, top - Int(settings.maxBackswing * rate))
        var start = top
        var backswingPeak = 0.0
        var crossed = false
        while start > backLimit {
            start -= 1
            backswingPeak = max(backswingPeak, speed[start])
            if backswingPeak >= settings.minBackswingSpeed && speed[start] < 0.5 * backswingPeak {
                crossed = true
                break
            }
        }
        guard crossed else { return nil }

        // Start: the last moment the hands were still.
        let startSpeed = max(stillSpeed, settings.startSpeedFraction * backswingPeak)
        var rising = start
        while start > backLimit && speed[start] > startSpeed {
            if speed[start] > 4 * startSpeed { rising = start }
            start -= 1
        }
        guard speed[start] <= startSpeed else { return nil }

        // The takeaway begins gently, so the hands were already moving a
        // little before they looked it. How quickly the speed then builds
        // says how far back to place the start.
        let lead = min(0.5 * Double(rising - start), settings.maxStartLead * rate)
        let startExact = max(Double(start) - lead, Double(backLimit))

        guard path.y[top] - path.y[start] >= settings.minRise else { return nil }

        // Impact: the hands come back closest to where they started.
        let impactLimit = min(n - 1, top + Int(settings.maxDownswing * rate))
        guard impactLimit > top else { return nil }
        let rest = max(0, start - 5)...start
        let addressX = rest.reduce(0) { $0 + path.x[$1] } / Double(rest.count)
        let addressY = rest.reduce(0) { $0 + path.y[$1] } / Double(rest.count)
        func missSquared(_ i: Int) -> Double {
            let dx = path.x[i] - addressX
            let dy = path.y[i] - addressY
            return dx * dx + dy * dy
        }
        var impact = top + 1
        var best = missSquared(impact)
        if impactLimit > top + 1 {
            for i in (top + 2)...impactLimit {
                let miss = missSquared(i)
                if miss < best {
                    best = miss
                    impact = i
                }
            }
        }
        guard best.squareRoot() <= settings.maxImpactMiss else { return nil }

        // Impact usually falls between two grid points; a parabola through
        // the neighbours says where.
        var impactExact = Double(impact)
        if impact > top + 1 && impact < n - 1 {
            let before = missSquared(impact - 1)
            let after = missSquared(impact + 1)
            let curve = before - 2 * best + after
            if curve > 0 {
                impactExact += min(max(0.5 * (before - after) / curve, -0.5), 0.5)
            }
        }

        for i in start...impact where !path.seen[i] { return nil }

        let timing = SwingTiming(start: path.time(startExact), top: path.time(topExact),
                                 impact: path.time(impactExact), peakHandSpeed: peakSpeed)
        guard timing.backswing >= settings.minBackswing, timing.backswing <= settings.maxBackswing,
              timing.downswing >= settings.minDownswing, timing.downswing <= settings.maxDownswing else {
            return nil
        }
        return FoundSwing(timing: timing, startIndex: start, impactIndex: impact)
    }
}
