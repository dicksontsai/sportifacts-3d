import SwiftUI

@main
struct GolfVoiceCoachApp: App {
    @StateObject private var coach = CoachSession()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(coach)
        }
    }
}
