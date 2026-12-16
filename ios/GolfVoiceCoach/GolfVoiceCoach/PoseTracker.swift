import AVFoundation
import Vision

/// Holds what the body tracker has seen. Safe to use from any thread.
final class PoseCollector {
    private let lock = NSLock()
    private var samples: [PoseSample] = []
    private var collecting = false
    private var newest: PoseSample?

    func add(_ sample: PoseSample) {
        lock.lock()
        newest = sample
        if collecting { samples.append(sample) }
        lock.unlock()
    }

    /// The most recent frame's result.
    var latest: PoseSample? {
        lock.lock()
        defer { lock.unlock() }
        return newest
    }

    /// Starts keeping every result, for a take.
    func begin() {
        lock.lock()
        samples = []
        collecting = true
        lock.unlock()
    }

    /// Stops keeping results and returns the take's.
    func finish() -> [PoseSample] {
        lock.lock()
        defer { lock.unlock() }
        collecting = false
        let result = samples
        samples = []
        return result
    }
}

/// Finds the golfer's joints in each video frame, on the phone.
///
/// Works on one frame at a time. A frame that arrives while the last one is
/// still being looked at is skipped, so the camera is never held up.
final class PoseTracker: FrameConsumer {
    let collector = PoseCollector()

    private let queue = DispatchQueue(label: "coach.pose", qos: .userInitiated)
    private let lock = NSLock()
    private var busy = false
    private let request = VNDetectHumanBodyPoseRequest()

    private static let joints: [(VNHumanBodyPoseObservation.JointName, BodyJoint)] = [
        (.nose, .nose), (.neck, .neck),
        (.leftShoulder, .leftShoulder), (.rightShoulder, .rightShoulder),
        (.leftElbow, .leftElbow), (.rightElbow, .rightElbow),
        (.leftWrist, .leftWrist), (.rightWrist, .rightWrist),
        (.leftHip, .leftHip), (.rightHip, .rightHip),
        (.leftKnee, .leftKnee), (.rightKnee, .rightKnee),
        (.leftAnkle, .leftAnkle), (.rightAnkle, .rightAnkle),
    ]

    func consume(_ sampleBuffer: CMSampleBuffer) {
        lock.lock()
        if busy {
            lock.unlock()
            return
        }
        busy = true
        lock.unlock()

        queue.async {
            if let sample = self.detect(in: sampleBuffer) {
                self.collector.add(sample)
            }
            self.lock.lock()
            self.busy = false
            self.lock.unlock()
        }
    }

    private func detect(in sampleBuffer: CMSampleBuffer) -> PoseSample? {
        guard let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return nil }
        let width = Double(CVPixelBufferGetWidth(pixelBuffer))
        let height = Double(CVPixelBufferGetHeight(pixelBuffer))
        guard width > 0, height > 0 else { return nil }
        let aspect = width / height
        let time = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sampleBuffer))

        let handler = VNImageRequestHandler(cvPixelBuffer: pixelBuffer, orientation: .up, options: [:])
        do {
            try handler.perform([request])
        } catch {
            return nil
        }

        var sample = PoseSample(time: time, aspect: aspect)
        guard let body = request.results?.first,
              let points = try? body.recognizedPoints(.all) else { return sample }
        for (name, joint) in Self.joints {
            guard let point = points[name], point.confidence > 0 else { continue }
            sample.joints[joint] = PosePoint(x: Double(point.location.x) * aspect,
                                             y: Double(point.location.y),
                                             confidence: Double(point.confidence))
        }
        return sample
    }
}
