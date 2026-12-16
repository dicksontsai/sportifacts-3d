import Foundation

/// One recording and what the coach said about it.
struct Take: Identifiable, Codable, Equatable {
    var id: UUID
    var date: Date
    /// Length in seconds.
    var duration: Double
    /// The movie's file name in the takes folder, if a movie was saved.
    var fileName: String?
    var feedback: String
    var analysis: TakeAnalysis
}

/// Keeps takes in the app's Documents folder, which also shows up in the
/// Files app.
struct TakeStore {
    private let folder: URL
    private var listURL: URL { folder.appendingPathComponent("takes.json") }

    init() {
        let documents = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        folder = documents.appendingPathComponent("Takes", isDirectory: true)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    }

    func movieURL(fileName: String) -> URL {
        folder.appendingPathComponent(fileName)
    }

    /// The take's movie, if it is still on the phone.
    func movieURL(for take: Take) -> URL? {
        guard let fileName = take.fileName else { return nil }
        let url = movieURL(fileName: fileName)
        return FileManager.default.fileExists(atPath: url.path) ? url : nil
    }

    func load() -> [Take] {
        guard let data = try? Data(contentsOf: listURL),
              let takes = try? JSONDecoder().decode([Take].self, from: data) else { return [] }
        return takes
    }

    func save(_ takes: [Take]) {
        guard let data = try? JSONEncoder().encode(takes) else { return }
        try? data.write(to: listURL, options: .atomic)
    }

    func deleteMovie(of take: Take) {
        guard let fileName = take.fileName else { return }
        try? FileManager.default.removeItem(at: movieURL(fileName: fileName))
    }
}
