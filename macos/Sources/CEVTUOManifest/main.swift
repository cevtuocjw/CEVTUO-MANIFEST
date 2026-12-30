// CEVTUO MANIFEST — macOS 壳（SwiftUI/AppKit + WKWebView + 原生桥）
// 单文件实现：自定义 cevtuo:// scheme 提供打包的 web/ 与 core/；原生桥（导出 .manifest / 打开 / 打印 / Keychain）；
// 拖放 .manifest（单文件加载 / 双文件对比提示）；菜单栏导航；UTI com.cevtuo.manifest.case 声明在 Info.plist。
import AppKit
import WebKit
import Security
import UniformTypeIdentifiers

final class SchemeHandler: NSObject, WKURLSchemeHandler {
    let root: URL
    init(root: URL) { self.root = root }

    private func mimeType(for ext: String) -> String {
        switch ext.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "json", "webmanifest", "manifest": return "application/json; charset=utf-8"
        case "png": return "image/png"
        case "svg": return "image/svg+xml"
        default: return "application/octet-stream"
        }
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(NSError(domain: "com.cevtuo.manifest", code: 400))
            return
        }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let candidate = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        let rootPath = root.standardizedFileURL.path
        guard candidate.path.hasPrefix(rootPath) else {
            let resp = HTTPURLResponse(url: url, statusCode: 403, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain"])!
            urlSchemeTask.didReceive(resp)
            urlSchemeTask.didReceive(Data("Forbidden".utf8))
            urlSchemeTask.didFinish()
            return
        }
        guard let data = try? Data(contentsOf: candidate) else {
            let resp = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain"])!
            urlSchemeTask.didReceive(resp)
            urlSchemeTask.didReceive(Data("Not found".utf8))
            urlSchemeTask.didFinish()
            return
        }
        let resp = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": mimeType(for: candidate.pathExtension),
            "Cache-Control": "no-cache",
        ])!
        urlSchemeTask.didReceive(resp)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}
}

final class DroppingWebView: WKWebView {
    var onFiles: (([URL]) -> Void)?

    override init(frame: CGRect, configuration: WKWebViewConfiguration) {
        super.init(frame: frame, configuration: configuration)
        registerForDraggedTypes([.fileURL])
    }
    required init?(coder: NSCoder) { fatalError("init(coder:) unavailable") }

    private func manifestURLs(from sender: NSDraggingInfo) -> [URL] {
        let items = sender.draggingPasteboard.readObjects(forClasses: [NSURL.self], options: [.urlReadingFileURLsOnly: true]) as? [URL] ?? []
        return items.filter { $0.pathExtension.lowercased() == "manifest" }
    }
    override func draggingEntered(_ sender: NSDraggingInfo) -> NSDragOperation {
        manifestURLs(from: sender).isEmpty ? [] : .copy
    }
    override func performDragOperation(_ sender: NSDraggingInfo) -> Bool {
        let urls = manifestURLs(from: sender)
        guard !urls.isEmpty else { return false }
        onFiles?(urls)
        return true
    }
}

enum Keychain {
    static let service = "com.cevtuo.manifest"
    static func set(_ account: String, _ value: String) -> Bool {
        let base: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
        SecItemDelete(base as CFDictionary)
        var query = base
        query[kSecValueData as String] = Data(value.utf8)
        return SecItemAdd(query as CFDictionary, nil) == errSecSuccess
    }
    static func get(_ account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var out: AnyObject?
        guard SecItemCopyMatching(query as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler {
    var window: NSWindow!
    var webView: DroppingWebView!
    let manifestUTI = "com.cevtuo.manifest.case"

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        let resourceWeb = Bundle.main.resourceURL?.appendingPathComponent("web")
        var isDir: ObjCBool = false
        let root: URL
        if let rw = resourceWeb, FileManager.default.fileExists(atPath: rw.path, isDirectory: &isDir), isDir.boolValue {
            root = rw
        } else {
            // 开发态：从源码树 ../web 加载（构建产物会打包 Resources/web）
            root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath).appendingPathComponent("web")
        }
        config.setURLSchemeHandler(SchemeHandler(root: root), forURLScheme: "cevtuo")
        let controller = WKUserContentController()
        controller.add(self, name: "cevtuo")
        let hook = """
        window.CevtuoNative = {
          post: (o) => window.webkit.messageHandlers.cevtuo.postMessage(o),
          exportManifest: (filename, content) => window.webkit.messageHandlers.cevtuo.postMessage({action:'export', filename, content}),
          openManifest: () => window.webkit.messageHandlers.cevtuo.postMessage({action:'openManifest'}),
          print: () => window.webkit.messageHandlers.cevtuo.postMessage({action:'print'}),
          keychain: {
            set: (account, value) => window.webkit.messageHandlers.cevtuo.postMessage({action:'keychain.set', account, value}),
            get: (account) => window.webkit.messageHandlers.cevtuo.postMessage({action:'keychain.get', account})
          }
        };
        """
        controller.addUserScript(WKUserScript(source: hook, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController = controller

        webView = DroppingWebView(frame: .zero, configuration: config)
        webView.onFiles = { [weak self] urls in self?.loadManifestFiles(urls) }

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 860),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "CEVTUO MANIFEST"
        window.minSize = NSSize(width: 960, height: 640)
        window.contentView = webView
        buildMenus()
        if let url = URL(string: "cevtuo://app/index.html") { webView.load(URLRequest(url: url)) }
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func application(_ application: NSApplication, open urls: [URL]) { loadManifestFiles(urls) }

    func loadManifestFiles(_ urls: [URL]) {
        let manifestURLs = urls.filter { $0.pathExtension.lowercased() == "manifest" }
        let texts = manifestURLs.compactMap { try? String(contentsOf: $0, encoding: .utf8) }
        guard !texts.isEmpty else { return }
        let escaped = texts.map { text in
            text.replacingOccurrences(of: "\\", with: "\\\\")
                .replacingOccurrences(of: "`", with: "\\`")
                .replacingOccurrences(of: "$", with: "\\$")
        }
        let arrayLiteral = "[" + escaped.map { "`\($0)`" }.joined(separator: ",") + "]"
        js("window.CevtuoShell && window.CevtuoShell.onManifests && window.CevtuoShell.onManifests(\(arrayLiteral))")
    }

    func js(_ code: String) {
        webView.evaluateJavaScript(code, completionHandler: nil)
    }

    func callBack(_ action: String, _ payload: [String: Any]) {
        var body = payload
        body["action"] = action
        guard let data = try? JSONSerialization.data(withJSONObject: body),
              let json = String(data: data, encoding: .utf8) else { return }
        js("window.CevtuoShell && window.CevtuoShell.onNative && window.CevtuoShell.onNative(\(json))")
    }

    func buildMenus() {
        let main = NSMenu()

        let appItem = NSMenuItem()
        main.addItem(appItem)
        let appMenu = NSMenu(title: "CEVTUO MANIFEST")
        appItem.submenu = appMenu
        appMenu.addItem(withTitle: "About CEVTUO MANIFEST", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Hide CEVTUO MANIFEST", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Quit CEVTUO MANIFEST", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")

        let fileItem = NSMenuItem()
        main.addItem(fileItem)
        let fileMenu = NSMenu(title: "File")
        fileItem.submenu = fileMenu
        let openItem = NSMenuItem(title: "Open .manifest…", action: #selector(menuOpen), keyEquivalent: "o")
        openItem.target = self; fileMenu.addItem(openItem)
        let exportItem = NSMenuItem(title: "Export .manifest…", action: #selector(menuExport), keyEquivalent: "e")
        exportItem.target = self; fileMenu.addItem(exportItem)
        let printItem = NSMenuItem(title: "Print Dossier…", action: #selector(menuPrint), keyEquivalent: "p")
        printItem.target = self; fileMenu.addItem(printItem)
        fileMenu.addItem(.separator())
        let reloadItem = NSMenuItem(title: "Reload", action: #selector(menuReload), keyEquivalent: "r")
        reloadItem.target = self; fileMenu.addItem(reloadItem)

        let viewItem = NSMenuItem()
        main.addItem(viewItem)
        let viewMenu = NSMenu(title: "View")
        viewItem.submenu = viewMenu
        let routes: [(String, String, String)] = [
            ("BID 读标", "#/case/bid", "1"), ("PROVE 推演", "#/case/prove", "2"),
            ("CLEAR 通关", "#/case/clear", "3"), ("案卷 Dossier", "#/case/dossier", "4"),
            ("双卷对案台", "#/case/twins", "5"), ("红队 Red Team", "#/case/redteam", "6"),
        ]
        for (title, hash, key) in routes {
            let item = NSMenuItem(title: title, action: #selector(menuRoute(_:)), keyEquivalent: key)
            item.target = self
            item.representedObject = hash
            viewMenu.addItem(item)
        }
        viewMenu.addItem(.separator())
        let themeItem = NSMenuItem(title: "Toggle Light / Dark", action: #selector(menuTheme), keyEquivalent: "d")
        themeItem.keyEquivalentModifierMask = [.command, .shift]
        themeItem.target = self; viewMenu.addItem(themeItem)
        let langItem = NSMenuItem(title: "切换 中文 / English", action: #selector(menuLang), keyEquivalent: "l")
        langItem.keyEquivalentModifierMask = [.command, .shift]
        langItem.target = self; viewMenu.addItem(langItem)
        let homeItem = NSMenuItem(title: "返回活舱单", action: #selector(menuHome), keyEquivalent: "0")
        homeItem.target = self; viewMenu.addItem(homeItem)

        let windowItem = NSMenuItem()
        main.addItem(windowItem)
        let windowMenu = NSMenu(title: "Window")
        windowItem.submenu = windowMenu
        windowMenu.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        windowMenu.addItem(withTitle: "Zoom", action: #selector(NSWindow.performZoom(_:)), keyEquivalent: "")
        NSApp.windowsMenu = windowMenu

        let helpItem = NSMenuItem()
        main.addItem(helpItem)
        let helpMenu = NSMenu(title: "Help")
        helpItem.submenu = helpMenu
        let help = NSMenuItem(title: "CEVTUO MANIFEST 说明", action: #selector(menuHelp), keyEquivalent: "?")
        help.target = self; helpMenu.addItem(help)

        NSApp.mainMenu = main
    }

    @objc func menuOpen() { js("window.CevtuoShell && window.CevtuoShell.menu && window.CevtuoShell.menu('open')") }
    @objc func menuExport() { js("window.CevtuoShell && window.CevtuoShell.menu && window.CevtuoShell.menu('export')") }
    @objc func menuPrint() { js("window.CevtuoShell && window.CevtuoShell.menu && window.CevtuoShell.menu('print')") }
    @objc func menuReload() { webView.reload() }
    @objc func menuTheme() { js("window.CevtuoShell && window.CevtuoShell.menu && window.CevtuoShell.menu('theme')") }
    @objc func menuLang() { js("window.CevtuoShell && window.CevtuoShell.menu && window.CevtuoShell.menu('lang')") }
    @objc func menuHome() { js("location.hash = '#/case'") }
    @objc func menuHelp() {
        let alert = NSAlert()
        alert.messageText = "CEVTUO MANIFEST"
        alert.informativeText = "本地优先的具身出海工作台：BID 读标 → PROVE 推演 → CLEAR 通关 → 出海案卷。\n拖入 .manifest 文件可加载案卷；同时拖入两份用于对比；⌘P 打印案卷；⌘E 导出 .manifest。"
        alert.runModal()
    }
    @objc func menuRoute(_ sender: NSMenuItem) {
        guard let hash = sender.representedObject as? String else { return }
        js("location.hash = '\(hash)'")
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "cevtuo", let body = message.body as? [String: Any], let action = body["action"] as? String else { return }
        switch action {
        case "export":
            let content = body["content"] as? String ?? ""
            let filename = body["filename"] as? String ?? "cevtuo-manifest.manifest"
            let panel = NSSavePanel()
            panel.nameFieldStringValue = filename
            panel.allowedContentTypes = [UTType(filenameExtension: "manifest") ?? .json]
            panel.beginSheetModal(for: window) { [weak self] response in
                guard let self = self else { return }
                if response == .OK, let url = panel.url {
                    do {
                        try content.write(to: url, atomically: true, encoding: .utf8)
                        self.callBack("exported", ["ok": true, "path": url.path])
                    } catch {
                        self.callBack("exported", ["ok": false, "error": error.localizedDescription])
                    }
                } else {
                    self.callBack("exported", ["ok": false])
                }
            }
        case "openManifest":
            let panel = NSOpenPanel()
            panel.allowsMultipleSelection = true
            panel.allowedContentTypes = [UTType(filenameExtension: "manifest") ?? .json]
            panel.beginSheetModal(for: window) { [weak self] response in
                guard let self = self else { return }
                if response == .OK { self.loadManifestFiles(panel.urls) }
            }
        case "print":
            let info = NSPrintInfo.shared
            let op = NSPrintOperation(view: webView, printInfo: info)
            op.runModal(for: window, delegate: nil, didRun: nil, contextInfo: nil)
        case "keychain.set":
            let ok = Keychain.set(body["account"] as? String ?? "default", body["value"] as? String ?? "")
            callBack("keychain", ["op": "set", "ok": ok])
        case "keychain.get":
            let value = Keychain.get(body["account"] as? String ?? "default") ?? ""
            callBack("keychain", ["op": "get", "value": value])
        default:
            break
        }
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
