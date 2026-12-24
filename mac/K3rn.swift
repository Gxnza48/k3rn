// K3rn para macOS. Usa las mismas paginas que la app de Windows (app/ui) dentro de WKWebView, que ya viene con el sistema.
import Cocoa
import WebKit
import ServiceManagement
import IOKit.ps
import IOKit.pwr_mgt
import UniformTypeIdentifiers

typealias Dic = [String: Any]
let WEB = "https://k3rn.vercel.app"
let prueba = ProcessInfo.processInfo.environment["K3RN_PRUEBA"]
let carpeta: URL = {
    let base = prueba.map { URL(fileURLWithPath: $0) } ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("K3rn")
    try? FileManager.default.createDirectory(at: base, withIntermediateDirectories: true); return base
}()
func anotar(_ s: String) {
    let u = carpeta.appendingPathComponent("k3rn.log"), d = Data("\(Date()) \(s)\n".utf8)
    if let h = try? FileHandle(forWritingTo: u) { h.seekToEndOfFile(); h.write(d); try? h.close() } else { try? d.write(to: u) }
}

enum Config {
    static let ruta = carpeta.appendingPathComponent("config.json")
    static var d: Dic = ((try? Data(contentsOf: ruta)).flatMap { try? JSONSerialization.jsonObject(with: $0) } as? Dic) ?? [:]
    static func guardar() { do { try JSONSerialization.data(withJSONObject: d).write(to: ruta, options: .atomic) } catch { anotar("guardar: \(error)") } }
    static func ajuste<T>(_ k: String, _ def: T) -> T { (d["ajustes"] as? Dic)?[k] as? T ?? def }
    static func poner(_ k: String, _ v: Any) { var a = d["ajustes"] as? Dic ?? [:]; a[k] = v; d["ajustes"] = a }
    static func fondo(_ s: NSScreen) -> Any { (d["fondos"] as? Dic)?[s.clave] ?? ["id": s == NSScreen.screens.first ? "etiqueta" : "tormenta"] }
}

extension NSScreen {
    var numero: CGDirectDisplayID { deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? CGDirectDisplayID ?? 0 }
    // El UUID sigue al monitor aunque cambie de puerto o deje de ser el principal.
    var clave: String { guard let u = CGDisplayCreateUUIDFromDisplayID(numero)?.takeRetainedValue() else { return "pantalla-\(numero)" }; return CFUUIDCreateString(nil, u) as String }
}

// Sirve los archivos de la app con un origen propio: con file:// WebKit no deja aplicar la politica de seguridad de las paginas.
final class Archivos: NSObject, WKURLSchemeHandler {
    let raiz = Bundle.main.resourceURL!.appendingPathComponent("ui").standardizedFileURL
    let tipos = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json", "woff2": "font/woff2", "svg": "image/svg+xml", "webp": "image/webp"]
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        let u = t.request.url!, f = raiz.appendingPathComponent(u.path).standardizedFileURL
        guard f.path.hasPrefix(raiz.path + "/"), let d = try? Data(contentsOf: f) else { t.didFailWithError(URLError(.fileDoesNotExist)); return }
        t.didReceive(HTTPURLResponse(url: u, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": (tipos[f.pathExtension] ?? "application/octet-stream") + (["woff2", "webp"].contains(f.pathExtension) ? "" : "; charset=utf-8"), "Content-Length": "\(d.count)"])!)
        t.didReceive(d); t.didFinish()
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) {}
}

// Un WKWebView que habla el mismo idioma que WebView2 en Windows, para no tener dos versiones de la interfaz.
final class Vista: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
    let web: WKWebView; var alCargar: (() -> Void)?; var alMensaje: ((Dic) -> Void)?
    init(_ pagina: String) {
        let c = WKWebViewConfiguration(); c.setURLSchemeHandler(Archivos(), forURLScheme: "k3rnapp"); c.websiteDataStore = .nonPersistent()
        c.userContentController.addUserScript(WKUserScript(source: """
        (() => { const o = []; window.chrome = { webview: { postMessage: m => webkit.messageHandlers.k3rn.postMessage(JSON.stringify(m)), addEventListener: (t, f) => o.push(f) } };
        window.__k3rn = d => o.forEach(f => f({ data: d })); addEventListener('error', e => webkit.messageHandlers.k3rn.postMessage(JSON.stringify({ t: 'error', texto: String(e.message) + ' ' + e.filename + ':' + e.lineno }))); })();
        """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: .zero, configuration: c); super.init()
        c.userContentController.add(self, name: "k3rn"); web.navigationDelegate = self; web.uiDelegate = self; web.setValue(false, forKey: "drawsBackground"); web.allowsMagnification = false
        web.load(URLRequest(url: URL(string: "k3rnapp://app/\(pagina)")!))
    }
    func enviar(_ o: Dic) { guard let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) else { return }; web.evaluateJavaScript("window.__k3rn(\(s)); 0") }
    func cerrar() { web.configuration.userContentController.removeScriptMessageHandler(forName: "k3rn"); web.stopLoading(); web.removeFromSuperview() }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let s = m.body as? String, let o = try? JSONSerialization.jsonObject(with: Data(s.utf8)) as? Dic else { return }
        if o["t"] as? String == "error" { anotar("pagina: \(o["texto"] ?? "")") } else { alMensaje?(o) }
    }
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { alCargar?() }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { anotar("carga: \(e)") }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { anotar("se cerro el proceso de la pagina"); DispatchQueue.main.asyncAfter(deadline: .now() + 1) { w.reload() } }
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) {
        if a.shouldPerformDownload { d(.download); return }
        d(["k3rnapp", "blob", "about"].contains(a.request.url?.scheme ?? "") ? .allow : .cancel)
    }
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url, u.absoluteString == WEB || u.absoluteString.hasPrefix(WEB + "/") { NSWorkspace.shared.open(u) }; return nil
    }
    func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping ([URL]?) -> Void) { let o = NSOpenPanel(); o.begin { h($0 == .OK ? o.urls : nil) } }
    func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename n: String, completionHandler h: @escaping (URL?) -> Void) {
        let dir = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0], b = (n as NSString).deletingPathExtension, x = (n as NSString).pathExtension
        var u = dir.appendingPathComponent(n), i = 2; while FileManager.default.fileExists(atPath: u.path) { u = dir.appendingPathComponent("\(b) \(i).\(x)"); i += 1 }; h(u)
    }
}

final class VentanaFondo: NSWindow { override var canBecomeKey: Bool { false }; override var canBecomeMain: Bool { false } }

final class Fondo {
    let pantalla: NSScreen, clave: String, ventana: VentanaFondo, vista = Vista("fondo.html"); var cargado = false; private(set) var quieto: Bool?
    static let nivel = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow))) // encima de la imagen, debajo de los iconos
    init(_ s: NSScreen) {
        pantalla = s; clave = s.clave; ventana = VentanaFondo(contentRect: s.frame, styleMask: .borderless, backing: .buffered, defer: false)
        ventana.isReleasedWhenClosed = false; ventana.level = Fondo.nivel; ventana.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]; ventana.ignoresMouseEvents = true; ventana.backgroundColor = .black; ventana.hasShadow = false; ventana.animationBehavior = .none
        vista.web.frame = NSRect(origin: .zero, size: s.frame.size); vista.web.autoresizingMask = [.width, .height]; ventana.contentView = vista.web; ventana.setFrame(s.frame, display: true); ventana.orderFrontRegardless()
        vista.alCargar = { [weak self] in guard let f = self else { return }; f.cargado = true; f.quieto = nil; f.mandar() }
    }
    func mandar() { if cargado { vista.enviar(["t": "fondo", "fondo": Config.fondo(pantalla), "fps": Config.ajuste("fps", 30)]) } }
    func pausa(_ v: Bool) { if cargado, quieto != v { quieto = v; vista.enviar(["t": v ? "pausa" : "sigue"]) } }
    func protector(_ si: Bool) { ventana.level = si ? .screenSaver : Fondo.nivel; ventana.ignoresMouseEvents = !si; if si { ventana.orderFrontRegardless() } }
    func cerrar() { vista.cerrar(); ventana.orderOut(nil); ventana.close() }
}

final class App: NSObject, NSApplicationDelegate, NSWindowDelegate, NSMenuItemValidation {
    var fondos: [Fondo] = [], ventana: NSWindow?, vista: Vista?, lista = false, cola: [Dic] = [], barra: NSStatusItem!, manual = false, bloqueada = false, dormida = false, enProtector = false, firma = "", reloj: Timer?, vigia: Timer?, arranque = true

    func applicationDidFinishLaunching(_ n: Notification) {
        menus(); firma = firmar(); armar()
        let d = DistributedNotificationCenter.default(), w = NSWorkspace.shared.notificationCenter
        d.addObserver(forName: .init("com.apple.screenIsLocked"), object: nil, queue: .main) { _ in self.bloqueada = true; self.salirProtector(); self.revisar() }
        d.addObserver(forName: .init("com.apple.screenIsUnlocked"), object: nil, queue: .main) { _ in self.bloqueada = false; self.revisar() }
        w.addObserver(forName: NSWorkspace.screensDidSleepNotification, object: nil, queue: .main) { _ in self.dormida = true; self.revisar() }
        w.addObserver(forName: NSWorkspace.screensDidWakeNotification, object: nil, queue: .main) { _ in self.dormida = false; self.revisar() }
        w.addObserver(forName: NSWorkspace.activeSpaceDidChangeNotification, object: nil, queue: .main) { _ in self.revisar() }
        NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { _ in DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { let f = self.firmar(); if f != self.firma { self.firma = f; self.armar(); self.enviarEstado() } } }
        reloj = Timer.scheduledTimer(withTimeInterval: 1.5, repeats: true) { _ in self.revisar() }; reloj?.tolerance = 0.4
        // Al iniciar sesion arranca solo con los fondos; abierta a mano, muestra la ventana.
        let e = NSAppleEventManager.shared().currentAppleEvent, sesion = e?.paramDescriptor(forKeyword: AEKeyword(keyAEPropData))?.enumCodeValue == OSType(keyAELaunchedAsLogInItem)
        if !sesion { abrir() }; arranque = false
        if prueba != nil { Prueba.correr(self) }
    }
    func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows f: Bool) -> Bool { abrir(); return true }
    func applicationSupportsSecureRestorableState(_ a: NSApplication) -> Bool { true }
    func application(_ a: NSApplication, open urls: [URL]) {
        abrir()
        for u in urls {
            if u.scheme?.lowercased() == "k3rn" { let c = u.path.trimmingCharacters(in: CharacterSet(charactersIn: "/")); if c.count < 4000 { enviar(["t": "importar", "codigo": c]) } }
            else if u.isFileURL, let d = try? Data(contentsOf: u), d.count < 500_000, let s = String(data: d, encoding: .utf8) { enviar(["t": "importar", "texto": s]) }
        }
    }
    func firmar() -> String { NSScreen.screens.map { "\($0.clave)\($0.frame)\($0.backingScaleFactor)" }.joined() }
    func armar() { salirProtector(); fondos.forEach { $0.cerrar() }; fondos = NSScreen.screens.map { Fondo($0) } }

    func menus() {
        let m = NSMenu(), a = NSMenuItem(), e = NSMenuItem(), am = NSMenu(), em = NSMenu(title: "Edición"); m.addItem(a); m.addItem(e); a.submenu = am; e.submenu = em
        am.addItem(withTitle: "Cerrar ventana", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w"); am.addItem(withTitle: "Salir de K3rn", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        em.addItem(withTitle: "Cortar", action: #selector(NSText.cut(_:)), keyEquivalent: "x"); em.addItem(withTitle: "Copiar", action: #selector(NSText.copy(_:)), keyEquivalent: "c"); em.addItem(withTitle: "Pegar", action: #selector(NSText.paste(_:)), keyEquivalent: "v"); em.addItem(withTitle: "Seleccionar todo", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a"); NSApp.mainMenu = m
        barra = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength); barra.button?.image = NSImage(systemSymbolName: "chevron.left.forwardslash.chevron.right", accessibilityDescription: "K3rn")
        let b = NSMenu(); for (t, s) in [("Abrir K3rn", #selector(abrir)), ("Pausar fondos", #selector(pausar))] { let i = NSMenuItem(title: t, action: s, keyEquivalent: ""); i.target = self; b.addItem(i) }
        b.addItem(.separator()); b.addItem(withTitle: "Salir", action: #selector(NSApplication.terminate(_:)), keyEquivalent: ""); barra.menu = b
    }
    func validateMenuItem(_ i: NSMenuItem) -> Bool { if i.action == #selector(pausar) { i.state = manual ? .on : .off }; return true }
    @objc func pausar() { manual.toggle(); revisar() }

    // Al cerrar la ventana se libera su pagina y la app vuelve a vivir solo en la barra de menu.
    @objc func abrir() {
        NSApp.setActivationPolicy(.regular)
        if ventana == nil {
            let v = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1220, height: 800), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
            v.title = "K3rn"; v.isReleasedWhenClosed = false; v.minSize = NSSize(width: 760, height: 520); v.appearance = NSAppearance(named: .darkAqua); v.backgroundColor = .black; v.delegate = self; v.center()
            let x = Vista("index.html"); x.alMensaje = { [weak self] in self?.mensaje($0) }; v.contentView = x.web; ventana = v; vista = x; lista = false
        }
        ventana?.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true)
    }
    func windowWillClose(_ n: Notification) { vista?.cerrar(); vista = nil; ventana = nil; lista = false; cola = []; NSApp.setActivationPolicy(.accessory) }
    func enviar(_ o: Dic) { if lista { vista?.enviar(o) } else { cola.append(o) } }
    func enviarEstado() { if lista { vista?.enviar(estado()) } }
    func estado() -> Dic {
        let p: [Dic] = NSScreen.screens.enumerated().map { i, s in ["id": s.clave, "nombre": s.localizedName, "x": s.frame.minX, "y": s.frame.minY, "ancho": Int(s.frame.width * s.backingScaleFactor), "alto": Int(s.frame.height * s.backingScaleFactor), "principal": i == 0, "fondo": Config.fondo(s)] }
        return ["t": "estado", "pantallas": p, "mios": Config.d["mios"] ?? [Any](), "ajustes": ["inicio": SMAppService.mainApp.status == .enabled, "juego": Config.ajuste("juego", true), "bateria": Config.ajuste("bateria", false), "fps": Config.ajuste("fps", 30), "protector": Config.ajuste("protector", false), "minutos": Config.ajuste("minutos", 5), "clave": false] as Dic]
    }
    func mensaje(_ m: Dic) {
        switch m["t"] as? String {
        case "hola": lista = true; vista?.enviar(estado()); cola.forEach { vista?.enviar($0) }; cola = []
        case "poner":
            guard let id = m["pantalla"] as? String, let f = m["fondo"] else { return }
            var t = Config.d["fondos"] as? Dic ?? [:]; for x in fondos where id == "*" || x.clave == id { t[x.clave] = f }; Config.d["fondos"] = t; for x in fondos where id == "*" || x.clave == id { x.mandar() }; Config.guardar()
        case "mios": Config.d["mios"] = m["lista"] ?? [Any](); Config.guardar()
        case "ajustes":
            for (k, v) in m["a"] as? Dic ?? [:] {
                if k == "inicio" { do { if v as? Bool == true { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() } } catch { anotar("inicio: \(error)"); vista?.enviar(["t": "aviso", "texto": "macOS no lo permitió"]) } }
                else if ["juego", "bateria", "fps", "protector", "minutos"].contains(k) { Config.poner(k, v) }
            }
            Config.guardar(); fondos.forEach { $0.mandar() }; revisar(); enviarEstado()
        case "bloqueo":
            guard let s = m["png"] as? String, let d = Data(base64Encoded: s) else { return }; var ok = true
            // Nombre distinto cada vez: si el archivo se llama igual, macOS sigue mostrando el anterior.
            let u = carpeta.appendingPathComponent("fijo-\(Int(Date().timeIntervalSince1970)).png"), viejos = (try? FileManager.default.contentsOfDirectory(at: carpeta, includingPropertiesForKeys: nil))?.filter { $0.lastPathComponent.hasPrefix("fijo-") } ?? []
            do { try d.write(to: u); for s in NSScreen.screens { try NSWorkspace.shared.setDesktopImageURL(u, for: s, options: [:]) }; viejos.forEach { try? FileManager.default.removeItem(at: $0) } } catch { ok = false; anotar("imagen: \(error)") }
            vista?.enviar(["t": "aviso", "texto": ok ? "Imagen puesta" : "No se pudo"])
        case "salir": NSApp.terminate(nil)
        default: break
        }
    }

    var conBateria: Bool { guard let i = IOPSCopyPowerSourcesInfo()?.takeRetainedValue() else { return false }; return (IOPSGetProvidingPowerSourceType(i)?.takeUnretainedValue() as String?) == kIOPMBatteryPowerKey }
    // Solo se piden posiciones de ventanas: no hace falta permiso de grabacion de pantalla.
    func hayPantallaCompleta() -> Bool {
        let l = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [Dic] ?? [], yo = Int(ProcessInfo.processInfo.processIdentifier), p = NSScreen.screens.map { CGDisplayBounds($0.numero) }
        return l.contains { w in guard w[kCGWindowLayer as String] as? Int == 0, w[kCGWindowOwnerPID as String] as? Int != yo, (w[kCGWindowAlpha as String] as? Double ?? 1) > 0.9, let b = w[kCGWindowBounds as String] as? NSDictionary, let r = CGRect(dictionaryRepresentation: b) else { return false }; return p.contains { r.contains($0) } }
    }
    func revisar() {
        let q = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: CGEventType(rawValue: ~0)!), completa = hayPantallaCompleta()
        if !enProtector, !bloqueada, !dormida, !completa, Config.ajuste("protector", false), q > Double(Config.ajuste("minutos", 5)) * 60, !hayVideo() { entrarProtector() }
        let todo = manual || bloqueada || dormida || (completa && Config.ajuste("juego", true)) || (Config.ajuste("bateria", false) && conBateria)
        for f in fondos { f.pausa(!enProtector && (todo || !f.ventana.occlusionState.contains(.visible))) }
    }
    // Un video o una videollamada le piden al sistema que no apague la pantalla: en ese caso el protector no aparece.
    func hayVideo() -> Bool { var e: Unmanaged<CFDictionary>?; guard IOPMCopyAssertionsStatus(&e) == kIOReturnSuccess, let d = e?.takeRetainedValue() as? [String: Int] else { return false }; return (d["PreventUserIdleDisplaySleep"] ?? 0) > 0 || (d["NoDisplaySleepAssertion"] ?? 0) > 0 }
    func entrarProtector() {
        enProtector = true; fondos.forEach { $0.protector(true); $0.pausa(false) }; NSCursor.setHiddenUntilMouseMoves(true); let t0 = Date(), p0 = NSEvent.mouseLocation
        vigia = Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { _ in let q = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: CGEventType(rawValue: ~0)!); let p = NSEvent.mouseLocation, d = hypot(p.x - p0.x, p.y - p0.y)
            // El contador del sistema avisa de teclas y clics; la posicion se mira aparte para que un temblor del mouse no lo cierre.
            if d > 10 || (d == 0 && q < Date().timeIntervalSince(t0) - 0.3) { self.salirProtector(); self.revisar() } }
    }
    func salirProtector() { vigia?.invalidate(); vigia = nil; if enProtector { enProtector = false; fondos.forEach { $0.protector(false) } } }
}

// K3RN_PRUEBA=carpeta: recorre la app sola y deja resultados y capturas. La corre GitHub Actions en una Mac real.
enum Prueba {
    static var r: [String] = []
    static func js(_ v: Vista, _ s: String) async -> String { await withCheckedContinuation { c in DispatchQueue.main.async { v.web.callAsyncJavaScript(s, arguments: [:], in: nil, in: .page) { x in switch x { case .success(let o): c.resume(returning: "\(o)"); case .failure(let e): c.resume(returning: "ERROR \(e)") } } } } }
    static func foto(_ v: Vista, _ n: String) async { await withCheckedContinuation { c in DispatchQueue.main.async { v.web.takeSnapshot(with: nil) { i, _ in if let t = i?.tiffRepresentation, let p = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) { try? p.write(to: carpeta.appendingPathComponent(n + ".png")) }; c.resume() } } } }
    // La captura y el mouse los hace la terminal que lanzo la prueba: a la app macOS le ocultaria las demas ventanas.
    static func pedir(_ n: String) async { let u = carpeta.appendingPathComponent(n + ".pide"); try? Data().write(to: u); for _ in 0..<40 { await espera(0.25); if !FileManager.default.fileExists(atPath: u.path) { return } }; ve("pedir " + n, false) }
    static func ve(_ n: String, _ ok: Bool, _ d: String = "") { r.append("\(ok ? "OK   " : "FALLA") \(n) \(d)") }
    static func espera(_ s: Double) async { try? await Task.sleep(nanoseconds: UInt64(s * 1e9)) }
    static func cuadros(_ f: Vista) async -> Int { Int(await js(f, "return window.K3RN_MOTOR ? K3RN_MOTOR.cuadros : -1")) ?? -2 }
    static func correr(_ a: App) { Task { @MainActor in
        await espera(8); let f = a.fondos[0].vista; ve("webgl2", await js(f, "return !!window.K3RN_MOTOR") == "1", await js(f, "const g=document.createElement('canvas').getContext('webgl2'); return g ? g.getParameter(g.VERSION) : 'sin webgl2'"))
        ve("tamano", true, await js(f, "return [innerWidth,innerHeight,devicePixelRatio,document.querySelector('canvas').width].join(' ')")); let u = a.vista!; for _ in 0..<40 { if await js(u, "return [...document.querySelectorAll('#muro img')].filter(i=>i.naturalWidth).length") == "40" { break }; await espera(0.5) }
        ve("miniaturas", await js(u, "return [...document.querySelectorAll('#muro img')].filter(i=>i.naturalWidth).length") == "40", await js(u, "return [...document.querySelectorAll('#muro img')].filter(i=>i.naturalWidth).length"))
        ve("pantallas", await js(u, "return document.querySelector('#pantallas').innerText.length") != "0", await js(u, "return document.querySelector('#pantallas').innerText.replace(/\\n/g,' ')")); await foto(u, "app"); await pedir("con-ventana")
        let sc = await js(u, "const l=document.querySelector('.lado'), p=document.getElementById('panel'); l.scrollTop=300; p.scrollTop=300; const r=l.scrollTop+' '+p.scrollTop+' '+(l.clientHeight<innerHeight); l.scrollTop=0; p.scrollTop=0; return r"); ve("scroll", sc == "300 300 true", sc); await espera(0.8)
        _ = await js(u, "document.querySelector('.carta[data-id=donut]').dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'})); return 1"); await espera(1.5); let h0 = Int(await js(u, "return K3RN_HOVER.cuadros")) ?? 0; await espera(1); let h1 = Int(await js(u, "return K3RN_HOVER.cuadros")) ?? 0; ve("hover anima", h1 - h0 > 15, "\(h1 - h0) fps"); _ = await js(u, "document.querySelector('.carta[data-id=donut]').dispatchEvent(new PointerEvent('pointerleave')); return 1")
        _ = await js(u, "document.querySelector('.carta[data-id=memento]>button').click(); return 1"); await espera(1); ve("elegir", "\(Config.fondo(a.fondos[0].pantalla))".contains("memento"))
        _ = await js(u, "document.getElementById('guardar').click(); return 1"); await espera(0.5); ve("guardar en Mios", (Config.d["mios"] as? [Any])?.count == 1)
        let cod = await js(u, "return K3RN.codificar({...K3RN_FONDOS[5],nombre:'Desde la web'})"); NSWorkspace.shared.open(URL(string: "k3rn://fondo/" + cod)!); await espera(3); ve("enlace k3rn://", await js(u, "return document.getElementById('llega').hidden") == "0", await js(u, "return document.getElementById('llega-t').textContent")); _ = await js(u, "document.getElementById('llega-no').click(); return 1")
        let arch = carpeta.appendingPathComponent("prueba ñ.k3rn"); try? Data("{\"k3rn\":1,\"fondos\":[{\"nombre\":\"Archivo\",\"escena\":\"dona\"}]}".utf8).write(to: arch); NSWorkspace.shared.open(arch); await espera(3); ve("archivo .k3rn", await js(u, "return document.getElementById('llega').hidden") == "0", await js(u, "return document.getElementById('llega-t').textContent")); _ = await js(u, "document.getElementById('llega-no').click(); return 1")
        _ = await js(u, "document.getElementById('exportar').click(); return 1"); await espera(2); let des = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]; ve("exportar", ((try? FileManager.default.contentsOfDirectory(atPath: des.path)) ?? []).contains { $0.hasSuffix(".k3rn") })
        _ = await js(u, "document.getElementById('v-ajustes').click(); return 1"); await espera(0.6); await foto(u, "ajustes"); a.ventana?.performClose(nil); await espera(1.5); ve("cerrar libera la ventana", a.vista == nil)
        a.revisar(); await espera(1); var c0 = await cuadros(f); await espera(5); var c1 = await cuadros(f); ve("anima", c1 - c0 > 40, "\(Double(c1 - c0) / 5) fps, visible \(a.fondos[0].ventana.occlusionState.contains(.visible))"); await foto(f, "fondo"); await pedir("escritorio")
        a.manual = true; a.revisar(); await espera(1); c0 = await cuadros(f); await espera(2); c1 = await cuadros(f); ve("pausa", c1 == c0, "\(c1 - c0) cuadros"); a.manual = false; a.revisar(); await espera(1); c0 = await cuadros(f); await espera(2); c1 = await cuadros(f); ve("retoma", c1 > c0, "\(c1 - c0) cuadros")
        a.entrarProtector(); await espera(2); await pedir("protector"); ve("protector", a.enProtector && a.fondos[0].ventana.level == .screenSaver); await pedir("raton"); await espera(1); ve("protector cierra con el mouse", !a.enProtector)
        a.abrir(); await espera(3); ve("reabre la ventana", a.lista); try? (r.joined(separator: "\n") + "\n").write(to: carpeta.appendingPathComponent("resultado.txt"), atomically: true, encoding: .utf8); NSApp.terminate(nil) } }
}

@main enum Principal { static let app = App(); static func main() { NSApplication.shared.delegate = app; NSApplication.shared.setActivationPolicy(.accessory); NSApplication.shared.run() } }
