import AppKit
import Foundation
import WebKit

// Built into the separate test host only. The signed app never includes this file.
@MainActor
func installChecks(_ host: GameDelegate) {
  Task { @MainActor in
    let web = host.game!
    func meets(_ expression: String) async throws {
      for _ in 0..<160 {
        if let ok = (try? await web.evaluateJavaScript(expression)) as? Bool, ok { return }
        try await Task.sleep(nanoseconds: 125_000_000)
      }
      throw NSError(
        domain: "BeforeDark.Test", code: 1,
        userInfo: [NSLocalizedDescriptionKey: "Screen did not appear: " + expression])
    }
    func press(_ selector: String) async throws {
      try await meets("!!document.querySelector('\(selector)')")
      _ = try await web.evaluateJavaScript("document.querySelector('\(selector)').click()")
    }
    do {
      try await meets("!!document.querySelector('.world[data-ready=true] canvas')")
      try await meets("!!window.webkit.messageHandlers.dusk")
      try await press("[aria-label=游戏设置]")
      try await press(".mode-row button:nth-child(2)")
      try await meets(
        "document.querySelector('.mode-row button:nth-child(2)').getAttribute('aria-pressed')==='true'"
      )
      try await press(".settings-actions .primary")
      try await press(".start")
      try await press(".episodes button:nth-child(3)")
      try await press(".jobs button:nth-child(2)")
      try await meets("document.querySelector('.setup-cta small').textContent.includes('本地推演')")
      try await press(".setup-cta .primary")
      try await meets("document.querySelector('.hudclock').innerText.includes('17:20')")
      try await press(".choice")
      try await meets("!!document.querySelector('.scene .result')")
      try await press(".to-street")
      try await press("[aria-label=街区地图]")
      try await press("button[data-anchor=station]")
      try await meets("document.querySelector('.scene-nav .badge').innerText.includes('加油站')")
      web.reload()
      try await meets("!!document.querySelector('.resume-line')")
      try await press(".start")
      try await meets("!!document.querySelector('.scene .result')")
      print("PASS  WebKit · 3D canvas · offline identity · action · travel · reload")
      exit(0)
    } catch {
      fputs("FAIL \(error.localizedDescription)\n", stderr)
      exit(1)
    }
  }
}
