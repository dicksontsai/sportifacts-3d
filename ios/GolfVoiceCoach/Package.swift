// swift-tools-version:5.9
import PackageDescription

// The app itself is built from GolfVoiceCoach.xcodeproj. This package exists
// so the part of the app that needs no camera or microphone (finding swings,
// reading commands, wording the feedback) can be tested with `swift test`.
let package = Package(
    name: "CoachCore",
    targets: [
        .target(name: "CoachCore", path: "GolfVoiceCoach/Core"),
        .testTarget(name: "CoachCoreTests", dependencies: ["CoachCore"], path: "Tests/CoachCoreTests",
                    resources: [.copy("Fixtures")]),
    ]
)
