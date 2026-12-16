import AVFoundation
import Speech

/// Listens for spoken commands the whole time the app is open.
///
/// Speech is turned into text on the phone, and each new piece of text is
/// checked for a command word. Use from the main thread; callbacks arrive on
/// the main thread.
final class VoiceListener {
    var onCommand: ((VoiceCommand) -> Void)?
    /// The last few words heard, for showing on screen.
    var onHeard: ((String) -> Void)?
    /// A short description when listening cannot work, or nil when it can.
    var onProblem: ((String?) -> Void)?

    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))
    private var engine = AVAudioEngine()
    private var task: SFSpeechRecognitionTask?
    private var generation = 0
    private var running = false
    private var lastCommand = Date.distantPast
    private var pendingRestart: DispatchWorkItem?
    private var pendingNeedsAudio = false
    private var lastAudioRestart = Date.distantPast
    private var observers: [NSObjectProtocol] = []

    // Shared with the audio thread.
    private let lock = NSLock()
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var muted = false

    // MARK: - Control

    func start() {
        guard !running else { return }
        running = true
        let center = NotificationCenter.default
        observers.append(center.addObserver(forName: AVAudioSession.routeChangeNotification, object: nil,
                                            queue: .main) { [weak self] note in
            let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt ?? 0
            let reason = AVAudioSession.RouteChangeReason(rawValue: raw)
            if reason == .newDeviceAvailable || reason == .oldDeviceUnavailable {
                self?.scheduleRestart(after: 0.5, audio: true)
            }
        })
        observers.append(center.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil,
                                            queue: .main) { [weak self] _ in
            // Starting the microphone can announce a change of its own.
            guard let self, Date().timeIntervalSince(self.lastAudioRestart) > 1 else { return }
            self.scheduleRestart(after: 0.5, audio: true)
        })
        observers.append(center.addObserver(forName: AVAudioSession.interruptionNotification, object: nil,
                                            queue: .main) { [weak self] note in
            let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt ?? 0
            if AVAudioSession.InterruptionType(rawValue: raw) == .ended {
                self?.scheduleRestart(after: 0.5, audio: true)
            }
        })
        restartAudio()
    }

    func stop() {
        running = false
        pendingRestart?.cancel()
        pendingNeedsAudio = false
        observers.forEach { NotificationCenter.default.removeObserver($0) }
        observers = []
        endTask()
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
    }

    /// Starts listening afresh, for example when the app comes back to the
    /// front or the earbuds connect.
    func restart() {
        guard running else { return }
        scheduleRestart(after: 0.1, audio: true)
    }

    /// While muted, nothing the microphone picks up is used. The coach mutes
    /// itself while it talks, so it never hears its own voice as a command.
    func setMuted(_ value: Bool) {
        lock.lock()
        let changed = muted != value
        muted = value
        lock.unlock()
        guard changed, running else { return }
        if value {
            endTask()
        } else {
            beginTask()
        }
    }

    private var isMuted: Bool {
        lock.lock()
        defer { lock.unlock() }
        return muted
    }

    // MARK: - Microphone

    private func restartAudio() {
        guard running else { return }
        lastAudioRestart = Date()
        endTask()
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
        do {
            try AudioRoute.activate()
        } catch {
            onProblem?("The microphone is busy.")
            scheduleRestart(after: 2, audio: true)
            return
        }

        // A fresh engine picks up the microphone's current format, which
        // changes when earbuds connect or disconnect.
        engine = AVAudioEngine()
        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else {
            onProblem?("No microphone found.")
            scheduleRestart(after: 2, audio: true)
            return
        }
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, _ in
            guard let self else { return }
            self.lock.lock()
            let request = self.muted ? nil : self.request
            self.lock.unlock()
            request?.append(buffer)
        }
        engine.prepare()
        do {
            try engine.start()
        } catch {
            onProblem?("The microphone would not start.")
            scheduleRestart(after: 2, audio: true)
            return
        }
        if !isMuted { beginTask() }
    }

    // MARK: - Speech to text

    private func beginTask() {
        guard running else { return }
        endTask()
        guard let recognizer, recognizer.isAvailable else {
            onProblem?("Speech recognition is not available right now.")
            scheduleRestart(after: 3, audio: false)
            return
        }
        guard engine.isRunning else {
            scheduleRestart(after: 0.5, audio: true)
            return
        }
        onProblem?(nil)

        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        if recognizer.supportsOnDeviceRecognition { request.requiresOnDeviceRecognition = true }
        request.contextualStrings = Array(VoiceCommandParser.words.keys)
        lock.lock()
        self.request = request
        lock.unlock()

        generation += 1
        let current = generation
        task = recognizer.recognitionTask(with: request) { [weak self] result, error in
            let text = result?.bestTranscription.formattedString
            let finished = result?.isFinal ?? false
            let failed = error != nil
            DispatchQueue.main.async {
                guard let self, self.generation == current else { return }
                var heardCommand = false
                if let text { heardCommand = self.handle(text) }
                if heardCommand || finished || failed {
                    // A new task starts with an empty transcript, so a
                    // command is never acted on twice.
                    self.scheduleRestart(after: failed ? 0.5 : 0.05, audio: false)
                }
            }
        }
    }

    private func endTask() {
        generation += 1
        task?.cancel()
        task = nil
        lock.lock()
        let old = request
        request = nil
        lock.unlock()
        old?.endAudio()
    }

    private func handle(_ transcript: String) -> Bool {
        let words = transcript.split(separator: " ").suffix(6).joined(separator: " ")
        onHeard?(words)
        guard let command = VoiceCommandParser.command(in: transcript) else { return false }
        if Date().timeIntervalSince(lastCommand) > 1 {
            lastCommand = Date()
            onCommand?(command)
        }
        return true
    }

    private func scheduleRestart(after delay: TimeInterval, audio: Bool) {
        // A waiting microphone restart is never downgraded to a lighter one.
        pendingRestart?.cancel()
        let audio = audio || pendingNeedsAudio
        pendingNeedsAudio = audio
        let work = DispatchWorkItem { [weak self] in
            guard let self, self.running else { return }
            self.pendingNeedsAudio = false
            if audio {
                self.restartAudio()
            } else if !self.isMuted {
                self.beginTask()
            }
        }
        pendingRestart = work
        DispatchQueue.main.asyncAfter(deadline: .now() + delay, execute: work)
    }
}
