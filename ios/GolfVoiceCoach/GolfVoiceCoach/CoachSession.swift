import AVFoundation
import Speech
import SwiftUI
import UIKit

/// Ties the parts together: hears a command, records a take, measures it and
/// says the result.
@MainActor
final class CoachSession: ObservableObject {
    enum Phase: Equatable {
        case starting
        /// Something the golfer has to fix first, with the reason.
        case blocked(String)
        case ready
        case recording
        case analyzing
    }

    /// A take stops by itself after this long.
    static let longestTake = 90.0

    @Published private(set) var phase = Phase.starting
    @Published private(set) var heard = ""
    @Published private(set) var feedback = ""
    @Published private(set) var listeningProblem: String?
    @Published private(set) var microphoneName = ""
    @Published private(set) var usesHeadsetMicrophone = false
    @Published private(set) var livePose: PoseSample?
    @Published private(set) var seesWholeBody = false
    @Published private(set) var elapsed = 0.0
    @Published private(set) var takes: [Take] = []
    @Published private(set) var cameraPosition = AVCaptureDevice.Position.back
    /// Changes whenever the camera is set up again, so the preview refreshes.
    @Published private(set) var cameraGeneration = 0

    let camera = CameraRecorder()
    let store = TakeStore()

    private let tracker = PoseTracker()
    private let voice = VoiceListener()
    private let speaker = Speaker()
    private var begun = false
    private var ticker: Timer?
    private var ticks = 0
    private var recordingSince: Date?
    private var pendingTake: (id: UUID, fileName: String)?
    private var unmute: DispatchWorkItem?

    // MARK: - Starting up

    func begin() async {
        guard !begun else { return }
        begun = true
        takes = store.load()

        #if targetEnvironment(simulator)
        let cameraAllowed = true
        #else
        let cameraAllowed = await AVCaptureDevice.requestAccess(for: .video)
        #endif
        let microphoneAllowed = await AVAudioApplication.requestRecordPermission()
        let speechAllowed = await requestSpeechPermission()
        guard cameraAllowed, microphoneAllowed, speechAllowed else {
            var missing: [String] = []
            if !cameraAllowed { missing.append("the camera") }
            if !microphoneAllowed { missing.append("the microphone") }
            if !speechAllowed { missing.append("speech recognition") }
            phase = .blocked("The coach needs \(missing.joined(separator: " and ")). Allow it in Settings, then come back.")
            begun = false
            return
        }

        UIApplication.shared.isIdleTimerDisabled = true
        do {
            try AudioRoute.activate()
        } catch {
            phase = .blocked("The microphone is in use by something else. Close it, then come back.")
            begun = false
            return
        }

        speaker.onSpeakingChanged = { [weak self] speaking in self?.speakingChanged(speaking) }
        voice.onCommand = { [weak self] command in self?.handle(command) }
        voice.onHeard = { [weak self] words in self?.heard = words }
        voice.onProblem = { [weak self] problem in self?.listeningProblem = problem }

        camera.consumer = tracker
        camera.start(position: cameraPosition) { [weak self] ready in
            guard let self else { return }
            self.cameraGeneration += 1
            var ready = ready
            #if targetEnvironment(simulator)
            // The simulator has no camera. Everything else still runs there.
            ready = true
            #endif
            guard ready else {
                self.phase = .blocked("The camera would not start.")
                self.begun = false
                return
            }
            self.voice.start()
            self.startTicker()
            self.phase = .ready
            self.refreshMicrophone()
            self.speaker.say("Ready. Say start when you want me to record.")
        }
    }

    /// Call when the app comes back to the front.
    func resume() {
        switch phase {
        case .blocked:
            Task { await begin() }
        case .starting:
            break
        default:
            camera.resume()
            voice.restart()
        }
    }

    /// Call when the app leaves the screen. The camera stops there, so a take
    /// in progress is wrapped up.
    func pause() {
        if phase == .recording { stopRecording() }
        speaker.stop()
    }

    // MARK: - Commands

    func handle(_ command: VoiceCommand) {
        switch (command, phase) {
        case (.start, .ready):
            startRecording()
        case (.stop, .recording):
            stopRecording()
        case (.repeatFeedback, .ready):
            speaker.say(feedback.isEmpty ? "Nothing to repeat yet. Say start when you are ready." : feedback)
        default:
            break
        }
    }

    func flipCamera() {
        guard phase == .ready else { return }
        let other: AVCaptureDevice.Position = cameraPosition == .back ? .front : .back
        camera.start(position: other) { [weak self] ready in
            guard let self else { return }
            if ready { self.cameraPosition = other }
            self.cameraGeneration += 1
        }
    }

    func delete(_ take: Take) {
        store.deleteMovie(of: take)
        takes.removeAll { $0.id == take.id }
        store.save(takes)
    }

    // MARK: - Takes

    private func startRecording() {
        let id = UUID()
        let fileName = "\(id.uuidString).mov"
        pendingTake = (id, fileName)
        tracker.collector.begin()
        camera.startRecording(to: store.movieURL(fileName: fileName))
        recordingSince = Date()
        elapsed = 0
        phase = .recording
        speaker.say(seesWholeBody ? "Recording." : "Recording. I can't see your whole body yet.")
    }

    private func stopRecording() {
        guard phase == .recording else { return }
        phase = .analyzing
        let samples = tracker.collector.finish()
        camera.stopRecording { [weak self] url, seconds in
            self?.finishTake(movie: url, seconds: seconds, samples: samples)
        }
    }

    private func finishTake(movie: URL?, seconds: Double, samples: [PoseSample]) {
        let analysis = MotionAnalyzer.analyze(samples)
        let text = FeedbackComposer.spoken(for: analysis)
        let pending = pendingTake
        pendingTake = nil
        recordingSince = nil

        let take = Take(id: pending?.id ?? UUID(), date: Date(),
                        duration: seconds > 0 ? seconds : analysis.duration,
                        fileName: movie == nil ? nil : pending?.fileName,
                        feedback: text, analysis: analysis)
        takes.insert(take, at: 0)
        store.save(takes)

        feedback = text
        phase = .ready
        speaker.say(text)
    }

    // MARK: - Housekeeping

    private func speakingChanged(_ speaking: Bool) {
        unmute?.cancel()
        if speaking {
            voice.setMuted(true)
            return
        }
        // Wait out the last echo before listening again.
        let work = DispatchWorkItem { [weak self] in self?.voice.setMuted(false) }
        unmute = work
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3, execute: work)
    }

    private func startTicker() {
        ticker?.invalidate()
        ticker = Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in
            Task { @MainActor in self?.tick() }
        }
    }

    private func tick() {
        ticks += 1
        // Frames carry the time since the phone started, the same clock as
        // this one. A result older than half a second is stale.
        var pose = tracker.collector.latest
        if let found = pose, CACurrentMediaTime() - found.time > 0.5 { pose = nil }
        livePose = pose
        let whole = pose?.showsWholeBody ?? false
        if whole != seesWholeBody { seesWholeBody = whole }

        if phase == .recording, let since = recordingSince {
            elapsed = Date().timeIntervalSince(since)
            if elapsed >= Self.longestTake { stopRecording() }
        }
        if ticks % 10 == 0 { refreshMicrophone() }
    }

    private func refreshMicrophone() {
        let name = AudioRoute.microphoneName
        if name != microphoneName { microphoneName = name }
        let headset = AudioRoute.usesHeadsetMicrophone
        if headset != usesHeadsetMicrophone { usesHeadsetMicrophone = headset }
    }
}

/// Asks to use speech recognition. Kept outside the class because the answer
/// arrives on a background thread.
private func requestSpeechPermission() async -> Bool {
    await withCheckedContinuation { continuation in
        SFSpeechRecognizer.requestAuthorization { status in
            continuation.resume(returning: status == .authorized)
        }
    }
}
