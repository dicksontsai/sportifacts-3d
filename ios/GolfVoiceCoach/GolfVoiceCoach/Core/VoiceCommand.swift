import Foundation

/// What the golfer can ask for by voice.
enum VoiceCommand: String, Equatable {
    case start
    case stop
    case repeatFeedback
}

enum VoiceCommandParser {
    /// Single words only. A word is matched whole, so "recording" in
    /// "stop recording" is not mistaken for a new command.
    static let words: [String: VoiceCommand] = [
        "start": .start,
        "begin": .start,
        "stop": .stop,
        "done": .stop,
        "finished": .stop,
        "repeat": .repeatFeedback,
        "again": .repeatFeedback,
    ]

    /// The most recent command word in a transcript, if there is one.
    static func command(in transcript: String) -> VoiceCommand? {
        let tokens = transcript.lowercased().split(whereSeparator: { !$0.isLetter })
        for token in tokens.reversed() {
            if let command = words[String(token)] { return command }
        }
        return nil
    }
}
