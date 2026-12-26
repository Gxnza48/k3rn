// K3rn para macOS. Usa las mismas paginas que la app de Windows (app/ui) dentro de WKWebView, que ya viene con el sistema.
import Cocoa
import CryptoKit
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
    // La 1.8.0 guardaba una sola mascota y un tamano de 1 a 3: quien ya la habia elegido la conserva.
    static func mascotas() -> Dic {
        if let o = (d["ajustes"] as? Dic)?["mascotas"] as? Dic { return o }
        let id: String = ajuste("mascota", ""), t: Int = ajuste("mascotaTam", 2), c: Int = ajuste("mascotaCant", 1)
        return ["ids": id.isEmpty ? [String]() : [id], "cant": c, "tam": [67, 100, 147][min(3, max(1, t)) - 1]]
    }
    static func ajusteRaiz(_ k: String) -> Double { (d[k] as? NSNumber)?.doubleValue ?? 0 }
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
    func mandar() { if cargado { vista.enviar(["t": "fondo", "fondo": Config.fondo(pantalla), "fps": Config.ajuste("fps", 30), "mascota": mascota()]) } }
    // Cada pantalla es una pagina aparte: con las mismas medidas y el mismo reloj, todas calculan el mismo recorrido. AppKit cuenta la y para arriba.
    func mascota() -> Dic {
        let l = NSScreen.screens, alto = l.first?.frame.maxY ?? 0
        var o = Config.mascotas(); if ventana.level == .screenSaver, (o["prot"] as? Bool) == false { o["ids"] = [String]() }
        o["yo"] = l.firstIndex { $0.clave == clave } ?? 0; o["claves"] = l.map { $0.clave }; o["pantallas"] = l.map { [$0.frame.minX, alto - $0.frame.maxY, $0.frame.width, $0.frame.height, alto - $0.visibleFrame.minY].map { Double($0) } }
        return o
    }
    func pausa(_ v: Bool) { if cargado, quieto != v { quieto = v; vista.enviar(["t": v ? "pausa" : "sigue"]) } }
    func protector(_ si: Bool) { ventana.level = si ? .screenSaver : Fondo.nivel; ventana.ignoresMouseEvents = !si; if si { ventana.orderFrontRegardless() }; mandar() }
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
        if Config.d["reinicio"] as? Bool == true { Config.d["reinicio"] = nil; Config.guardar(); try? SMAppService.mainApp.register() }
        if prueba != nil { if ProcessInfo.processInfo.environment["K3RN_ACTUALIZAR"] != nil { Prueba.actualizar(self) } else { Prueba.correr(self) } }
    }
    func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows f: Bool) -> Bool { abrir(); return true }
    func applicationSupportsSecureRestorableState(_ a: NSApplication) -> Bool { true }
    func application(_ a: NSApplication, open urls: [URL]) {
        abrir()
        for u in urls {
            if u.scheme?.lowercased() == "k3rn", u.host?.lowercased() == "pegar" { // el Estudio deja ahi los fondos con imagen, que no entran en un enlace
                let p = NSPasteboard.general, s = p.string(forType: .string) ?? "", va = s.hasPrefix("K3RN1:") && s.utf8.count < 200_000
                enviar(["t": "importar", "texto": va ? String(s.dropFirst(6)) : ""]); if va { p.clearContents() }
            } else if u.scheme?.lowercased() == "k3rn" { let c = u.path.trimmingCharacters(in: CharacterSet(charactersIn: "/")); if c.count < 4000 { enviar(["t": "importar", "codigo": c]) } }
            else if u.isFileURL, let d = try? Data(contentsOf: u), d.count < 5_000_000, let s = String(data: d, encoding: .utf8) { enviar(["t": "importar", "texto": s]) }
        }
    }
    func firmar() -> String { NSScreen.screens.map { "\($0.clave)\($0.frame)\($0.backingScaleFactor)" }.joined() }
    func armar() { salirProtector(); fondos.forEach { $0.cerrar() }; fondos = NSScreen.screens.map { Fondo($0) } }

    func menus() {
        let m = NSMenu(), a = NSMenuItem(), e = NSMenuItem(), am = NSMenu(), em = NSMenu(title: "Edición"); m.addItem(a); m.addItem(e); a.submenu = am; e.submenu = em
        am.addItem(withTitle: "Cerrar ventana", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w"); am.addItem(withTitle: "Salir de K3rn", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        em.addItem(withTitle: "Cortar", action: #selector(NSText.cut(_:)), keyEquivalent: "x"); em.addItem(withTitle: "Copiar", action: #selector(NSText.copy(_:)), keyEquivalent: "c"); em.addItem(withTitle: "Pegar", action: #selector(NSText.paste(_:)), keyEquivalent: "v"); em.addItem(withTitle: "Seleccionar todo", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a"); NSApp.mainMenu = m
        barra = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength); barra.button?.image = NSImage(systemSymbolName: "chevron.left.forwardslash.chevron.right", accessibilityDescription: "K3rn")
        let b = NSMenu(); for (t, s) in [("Abrir K3rn", #selector(abrir)), ("Pausar fondos", #selector(pausar)), ("Cambiar fondos ahora", #selector(cambiar))] { let i = NSMenuItem(title: t, action: s, keyEquivalent: ""); i.target = self; b.addItem(i) }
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
        let p: [Dic] = NSScreen.screens.enumerated().map { i, s in ["id": s.clave, "nombre": s.localizedName, "x": s.frame.minX, "y": (NSScreen.screens.first?.frame.maxY ?? 0) - s.frame.maxY, "anchoPt": s.frame.width, "altoPt": s.frame.height, "ancho": Int(s.frame.width * s.backingScaleFactor), "alto": Int(s.frame.height * s.backingScaleFactor), "principal": i == 0, "fondo": Config.fondo(s)] }
        return ["t": "estado", "version": Novedad.mia, "pantallas": p, "mios": Config.d["mios"] ?? [Any](), "favoritos": Config.d["favoritos"] ?? [Any](), "ajustes": ["inicio": SMAppService.mainApp.status == .enabled, "juego": Config.ajuste("juego", true), "bateria": Config.ajuste("bateria", false), "fps": Config.ajuste("fps", 30), "protector": Config.ajuste("protector", false), "minutos": Config.ajuste("minutos", 5), "cambio": Config.ajuste("cambio", 0), "cambioDe": Config.ajuste("cambioDe", 0), "cambioGrupo": Config.ajuste("cambioGrupo", ""), "mascotas": Config.mascotas(), "clave": false] as Dic]
    }
    func mensaje(_ m: Dic) {
        switch m["t"] as? String {
        case "hola": lista = true; vista?.enviar(estado()); cola.forEach { vista?.enviar($0) }; cola = []
        case "poner":
            guard let id = m["pantalla"] as? String, let f = m["fondo"] else { return }
            var t = Config.d["fondos"] as? Dic ?? [:]; for x in fondos where id == "*" || x.clave == id { t[x.clave] = f }; Config.d["fondos"] = t; for x in fondos where id == "*" || x.clave == id { x.mandar() }; Config.guardar()
        case "mios": Config.d["mios"] = m["lista"] ?? [Any](); Config.guardar()
        case "favoritos": Config.d["favoritos"] = m["lista"] ?? [Any](); Config.guardar()
        case "cambiar": cambiar()
        case "ajustes":
            for (k, v) in m["a"] as? Dic ?? [:] {
                if k == "inicio" { do { if v as? Bool == true { try SMAppService.mainApp.register() } else { try SMAppService.mainApp.unregister() } } catch { anotar("inicio: \(error)"); vista?.enviar(["t": "aviso", "texto": "macOS no lo permitió"]) } }
                else if ["juego", "bateria", "fps", "protector", "minutos", "cambio", "cambioDe", "cambioGrupo", "mascotas"].contains(k) { Config.poner(k, v); if k == "cambio" { Config.d["cambiado"] = Date().timeIntervalSince1970 } }
            }
            Config.guardar(); fondos.forEach { $0.mandar() }; revisar(); enviarEstado()
        case "bloqueo":
            guard let s = m["png"] as? String, let d = Data(base64Encoded: s) else { return }; var ok = true
            // Nombre distinto cada vez: si el archivo se llama igual, macOS sigue mostrando el anterior.
            let u = carpeta.appendingPathComponent("fijo-\(Int(Date().timeIntervalSince1970)).png"), viejos = (try? FileManager.default.contentsOfDirectory(at: carpeta, includingPropertiesForKeys: nil))?.filter { $0.lastPathComponent.hasPrefix("fijo-") } ?? []
            do { try d.write(to: u); for s in NSScreen.screens { try NSWorkspace.shared.setDesktopImageURL(u, for: s, options: [:]) }; viejos.forEach { try? FileManager.default.removeItem(at: $0) } } catch { ok = false; anotar("imagen: \(error)") }
            vista?.enviar(["t": "aviso", "texto": ok ? "Imagen puesta" : "No se pudo"])
        case "buscar": Novedad.correr(self, "No pude buscar. Revisa tu conexión.") { try await Novedad.buscar(self) }
        case "actualizar": Novedad.correr(self, "No se pudo actualizar. Sigues con la versión \(Novedad.mia).") { try await Novedad.instalar(self) }
        case "salir": NSApp.terminate(nil)
        default: break
        }
    }

    // --- Cambio automatico de fondos. Igual que Cambiar en K3rn.cs.
    lazy var coleccion: [String] = { guard let d = try? Data(contentsOf: Bundle.main.resourceURL!.appendingPathComponent("ui/motor/ids.json")) else { return [] }; return (try? JSONSerialization.jsonObject(with: d)) as? [String] ?? [] }()
    lazy var grupos: [String: [String]] = { guard let d = try? Data(contentsOf: Bundle.main.resourceURL!.appendingPathComponent("ui/motor/grupos.json")) else { return [:] }; return (try? JSONSerialization.jsonObject(with: d)) as? [String: [String]] ?? [:] }()
    @objc func cambiar() {
        Config.d["cambiado"] = Date().timeIntervalSince1970; var hay: [String: Dic] = [:]; for i in coleccion { hay[i] = ["id": i] }
        var mios = Config.d["mios"] as? [Dic] ?? []; for c in mios { if let u = c["uid"] as? String { var n = c; n["id"] = "mio-" + u; hay["mio-" + u] = n } }
        let fav = (Config.d["favoritos"] as? [String] ?? []).filter { hay[$0] != nil }, tema = grupos[Config.ajuste("cambioGrupo", "")] ?? [], cual = Config.ajuste("cambioDe", 0), de = cual == 1 && !fav.isEmpty ? fav : cual == 2 && !tema.isEmpty ? tema : coleccion
        // Ningun fondo sin guardar se pierde: antes de reemplazarlo pasa a Mios.
        var puestos: [String] = [], sumo = false
        for f in fondos { guard var c = Config.fondo(f.pantalla) as? Dic else { continue }; if let i = c["id"] as? String, hay[i] != nil { puestos.append(i); continue }; if c["escena"] == nil { continue }
            c["id"] = nil; if mios.contains(where: { var x = $0; x["uid"] = nil; return NSDictionary(dictionary: x).isEqual(to: c) }) { continue }; c["uid"] = String(UUID().uuidString.lowercased().filter { $0 != "-" }.prefix(14)); mios.insert(c, at: 0); sumo = true }
        if sumo { Config.d["mios"] = mios }
        var usados: [String] = [], t = Config.d["fondos"] as? Dic ?? [:]
        for f in fondos { let antes = (Config.fondo(f.pantalla) as? Dic)?["id"] as? String ?? ""
            guard let va = de.filter({ !puestos.contains($0) && !usados.contains($0) }).randomElement() ?? de.filter({ $0 != antes && !usados.contains($0) }).randomElement() ?? de.filter({ $0 != antes }).randomElement() else { continue }; usados.append(va); t[f.clave] = hay[va]! }
        Config.d["fondos"] = t; Config.guardar(); fondos.forEach { $0.mandar() }; if lista { var e = estado(); e["cambio"] = true; vista?.enviar(e) }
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
        let cada = Config.ajuste("cambio", 0), u = Config.ajusteRaiz("cambiado"), ya = Date().timeIntervalSince1970; if cada > 0, !todo, !completa, !enProtector, ya - u >= Double(cada) * 60 || ya < u { cambiar() }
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

// Version nueva: la direccion es fija, y lo que se baja solo se instala si su huella coincide con la publicada.
enum Novedad {
    struct Falla: LocalizedError { let texto: String; var visible = false; var errorDescription: String? { texto } }
    static let mia = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "0"
    // Solo para probar con archivos locales.
    static let base: String = { let p = ProcessInfo.processInfo.environment["K3RN_ACTUALIZAR"] ?? ""; return p.hasPrefix("file:///") ? p : WEB + "/" }()
    static var ocupado = false
    static func correr(_ a: App, _ falla: String, _ f: @escaping () async throws -> Void) {
        if ocupado { return }; ocupado = true
        Task { @MainActor in do { try await f() } catch { anotar("actualizar: \(error)"); let v = (error as? Falla).flatMap { $0.visible ? $0.texto : nil }; paso(a, "error", ["texto": v ?? falla]) }; ocupado = false }
    }
    @MainActor static func paso(_ a: App, _ p: String, _ m: Dic = [:]) { a.enviar(m.merging(["t": "version", "paso": p]) { x, _ in x }) }
    static func bajar(_ f: String) async throws -> Data {
        let (d, r) = try await URLSession(configuration: .ephemeral).data(from: URL(string: base + f)!)
        if let h = r as? HTTPURLResponse, h.statusCode != 200 { throw Falla(texto: "\(f): \(h.statusCode)") }; return d
    }
    static func publicada() async throws -> (version: String, sha: String)? {
        guard let j = try JSONSerialization.jsonObject(with: await bajar("version.json")) as? Dic, let m = j["mac"] as? Dic, let v = m["version"] as? String, let s = m["sha256"] as? String else { throw Falla(texto: "version.json ilegible") }
        return v.compare(mia, options: .numeric) == .orderedDescending ? (v, s) : nil
    }
    @MainActor static func buscar(_ a: App) async throws { if let n = try await publicada() { paso(a, "hay", ["version": n.version]) } else { paso(a, "aldia") } }
    static func orden(_ c: String, _ x: [String]) throws { let p = Process(); p.executableURL = URL(fileURLWithPath: c); p.arguments = x; try p.run(); p.waitUntilExit(); if p.terminationStatus != 0 { throw Falla(texto: "\(c) salio con \(p.terminationStatus)") } }
    @MainActor static func instalar(_ a: App) async throws {
        guard let n = try await publicada() else { return paso(a, "aldia") }
        let app = Bundle.main.bundleURL, fm = FileManager.default
        // Abierta desde el .dmg o desde Descargas, macOS la corre en una copia de solo lectura.
        if app.path.contains("/AppTranslocation/") || !fm.isWritableFile(atPath: app.deletingLastPathComponent().path) { throw Falla(texto: "Mueve K3rn a Aplicaciones, ábrela desde ahí y prueba de nuevo.", visible: true) }
        paso(a, "bajando"); let d = try await bajar("descargas/K3rn.dmg"), h = SHA256.hash(data: d).map { String(format: "%02x", $0) }.joined()
        if h != n.sha.lowercased() { throw Falla(texto: "la huella no coincide: \(h)") }
        paso(a, "instalando"); let t = try fm.url(for: .itemReplacementDirectory, in: .userDomainMask, appropriateFor: app, create: true), lista = t.appendingPathComponent("K3rn.app"), vieja = t.appendingPathComponent("anterior.app")
        do {
            try await Task.detached {
                let dmg = t.appendingPathComponent("K3rn.dmg"), disco = t.appendingPathComponent("disco").path; try d.write(to: dmg)
                try orden("/usr/bin/hdiutil", ["attach", "-quiet", "-nobrowse", "-readonly", "-mountpoint", disco, dmg.path]); defer { try? orden("/usr/bin/hdiutil", ["detach", "-quiet", "-force", disco]) }
                try orden("/usr/bin/ditto", [disco + "/K3rn.app", lista.path]); try orden("/usr/bin/codesign", ["--verify", "--strict", lista.path])
            }.value
            let inicio = SMAppService.mainApp.status == .enabled
            try fm.moveItem(at: app, to: vieja); do { try fm.moveItem(at: lista, to: app) } catch { try fm.moveItem(at: vieja, to: app); throw error }
            // La firma local cambia con cada version: el inicio de sesion se vuelve a anotar al abrir.
            if inicio { Config.d["reinicio"] = true; Config.guardar() }
        } catch { try? fm.removeItem(at: t); throw error }
        // Reabre recien cuando esta copia termino: antes, macOS solo la traeria al frente.
        let p = Process(); p.executableURL = URL(fileURLWithPath: "/bin/sh"); p.environment = ["PATH": "/usr/bin:/bin"]
        // Se insiste hasta verla abierta: recien cerrada, macOS a veces cree que sigue corriendo y "open" se pierde (prueba del 24/12/2026).
        p.arguments = ["-c", "while kill -0 $1 2>/dev/null; do sleep 0.2; done; rm -rf \"$3\"; for i in 1 2 3 4 5 6 7 8; do open \"$2\"; sleep 1.5; pgrep -x K3rn >/dev/null && break; done", "sh", "\(ProcessInfo.processInfo.processIdentifier)", app.path, t.path]; try p.run(); NSApp.terminate(nil)
    }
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
    // Aprieta el boton de verdad. Si la actualizacion sale bien, esta copia termina antes de escribir el resultado.
    static func actualizar(_ a: App) { Task { @MainActor in
        let u = a.vista!; for _ in 0..<40 { await espera(0.5); if await js(u, "return document.getElementById('actualizar').hidden") == "0" { break } }
        anotar("boton: " + (await js(u, "return document.getElementById('actualizar').textContent"))); await foto(u, "hay"); _ = await js(u, "document.getElementById('actualizar').click(); return 1"); await espera(12)
        anotar("sigue abierta: " + (await js(u, "return document.getElementById('ver-d').textContent"))); try? Data("no actualizo".utf8).write(to: carpeta.appendingPathComponent("no-actualizo.txt")); NSApp.terminate(nil) } }
    static func correr(_ a: App) { Task { @MainActor in
        await espera(8); let f = a.fondos[0].vista; ve("webgl2", await js(f, "return !!window.K3RN_MOTOR") == "1", await js(f, "const g=document.createElement('canvas').getContext('webgl2'); return g ? g.getParameter(g.VERSION) : 'sin webgl2'"))
        ve("tamano", true, await js(f, "return [innerWidth,innerHeight,devicePixelRatio,document.querySelector('canvas').width].join(' ')")); let u = a.vista!; for _ in 0..<40 { if await js(u, "return [...document.querySelectorAll('#muro img')].filter(i=>i.naturalWidth).length") == "\(a.coleccion.count)" { break }; await espera(0.5) }
        ve("miniaturas", await js(u, "return [...document.querySelectorAll('#muro img')].filter(i=>i.naturalWidth).length") == "\(a.coleccion.count)", await js(u, "return [...document.querySelectorAll('#muro img')].filter(i=>i.naturalWidth).length"))
        ve("pantallas", await js(u, "return document.querySelector('#pantallas').innerText.length") != "0", await js(u, "return document.querySelector('#pantallas').innerText.replace(/\\n/g,' ')")); await foto(u, "app"); await pedir("con-ventana")
        let sc = await js(u, "const l=document.querySelector('.lado'), p=document.getElementById('panel'); l.scrollTop=300; p.scrollTop=300; const r=l.scrollTop+' '+p.scrollTop+' '+(l.clientHeight<innerHeight); l.scrollTop=0; p.scrollTop=0; return r"); ve("scroll", sc == "300 300 true", sc); await espera(0.8)
        _ = await js(u, "document.querySelector('.carta[data-id=donut]').dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'})); return 1"); await espera(1.5); let h0 = Int(await js(u, "return K3RN_HOVER.cuadros")) ?? 0; await espera(1); let h1 = Int(await js(u, "return K3RN_HOVER.cuadros")) ?? 0; ve("hover anima", h1 - h0 > 15, "\(h1 - h0) fps"); _ = await js(u, "document.querySelector('.carta[data-id=donut]').dispatchEvent(new PointerEvent('pointerleave')); return 1")
        _ = await js(u, "document.querySelector('.carta[data-id=memento]>button').click(); return 1"); await espera(1); ve("elegir", "\(Config.fondo(a.fondos[0].pantalla))".contains("memento"))
        _ = await js(u, "document.getElementById('guardar').click(); return 1"); await espera(0.5); ve("guardar en Mios", (Config.d["mios"] as? [Any])?.count == 1)
        _ = await js(u, "const c=document.createElement('canvas'); c.width=c.height=300; const x=c.getContext('2d'); x.fillStyle='#e33'; x.beginPath(); x.arc(150,150,120,0,7); x.fill(); x.fillStyle='#3ae'; x.fillRect(120,60,60,180); const b=await new Promise(r=>c.toBlob(r)), d=new DataTransfer(); d.items.add(new File([b],'pelota.png',{type:'image/png'})); const i=document.querySelector('#panel input[type=file]'); i.files=d.files; i.dispatchEvent(new Event('change')); return 1"); await espera(2.5); ve("imagen a ascii", "\(Config.fondo(a.fondos[0].pantalla))".contains("pelota"), await js(u, "return document.getElementById('nombre').value")); await foto(u, "imagen"); await foto(f, "imagen-fondo")
        let cod = await js(u, "return K3RN.codificar({...K3RN_FONDOS[5],nombre:'Desde la web'})"); NSWorkspace.shared.open(URL(string: "k3rn://fondo/" + cod)!); await espera(3); ve("enlace k3rn://", await js(u, "return document.getElementById('llega').hidden") == "0", await js(u, "return document.getElementById('llega-t').textContent")); _ = await js(u, "document.getElementById('llega-no').click(); return 1")
        let arch = carpeta.appendingPathComponent("prueba ñ.k3rn"); try? Data("{\"k3rn\":1,\"fondos\":[{\"nombre\":\"Archivo\",\"escena\":\"dona\"}]}".utf8).write(to: arch); NSWorkspace.shared.open(arch); await espera(3); ve("archivo .k3rn", await js(u, "return document.getElementById('llega').hidden") == "0", await js(u, "return document.getElementById('llega-t').textContent")); _ = await js(u, "document.getElementById('llega-no').click(); return 1")
        let pasa = await js(u, "return 'K3RN1:'+JSON.stringify({k3rn:1,fondos:[{...K3RN_FONDOS[3],nombre:'Desde el portapapeles'}]})"); NSPasteboard.general.clearContents(); NSPasteboard.general.setString(pasa, forType: .string); NSWorkspace.shared.open(URL(string: "k3rn://pegar")!); await espera(3)
        ve("abrir desde el Estudio", await js(u, "return document.getElementById('llega-t').textContent").contains("portapapeles") && NSPasteboard.general.string(forType: .string) == nil, await js(u, "return document.getElementById('llega-t').textContent")); _ = await js(u, "document.getElementById('llega-no').click(); return 1")
        _ = await js(u, "document.querySelector('#mios .n').click(); const i=document.querySelector('#mios input'); i.value='Mi calavera'; i.blur(); return 1"); await espera(0.5); ve("renombrar", "\(Config.d["mios"] ?? "")".contains("Mi calavera"))
        _ = await js(u, "document.querySelector('.carta[data-id=donut] .f').click(); document.querySelector('.carta[data-id=eclipse] .f').click(); const b=document.getElementById('buscador'); b.value='calavera'; b.oninput(); return 1"); await espera(0.4); let nb = await js(u, "return [...document.querySelectorAll('#muro .carta')].filter(c=>!c.hidden).length"); ve("buscador", nb == "3", nb); _ = await js(u, "const b=document.getElementById('buscador'); b.value=''; b.oninput(); return 1")
        ve("favoritos", (Config.d["favoritos"] as? [String]) == ["donut", "eclipse"]); Config.poner("cambioDe", 1); Config.poner("cambio", 15); Config.d["cambiado"] = 1.0; await espera(2.5); let ca = "\(Config.fondo(a.fondos[0].pantalla))"; ve("cambio automatico", ca.contains("donut") || ca.contains("eclipse"), await js(u, "return document.getElementById('nombre').value")); Config.poner("cambioDe", 2); Config.poner("cambioGrupo", "Espacio"); a.cambiar(); await espera(1); let te = (Config.fondo(a.fondos[0].pantalla) as? Dic)?["id"] as? String ?? ""; ve("cambio por tema", a.grupos["Espacio"]?.contains(te) == true, te); Config.poner("cambio", 0)
        _ = await js(u, "document.getElementById('exportar').click(); return 1"); await espera(2); let des = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]; ve("exportar", ((try? FileManager.default.contentsOfDirectory(atPath: des.path)) ?? []).contains { $0.hasSuffix(".k3rn") })
        _ = await js(u, "document.getElementById('v-ajustes').click(); return 1"); await espera(0.6); await foto(u, "ajustes"); a.ventana?.performClose(nil); await espera(1.5); ve("cerrar libera la ventana", a.vista == nil)
        a.revisar(); await espera(1); var c0 = await cuadros(f); await espera(5); var c1 = await cuadros(f); ve("anima", c1 - c0 > 40, "\(Double(c1 - c0) / 5) fps, visible \(a.fondos[0].ventana.occlusionState.contains(.visible))"); await foto(f, "fondo"); await pedir("escritorio")
        a.manual = true; a.revisar(); await espera(1); c0 = await cuadros(f); await espera(2); c1 = await cuadros(f); ve("pausa", c1 == c0, "\(c1 - c0) cuadros"); a.manual = false; a.revisar(); await espera(1); c0 = await cuadros(f); await espera(2); c1 = await cuadros(f); ve("retoma", c1 > c0, "\(c1 - c0) cuadros")
        a.mensaje(["t": "ajustes", "a": ["mascotas": ["ids": ["medusa", "trepamuros"], "cant": 2, "tam": 150] as Dic] as Dic]); await espera(2.5); let mm = await js(f, "const m=window.K3RN_MOTOR; return m.masc ? m.masc.ids.join()+' '+m.masc.ids.every(i=>m.listo(i))+' '+(m.lasMascotas().length>0) : 'sin mascota'"); ve("mascota", mm == "@medusa,@trepamuros true true", mm); await foto(f, "mascota"); a.mensaje(["t": "ajustes", "a": ["mascotas": ["ids": [String]()] as Dic] as Dic]); await espera(0.6); ve("sin mascota", await js(f, "return K3RN_MOTOR.masc === null") == "1")
        a.entrarProtector(); await espera(2); await pedir("protector"); ve("protector", a.enProtector && a.fondos[0].ventana.level == .screenSaver); await pedir("raton"); await espera(1); ve("protector cierra con el mouse", !a.enProtector)
        a.abrir(); await espera(3); ve("reabre la ventana", a.lista); try? (r.joined(separator: "\n") + "\n").write(to: carpeta.appendingPathComponent("resultado.txt"), atomically: true, encoding: .utf8); NSApp.terminate(nil) } }
}

@main enum Principal { static let app = App(); static func main() { NSApplication.shared.delegate = app; NSApplication.shared.setActivationPolicy(.accessory); NSApplication.shared.run() } }
