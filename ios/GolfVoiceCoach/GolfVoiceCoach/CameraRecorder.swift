import AVFoundation

/// Anything that wants to look at each video frame as it arrives.
protocol FrameConsumer: AnyObject {
    /// Called on the camera's own queue. Must return quickly.
    func consume(_ sampleBuffer: CMSampleBuffer)
}

/// Runs the camera, hands every frame to the body tracker, and writes the
/// frames to a movie file while a take is being recorded.
///
/// The movie has no sound: the microphone belongs to the voice commands.
final class CameraRecorder: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate {
    static let preferredFramesPerSecond = 60.0

    let session = AVCaptureSession()
    /// Set before the camera starts.
    var consumer: FrameConsumer?

    private let sessionQueue = DispatchQueue(label: "coach.camera.session")
    private let videoQueue = DispatchQueue(label: "coach.camera.video", qos: .userInitiated)
    private let output = AVCaptureVideoDataOutput()
    private var input: AVCaptureDeviceInput?

    // Used on the video queue only.
    private var pendingURL: URL?
    private var writer: AVAssetWriter?
    private var writerInput: AVAssetWriterInput?
    private var firstTime = CMTime.invalid
    private var lastTime = CMTime.invalid

    // MARK: - Camera

    /// Starts the camera, or switches it to the other side of the phone.
    /// `completion` is called on the main thread.
    func start(position: AVCaptureDevice.Position, completion: @escaping (Bool) -> Void) {
        sessionQueue.async {
            let ready = self.configure(position: position)
            if ready && !self.session.isRunning { self.session.startRunning() }
            DispatchQueue.main.async { completion(ready) }
        }
    }

    func resume() {
        sessionQueue.async {
            if self.input != nil && !self.session.isRunning { self.session.startRunning() }
        }
    }

    private func configure(position: AVCaptureDevice.Position) -> Bool {
        guard let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: position),
              let newInput = try? AVCaptureDeviceInput(device: device) else { return false }
        guard connect(newInput) else { return false }
        // Chosen after the camera is connected, so the session does not put
        // its own choice of mode back.
        Self.preferFrameRate(Self.preferredFramesPerSecond, on: device)
        return true
    }

    private func connect(_ newInput: AVCaptureDeviceInput) -> Bool {
        session.beginConfiguration()
        defer { session.commitConfiguration() }

        let oldInput = input
        if let oldInput { session.removeInput(oldInput) }
        session.sessionPreset = session.canSetSessionPreset(.hd1920x1080) ? .hd1920x1080 : .high
        guard session.canAddInput(newInput) else {
            if let oldInput, session.canAddInput(oldInput) { session.addInput(oldInput) }
            return false
        }
        session.addInput(newInput)
        input = newInput

        if !session.outputs.contains(output) {
            output.videoSettings = [
                kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarFullRange,
            ]
            output.alwaysDiscardsLateVideoFrames = true
            output.setSampleBufferDelegate(self, queue: videoQueue)
            guard session.canAddOutput(output) else { return false }
            session.addOutput(output)
        }
        // The phone stands upright on the tripod, so turn the frames upright.
        if let connection = output.connection(with: .video), connection.isVideoRotationAngleSupported(90) {
            connection.videoRotationAngle = 90
        }
        return true
    }

    /// A swing is over in about a second, so more frames matter more than
    /// more pixels. Picks a 1080p mode that can run at `rate`, if there is one.
    private static func preferFrameRate(_ rate: Double, on device: AVCaptureDevice) {
        let candidates = device.formats.filter { format in
            let size = CMVideoFormatDescriptionGetDimensions(format.formatDescription)
            let pixels = CMFormatDescriptionGetMediaSubType(format.formatDescription)
            return size.width == 1920 && size.height == 1080
                && (pixels == kCVPixelFormatType_420YpCbCr8BiPlanarFullRange
                    || pixels == kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange)
                && format.videoSupportedFrameRateRanges.contains { $0.maxFrameRate >= rate }
        }
        // The mode whose top speed is closest to what is asked keeps the
        // widest view and the best light.
        func topRate(_ format: AVCaptureDevice.Format) -> Double {
            format.videoSupportedFrameRateRanges.map { $0.maxFrameRate }.max() ?? 0
        }
        guard let format = candidates.min(by: { topRate($0) < topRate($1) }) else { return }
        do {
            try device.lockForConfiguration()
            device.activeFormat = format
            let frame = CMTime(value: 1, timescale: CMTimeScale(rate))
            device.activeVideoMinFrameDuration = frame
            device.activeVideoMaxFrameDuration = frame
            device.unlockForConfiguration()
        } catch {
            // The camera keeps its normal mode.
        }
    }

    // MARK: - Recording

    /// Starts writing frames to `url` from the next frame on.
    func startRecording(to url: URL) {
        videoQueue.async { self.pendingURL = url }
    }

    /// Finishes the movie. `completion` is called on the main thread with the
    /// file and its length in seconds, or nil if nothing was written.
    func stopRecording(completion: @escaping (URL?, Double) -> Void) {
        videoQueue.async {
            self.pendingURL = nil
            let writer = self.writer
            let writerInput = self.writerInput
            let seconds = CMTimeGetSeconds(CMTimeSubtract(self.lastTime, self.firstTime))
            self.writer = nil
            self.writerInput = nil
            guard let writer, let writerInput, writer.status == .writing else {
                DispatchQueue.main.async { completion(nil, 0) }
                return
            }
            writerInput.markAsFinished()
            writer.finishWriting {
                let saved = writer.status == .completed
                DispatchQueue.main.async { completion(saved ? writer.outputURL : nil, saved ? seconds : 0) }
            }
        }
    }

    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer,
                       from connection: AVCaptureConnection) {
        write(sampleBuffer)
        consumer?.consume(sampleBuffer)
    }

    private func write(_ sampleBuffer: CMSampleBuffer) {
        let time = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
        if let url = pendingURL, writer == nil {
            pendingURL = nil
            beginWriting(to: url, firstFrame: sampleBuffer, at: time)
        }
        guard let writer, let writerInput, writer.status == .writing else { return }
        if writerInput.isReadyForMoreMediaData, writerInput.append(sampleBuffer) {
            lastTime = time
        }
    }

    private func beginWriting(to url: URL, firstFrame: CMSampleBuffer, at time: CMTime) {
        guard let format = CMSampleBufferGetFormatDescription(firstFrame) else { return }
        let size = CMVideoFormatDescriptionGetDimensions(format)
        var settings = output.recommendedVideoSettingsForAssetWriter(writingTo: .mov)
            ?? [AVVideoCodecKey: AVVideoCodecType.h264]
        settings[AVVideoWidthKey] = Int(size.width)
        settings[AVVideoHeightKey] = Int(size.height)
        do {
            try? FileManager.default.removeItem(at: url)
            let writer = try AVAssetWriter(outputURL: url, fileType: .mov)
            let writerInput = AVAssetWriterInput(mediaType: .video, outputSettings: settings,
                                                 sourceFormatHint: format)
            writerInput.expectsMediaDataInRealTime = true
            guard writer.canAdd(writerInput) else { return }
            writer.add(writerInput)
            guard writer.startWriting() else { return }
            writer.startSession(atSourceTime: time)
            self.writer = writer
            self.writerInput = writerInput
            firstTime = time
            lastTime = time
        } catch {
            // No movie for this take; the spoken feedback still works.
        }
    }
}
