import AVKit
import SwiftUI

/// Every take so far, newest first. Opens from the main screen and closes
/// back to it; a take opens from this list and goes back to it.
struct TakesView: View {
    @EnvironmentObject private var coach: CoachSession
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Group {
                if coach.takes.isEmpty {
                    ContentUnavailableView("No takes yet", systemImage: "film.stack",
                                           description: Text("Say \u{201C}start\u{201D}, swing, then say \u{201C}stop\u{201D}."))
                } else {
                    List {
                        ForEach(coach.takes) { take in
                            NavigationLink(value: take.id) {
                                TakeRow(take: take)
                            }
                        }
                        .onDelete { offsets in
                            let chosen = offsets.map { coach.takes[$0] }
                            chosen.forEach { coach.delete($0) }
                        }
                    }
                }
            }
            .navigationTitle("Takes")
            .navigationBarTitleDisplayMode(.inline)
            .navigationDestination(for: UUID.self) { id in
                if let take = coach.takes.first(where: { $0.id == id }) {
                    TakeDetailView(take: take)
                } else {
                    Text("This take was deleted.")
                }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }
}

private struct TakeRow: View {
    let take: Take

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(take.date.formatted(date: .abbreviated, time: .shortened))
                .font(.headline)
            Text(summary)
                .font(.subheadline)
                .foregroundStyle(.secondary)
        }
    }

    private var summary: String {
        let length = "\(Int(take.duration.rounded())) s"
        guard let last = take.analysis.swings.last else { return "\(length), no swing found" }
        let tempo = FeedbackComposer.number(last.ratio, decimals: 1)
        let count = take.analysis.swings.count
        return "\(length), \(count) \(count == 1 ? "swing" : "swings"), tempo \(tempo) to 1"
    }
}

/// One take: its movie, what the coach said, and the numbers behind it.
struct TakeDetailView: View {
    @EnvironmentObject private var coach: CoachSession
    @Environment(\.dismiss) private var dismiss
    let take: Take
    @State private var player: AVPlayer?

    var body: some View {
        List {
            if let url = coach.store.movieURL(for: take) {
                Section {
                    VideoPlayer(player: player)
                        .aspectRatio(9.0 / 16.0, contentMode: .fit)
                        .frame(maxHeight: 420)
                        .frame(maxWidth: .infinity)
                        .listRowInsets(EdgeInsets())
                        .onAppear {
                            if player == nil { player = AVPlayer(url: url) }
                        }
                        .onDisappear { player?.pause() }
                    HStack {
                        Text("Speed")
                        Spacer()
                        ForEach([1.0, 0.5, 0.25], id: \.self) { rate in
                            Button(rate == 1 ? "1x" : (rate == 0.5 ? "1/2" : "1/4")) {
                                player?.playImmediately(atRate: Float(rate))
                            }
                            .buttonStyle(.bordered)
                        }
                    }
                    ShareLink("Share or save the video", item: url)
                }
            }
            Section("What the coach said") {
                Text(take.feedback)
            }
            if !take.analysis.swings.isEmpty {
                Section("Swings") {
                    ForEach(Array(take.analysis.swings.enumerated()), id: \.offset) { index, swing in
                        VStack(alignment: .leading, spacing: 4) {
                            Text("Swing \(index + 1), starting at \(FeedbackComposer.number(swing.start, decimals: 1)) s")
                                .font(.headline)
                            Text("Backswing \(FeedbackComposer.number(swing.backswing, decimals: 2)) s, "
                                + "downswing \(FeedbackComposer.number(swing.downswing, decimals: 2)) s, "
                                + "tempo \(FeedbackComposer.number(swing.ratio, decimals: 1)) to 1")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
            }
            Section("Tracking") {
                LabeledContent("Frames followed each second", value: "\(Int(take.analysis.poseRate.rounded()))")
                LabeledContent("Whole body in view",
                               value: "\(Int((take.analysis.wholeBodyFraction * 100).rounded()))%")
            }
            Section {
                Button("Delete this take", role: .destructive) {
                    coach.delete(take)
                    dismiss()
                }
            }
        }
        .navigationTitle(take.date.formatted(date: .abbreviated, time: .shortened))
        .navigationBarTitleDisplayMode(.inline)
    }
}
