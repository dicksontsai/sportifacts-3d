import AVFoundation

/// Sets the phone up to listen and talk at the same time, through wireless
/// earbuds when they are connected and through the phone itself otherwise.
enum AudioRoute {
    static func activate() throws {
        let session = AVAudioSession.sharedInstance()
        var options: AVAudioSession.CategoryOptions = [.defaultToSpeaker]
        // The hands-free option is what lets the earbuds' microphone be used.
        // It was renamed in the 2025 SDK.
        #if compiler(>=6.2)
        options.insert(.allowBluetoothHFP)
        #else
        options.insert(.allowBluetooth)
        #endif
        try session.setCategory(.playAndRecord, mode: .default, options: options)
        try session.setActive(true)
    }

    /// The name of the microphone in use, as the phone reports it.
    static var microphoneName: String {
        AVAudioSession.sharedInstance().currentRoute.inputs.first?.portName ?? "No microphone"
    }

    /// True when the microphone is on a headset rather than on the phone.
    static var usesHeadsetMicrophone: Bool {
        AVAudioSession.sharedInstance().currentRoute.inputs.contains {
            $0.portType == .bluetoothHFP || $0.portType == .headsetMic || $0.portType == .bluetoothLE
        }
    }
}
