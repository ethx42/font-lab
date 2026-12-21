// macOS Vision neural text recognizer over a list of PNGs (one path per line on stdin).
// swift scripts/recognizer/recognize.swift [langs, default es-ES,en-US] [accurate|fast] < list.txt  →  one JSON line per image on stdout
import Foundation
import Vision

let args = CommandLine.arguments
let langs = args.count > 1 ? args[1].split(separator: ",").map(String.init) : ["es-ES", "en-US"]
let level: VNRequestTextRecognitionLevel = args.count > 2 && args[2] == "fast" ? .fast : .accurate

// one request for the whole run (the driver batches and retries: long runs hit transient Neural Engine errors, e5rtError 13)
let req = VNRecognizeTextRequest()
req.recognitionLevel = level
req.usesLanguageCorrection = false
req.recognitionLanguages = langs

func recognize(_ path: String) -> [String: Any] {
  guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil),
        let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { return ["file": path, "error": "unreadable"] }
  do { try VNImageRequestHandler(cgImage: img, options: [:]).perform([req]) } catch { return ["file": path, "error": "\(error)"] }
  let obs = (req.results ?? []).map { o -> [String: Any] in
    let b = o.boundingBox
    return [
      "box": [b.minX, b.minY, b.width, b.height].map { Double($0) },
      "cands": o.topCandidates(5).map { ["s": $0.string, "c": Double($0.confidence)] },
    ]
  }
  return ["file": path, "obs": obs]
}

while let line = readLine() {
  let path = line.trimmingCharacters(in: .whitespaces)
  if path.isEmpty { continue }
  autoreleasepool {
    let data = try! JSONSerialization.data(withJSONObject: recognize(path))
    print(String(data: data, encoding: .utf8)!)
    fflush(stdout)
  }
}
