import AppKit
import UniformTypeIdentifiers
import WebKit

// The gateway's documented loopback client uses the literal magpie placeholder.
// No provider credentials, account files or external web views are needed.
private final class RejectRedirects: NSObject, URLSessionTaskDelegate, @unchecked Sendable {
  func urlSession(
    _ session: URLSession, task: URLSessionTask,
    willPerformHTTPRedirection response: HTTPURLResponse,
    newRequest request: URLRequest, completionHandler: @escaping @Sendable (URLRequest?) -> Void
  ) {
    completionHandler(nil)
  }
}

@MainActor
final class GameDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate,
  WKScriptMessageHandlerWithReply
{
  private(set) var win: NSWindow!
  private(set) var game: WKWebView!
  private var active: Task<Void, Never>?
  private var ticket = UUID()
  private var available = Set<String>()
  private var root: URL!
  private let network: URLSession = {
    let cfg = URLSessionConfiguration.ephemeral
    cfg.urlCache = nil
    cfg.httpCookieStorage = nil
    cfg.urlCredentialStorage = nil
    cfg.connectionProxyDictionary = [:]
    cfg.timeoutIntervalForResource = 45
    return URLSession(configuration: cfg, delegate: RejectRedirects(), delegateQueue: nil)
  }()
  func applicationDidFinishLaunching(_ notification: Notification) {
    let config = WKWebViewConfiguration()
    let controller = WKUserContentController()
    controller.addScriptMessageHandler(self, contentWorld: .page, name: "dusk")
    controller.addScriptMessageHandler(self, contentWorld: .page, name: "archive")
    config.userContentController = controller
    config.preferences.javaScriptCanOpenWindowsAutomatically = false
    config.defaultWebpagePreferences.allowsContentJavaScript = true
    #if ABQ_QA
      config.websiteDataStore = .nonPersistent()
      root = URL(fileURLWithPath: CommandLine.arguments[1]).standardizedFileURL
    #else
      root = Bundle.main.url(forResource: "index", withExtension: "html")!
    #endif
    game = WKWebView(frame: .zero, configuration: config)
    game.navigationDelegate = self
    game.uiDelegate = self
    game.allowsBackForwardNavigationGestures = false
    game.allowsMagnification = false
    game.underPageBackgroundColor = NSColor(calibratedRed: 0.13, green: 0.09, blue: 0.07, alpha: 1)
    let screen = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
    let rect = NSMakeRect(0, 0, min(1500, screen.width * 0.924), min(960, screen.height * 0.89))
    win = NSWindow(
      contentRect: rect, styleMask: [.titled, .resizable, .closable, .miniaturizable],
      backing: .buffered, defer: false)
    win.title = "日落之前"
    win.titlebarAppearsTransparent = true
    win.backgroundColor = game.underPageBackgroundColor
    win.collectionBehavior = [.fullScreenPrimary]
    win.contentView = game
    win.isReleasedWhenClosed = false
    win.minSize = NSSize(width: 400, height: 560)
    #if ABQ_QA
      win.setContentSize(NSMakeSize(1440, 900))
      win.setFrameOrigin(NSPoint(x: -18000, y: -10000))
      win.alphaValue = 0.0
      win.ignoresMouseEvents = true
      win.orderBack(nil)
      installChecks(self)
    #else
      makeMenu()
      win.center()
      win.setFrameAutosaveName("BeforeDark.Main")
      win.makeKeyAndOrderFront(nil)
      NSApp.activate(ignoringOtherApps: true)
    #endif
    win.makeFirstResponder(game)
    game.loadFileURL(root, allowingReadAccessTo: root)
  }
  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
  func applicationWillTerminate(_ notification: Notification) {
    active?.cancel()
    network.invalidateAndCancel()
  }
  func makeMenu() {
    let bar = NSMenu()
    func add(_ title: String, _ items: [(String, String, String)]) {
      let parent = NSMenuItem()
      bar.addItem(parent)
      let menu = NSMenu(title: title)
      parent.submenu = menu
      for (label, action, key) in items {
        if label.isEmpty {
          menu.addItem(.separator())
          continue
        }
        let item = menu.addItem(
          withTitle: label, action: NSSelectorFromString(action), keyEquivalent: key)
        if key == "f" { item.keyEquivalentModifierMask = [.command, .control] }
        if action == "notices" { item.target = self }
      }
    }
    add(
      "日落之前",
      [
        ("关于日落之前", "orderFrontStandardAboutPanel:", ""), ("第三方许可", "notices", ""), ("", "", ""),
        ("隐藏日落之前", "hide:", "h"), ("退出日落之前", "terminate:", "q"),
      ])
    add(
      "编辑",
      [
        ("撤销", "undo:", "z"), ("重做", "redo:", "Z"), ("", "", ""), ("剪切", "cut:", "x"),
        ("拷贝", "copy:", "c"),
        ("粘贴", "paste:", "v"), ("全选", "selectAll:", "a"),
      ])
    add(
      "窗口",
      [
        ("最小化", "performMiniaturize:", "m"), ("进入全屏", "toggleFullScreen:", "f"),
        ("关闭", "performClose:", "w"),
      ])
    NSApp.mainMenu = bar
  }
  @objc func notices() {
    guard let url = Bundle.main.url(forResource: "Notices", withExtension: "txt") else { return }
    NSWorkspace.shared.open(url)
  }
  func webView(
    _ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
    decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void
  ) {
    decisionHandler(
      navigationAction.request.url?.standardizedFileURL == root?.standardizedFileURL
        && navigationAction.targetFrame?.isMainFrame == true ? .allow : .cancel)
  }
  func webView(
    _ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
    initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor ([URL]?) -> Void
  ) {
    guard frame.isMainFrame else {
      completionHandler(nil)
      return
    }
    let open = NSOpenPanel()
    open.allowedContentTypes = [.json]
    open.allowsMultipleSelection = false
    open.canChooseDirectories = false
    open.beginSheetModal(for: win) { answer in completionHandler(answer == .OK ? open.urls : nil) }
  }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
    active?.cancel()
    webView.loadFileURL(root, allowingReadAccessTo: root)
  }
  private func explain(_ status: Int) -> String {
    switch status {
    case 429: return "这个模型暂时太忙，或套餐次数已用完。请换一个模型。"
    case 401, 403: return "本机喜鹊未授权此连接。"
    case 404: return "模型已不可用，请在设置中刷新列表。"
    default: return "喜鹊暂时无法作答（\(status)）。"
    }
  }
  private func fetch(_ route: String, body: [String: Any]? = nil) async throws -> (
    [String: Any], HTTPURLResponse
  ) {
    var request = URLRequest(url: URL(string: "http://127.0.0.1:3425/v1/" + route)!)
    request.cachePolicy = .reloadIgnoringLocalCacheData
    request.timeoutInterval = body == nil ? 5 : 43
    request.setValue("Bearer magpie", forHTTPHeaderField: "Authorization")
    if let body = body {
      request.httpMethod = "POST"
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
      request.httpBody = try JSONSerialization.data(withJSONObject: body)
    }
    let (data, reply) = try await network.data(for: request)
    guard let response = reply as? HTTPURLResponse else { throw URLError(.badServerResponse) }
    if response.statusCode != 200 { return ([:], response) }
    guard data.count < 2_000_000,
      let json = try JSONSerialization.jsonObject(with: data) as? [String: Any]
    else { throw URLError(.cannotDecodeContentData) }
    return (json, response)
  }
  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage,
    replyHandler: @escaping @MainActor (Any?, String?) -> Void
  ) {
    guard message.frameInfo.isMainFrame, message.webView === game,
      game.url?.standardizedFileURL == root?.standardizedFileURL
    else {
      replyHandler(nil, "仅限本地游戏。")
      return
    }
    if message.name == "archive", let data = (message.body as? String)?.data(using: .utf8),
      data.count < 5_000_000
    {
      let panel = NSSavePanel()
      panel.nameFieldStringValue = "ABQ-日落之前.json"
      panel.allowedContentTypes = [.json]
      panel.beginSheetModal(for: win) { result in
        if result == .OK, let url = panel.url {
          do {
            try data.write(to: url, options: .atomic)
            replyHandler(["saved": true], nil)
          } catch {
            NSAlert(error: error).runModal()
            replyHandler(["saved": false], nil)
          }
        } else {
          replyHandler(["saved": false], nil)
        }
      }
      return
    }
    guard message.name == "dusk", let msg = message.body as? [String: Any],
      let action = msg["action"] as? String
    else {
      replyHandler(nil, "请求无效")
      return
    }
    if action == "cancel" {
      ticket = UUID()
      active?.cancel()
      active = nil
      replyHandler(["ok": true], nil)
      return
    }
    if action == "models" {
      Task { @MainActor in
        do {
          let (data, response) = try await fetch("models")
          guard let entries = data["data"] as? [[String: Any]] else {
            replyHandler(["error": explain(response.statusCode)], nil)
            return
          }
          let models: [[String: String]] = entries.compactMap { x in
            guard let id = x["id"] as? String, id.contains("/") else { return nil }
            let label =
              x["display_name"] as? String ?? x["magpie_label"] as? String
              ?? String(id.split(separator: "/").last ?? "")
            return ["id": id, "label": label]
          }
          available = Set(models.compactMap { $0["id"] })
          replyHandler(["models": models], nil)
        } catch { replyHandler(["error": "喜鹊未连接，请启动本机网关。"], nil) }
      }
      return
    }
    guard action == "direct", let model = msg["model"] as? String, available.contains(model),
      let messages = msg["messages"] as? [[String: String]], messages.count == 2,
      messages[0]["role"] == "system", messages[1]["role"] == "user",
      let system = messages[0]["content"], system.hasPrefix("你是中文互动犯罪剧《日落之前》"),
      system.utf8.count < 8500,
      let user = messages[1]["content"], user.utf8.count < 22500
    else {
      replyHandler(["error": "场景或模型已更改，请刷新喜鹊列表。"], nil)
      return
    }
    if active != nil {
      replyHandler(["error": "上一段剧情还未完成。"], nil)
      return
    }
    let id = UUID()
    ticket = id
    active = Task { @MainActor in
      defer { if ticket == id { active = nil } }
      do {
        var payload: [String: Any] = [
          "model": model,
          "messages": [["role": "system", "content": system], ["role": "user", "content": user]],
          "stream": false, "reasoning_effort": "low", "max_tokens": model.hasPrefix("opendesign/deepseek-") ? 4608 : 3072,
        ]
        if model.hasPrefix("kimi/") || model.hasPrefix("opendesign/deepseek-")
          || model.hasPrefix("opendesign/kimi-")
        {
          payload["response_format"] = ["type": "json_object"]
        }
        let (data, http) = try await fetch("chat/completions", body: payload)
        if Task.isCancelled {
          replyHandler(["error": "已取消"], nil)
          return
        }
        guard http.statusCode == 200 else {
          replyHandler(["error": explain(http.statusCode)], nil)
          return
        }
        let via =
          http.value(forHTTPHeaderField: "X-Magpie-Model") ?? data["model"] as? String ?? model
        let first = (data["choices"] as? [[String: Any]])?.first
        if first?["finish_reason"] as? String == "length" {
          replyHandler(["error": "模型没能写完这段故事，请换一个模型。"], nil)
          return
        }
        let response = (first?["message"] as? [String: Any])?["content"] as? String ?? ""
        replyHandler(["text": response, "model": via], nil)
      } catch { replyHandler(["error": "没能接到喜鹊的回信。输入已保留，可以重试或换模型。"], nil) }
    }
  }
}

@main
struct Launch {
  @MainActor static func main() {
    let app = NSApplication.shared
    #if ABQ_QA
      app.setActivationPolicy(.prohibited)
    #else
      app.setActivationPolicy(.regular)
    #endif
    let host = GameDelegate()
    app.delegate = host
    withExtendedLifetime(host) { app.run() }
  }
}
