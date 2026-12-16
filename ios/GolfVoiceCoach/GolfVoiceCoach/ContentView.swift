import SwiftUI
import UIKit

/// The one screen you see from the tripod: the camera, what the coach heard,
/// what it said, and buttons that do the same as the voice commands.
struct ContentView: View {
    @EnvironmentObject private var coach: CoachSession
    @Environment(\.scenePhase) private var scenePhase
    @State private var showingTakes = false

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            CameraPreview(session: coach.camera.session, generation: coach.cameraGeneration)
                .ignoresSafeArea()
            SkeletonOverlay(sample: coach.livePose, mirrored: coach.cameraPosition == .front)
                .ignoresSafeArea()

            if case .blocked(let reason) = coach.phase {
                blockedCard(reason)
            } else {
                VStack(spacing: 12) {
                    statusCard
                    Spacer()
                    if !coach.feedback.isEmpty { feedbackCard }
                    controls
                }
                .padding()
            }
        }
        .task { await coach.begin() }
        .onChange(of: scenePhase) { _, newPhase in
            if newPhase == .active {
                coach.resume()
            } else if newPhase == .background {
                coach.pause()
            }
        }
        .sheet(isPresented: $showingTakes) {
            TakesView()
                .environmentObject(coach)
        }
    }

    // MARK: - Pieces

    private var statusCard: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 8) {
                Circle()
                    .fill(statusColor)
                    .frame(width: 12, height: 12)
                Text(statusText)
                    .font(.headline)
                    .monospacedDigit()
            }
            if coach.phase != .starting {
                Label(coach.seesWholeBody ? "Whole body in view" : "Step back until your whole body is in view",
                      systemImage: coach.seesWholeBody ? "figure.stand" : "exclamationmark.triangle")
                    .font(.subheadline)
                    .foregroundStyle(coach.seesWholeBody ? Color.green : Color.orange)
                Label(microphoneText, systemImage: coach.usesHeadsetMicrophone ? "headphones" : "iphone")
                    .font(.subheadline)
            }
            if let problem = coach.listeningProblem {
                Label(problem, systemImage: "mic.slash")
                    .font(.subheadline)
                    .foregroundStyle(Color.orange)
            } else if !coach.heard.isEmpty {
                Text("Heard: \(coach.heard)")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 14))
        .environment(\.colorScheme, .dark)
    }

    private var feedbackCard: some View {
        Text(coach.feedback)
            .font(.body)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(12)
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 14))
            .environment(\.colorScheme, .dark)
    }

    private var controls: some View {
        HStack {
            Button {
                showingTakes = true
            } label: {
                Label("Takes", systemImage: "film.stack")
            }
            .buttonStyle(.bordered)
            .frame(maxWidth: .infinity, alignment: .leading)

            Button {
                coach.handle(coach.phase == .recording ? .stop : .start)
            } label: {
                ZStack {
                    Circle()
                        .stroke(Color.white, lineWidth: 4)
                        .frame(width: 76, height: 76)
                    RoundedRectangle(cornerRadius: coach.phase == .recording ? 6 : 31)
                        .fill(Color.red)
                        .frame(width: coach.phase == .recording ? 32 : 62,
                               height: coach.phase == .recording ? 32 : 62)
                }
            }
            .disabled(coach.phase != .ready && coach.phase != .recording)
            .accessibilityLabel(coach.phase == .recording ? "Stop recording" : "Start recording")

            HStack(spacing: 8) {
                Button {
                    coach.handle(.repeatFeedback)
                } label: {
                    Image(systemName: "arrow.counterclockwise")
                }
                .accessibilityLabel("Repeat the feedback")
                Button {
                    coach.flipCamera()
                } label: {
                    Image(systemName: "arrow.triangle.2.circlepath.camera")
                }
                .accessibilityLabel("Switch camera")
            }
            .buttonStyle(.bordered)
            .disabled(coach.phase != .ready)
            .frame(maxWidth: .infinity, alignment: .trailing)
        }
        .tint(.white)
    }

    private func blockedCard(_ reason: String) -> some View {
        VStack(spacing: 16) {
            Text(reason)
                .multilineTextAlignment(.center)
            Button("Open Settings") {
                if let url = URL(string: UIApplication.openSettingsURLString) {
                    UIApplication.shared.open(url)
                }
            }
            .buttonStyle(.borderedProminent)
        }
        .padding(24)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 14))
        .environment(\.colorScheme, .dark)
        .padding()
    }

    // MARK: - Words

    private var statusText: String {
        switch coach.phase {
        case .starting: return "Starting up"
        case .blocked: return "Needs your attention"
        case .ready: return "Say \u{201C}start\u{201D}"
        case .recording: return "Recording \(clock(coach.elapsed)). Say \u{201C}stop\u{201D}"
        case .analyzing: return "Working it out"
        }
    }

    private var statusColor: Color {
        switch coach.phase {
        case .recording: return .red
        case .ready: return .green
        default: return .yellow
        }
    }

    private var microphoneText: String {
        if coach.usesHeadsetMicrophone { return "Listening through \(coach.microphoneName)" }
        return "Listening through the phone. Connect your earbuds to be heard from the tee."
    }

    private func clock(_ seconds: Double) -> String {
        let whole = Int(seconds)
        return String(format: "%d:%02d", whole / 60, whole % 60)
    }
}
