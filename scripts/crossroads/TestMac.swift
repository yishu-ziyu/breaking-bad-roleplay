import AppKit
import Foundation
import WebKit

// This is a separate, invisible WebKit test host with an ephemeral store.
// Packaging must work even if the machine has no model connection. This
// check never starts a story or consumes a generation.
@MainActor
func installChecks(_ host: GameDelegate) {
  Task { @MainActor in
    let web = host.game!
    func meets(_ expression: String) async throws {
      for _ in 0..<240 {
        if let ok = (try? await web.evaluateJavaScript(expression)) as? Bool, ok { return }
        try await Task.sleep(nanoseconds: 125_000_000)
      }
      throw NSError(
        domain: "BeforeDark.Test", code: 1,
        userInfo: [NSLocalizedDescriptionKey: "Expected: " + expression])
    }
    func press(_ selector: String) async throws {
      try await meets("!!document.querySelector('\(selector):not(:disabled)')")
      _ = try await web.evaluateJavaScript("document.querySelector('\(selector)').click()")
    }
    do {
      try await meets("!!window.webkit.messageHandlers.dusk && !!window.webkit.messageHandlers.archive")
      try await meets("!!document.querySelector('.film.title .screen canvas')")
      try await meets("document.querySelector('h1')?.textContent==='日落之前'")
      try await press("button[aria-label=挑选形象]")
      try await meets("document.querySelectorAll('.cast-panel .film-photo img').length===12")
      try await meets("Array.from(document.querySelectorAll('.cast-panel img')).every(i=>i.naturalWidth>80)")
      try await press(".portrait-grid button:nth-child(2)")
      try await meets("document.querySelector('.face-button').textContent.includes('02')")
      try await press("button[aria-label=逛逛街区]")
      try await meets("document.querySelectorAll('.bd-city-pin').length===11")
      try await press(".bd-city-pin[data-site=school]")
      try await meets("document.querySelector('.bd-city-foot')?.innerText.includes('公立高中')")
      try await press(".bd-city-back")
      try await press("button[aria-label=游戏设置]")
      try await press(".option-row[role=switch]:nth-child(2)")
      try await meets("!document.querySelector('.render-fix')")
      try await press("dialog button[aria-label=关闭]")
      try await press("button[aria-label=本机存档]")
      try await meets("!!document.querySelector('.bd-time[open] input[type=file]')")
      try await press(".bd-time-close")
      try await meets("!!document.querySelector('textarea[name=own-life]')")
      print("PASS  WebKit · local bundle · 12 portraits · 11 lots · settings · library")
      exit(0)
    } catch {
      fputs("FAIL \(error.localizedDescription)\n", stderr)
      exit(1)
    }
  }
}
