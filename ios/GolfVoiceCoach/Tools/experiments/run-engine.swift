// Experiment: loads the bundled golf model into the script engine that ships with every phone and asks it for
// swings, timing each call. Run on a Mac: swift Tools/experiments/run-engine.swift golf-engine.js
import Foundation
import JavaScriptCore

let path = CommandLine.arguments[1]
let source = try String(contentsOfFile: path, encoding: .utf8)
let context = JSContext()!
var failure: String?
context.exceptionHandler = { _, error in failure = error?.toString() }

var clock = Date()
context.evaluateScript(source)
if let failure { print("LOAD FAILED: \(failure)"); exit(1) }
print(String(format: "loaded %d KB in %.0f ms", source.utf8.count / 1024, Date().timeIntervalSince(clock) * 1000))

let setups = [
    #"{"club":"7i","terrain":"fairway"}"#,
    #"{"club":"D","terrain":"tee"}"#,
    #"{"club":"SW","terrain":"gsbunker"}"#,
    #"{"club":"7i","terrain":"rough","slope":"up","sev":2}"#,
    #"{"club":"7i","terrain":"fairway"}"#,
]
for setup in setups {
    clock = Date()
    let result = context.objectForKeyedSubscript("modelSwing").call(withArguments: [setup, 60])
    if let failure { print("\(setup) FAILED: \(failure)"); exit(1) }
    guard let text = result?.toString(), let data = text.data(using: .utf8),
          let object = try JSONSerialization.jsonObject(with: data) as? [String: Any],
          let frames = object["frames"] as? [[[Double]]] else { print("\(setup) gave no swing"); exit(1) }
    print(String(format: "%@ -> %d frames, backswing %.2f s, in %.0f ms", setup, frames.count,
                 object["backswing"] as? Double ?? 0, Date().timeIntervalSince(clock) * 1000))
}
