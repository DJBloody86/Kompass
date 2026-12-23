// SpediLotse – Mac-Fenster um die Oberfläche in web/. Keine Netzwerkzugriffe, alle Daten lokal.
import AppKit
import PDFKit
import UniformTypeIdentifiers
import UserNotifications
import Vision
import WebKit

struct Fehler: LocalizedError { let t: String; init(_ t: String) { self.t = t }; var errorDescription: String? { t } }

let fm = FileManager.default
let programm = Bundle.main.infoDictionary?["CFBundleName"] as? String ?? "SpediLotse"   // „SpediLotse“ oder „Haushaltsbuch“
let datenOrdner = ProcessInfo.processInfo.environment["KOMPASS_DATEN"].map { URL(fileURLWithPath: $0) }
    ?? fm.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent(programm)
let ablage = ProcessInfo.processInfo.environment["KOMPASS_ABLAGE"].map { URL(fileURLWithPath: $0) }
    ?? fm.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("SpediLotse-Ablage")
let datei = datenOrdner.appendingPathComponent("daten.json")

/// SpediLotse hieß bis Version 1.4 „Kompass“: vorhandene Eingaben einmalig kopieren, die alten bleiben liegen
func uebernehmen(_ alt: URL, _ neu: URL) throws {
    guard !fm.fileExists(atPath: neu.path), fm.fileExists(atPath: alt.appendingPathComponent("daten.json").path) else { return }
    let zwischen = neu.appendingPathExtension("neu"); try? fm.removeItem(at: zwischen)
    try fm.copyItem(at: alt, to: zwischen); try fm.moveItem(at: zwischen, to: neu)
}
/// Den alten Ablage-Ordner erst beim ersten Zugriff umbenennen (sonst fragt macOS schon beim Start nach „Dokumente“)
func ablageVorbereiten() {
    let alt = ablage.deletingLastPathComponent().appendingPathComponent("Kompass-Ablage")
    if !fm.fileExists(atPath: ablage.path), fm.fileExists(atPath: alt.path) { try? fm.moveItem(at: alt, to: ablage) }
}
func gueltig(_ u: URL) -> String? {
    guard let d = try? Data(contentsOf: u), (try? JSONSerialization.jsonObject(with: d)) is [String: Any] else { return nil }
    return String(data: d, encoding: .utf8)
}
func sicherungen() -> [URL] {
    ((try? fm.contentsOfDirectory(at: datenOrdner, includingPropertiesForKeys: nil)) ?? [])
        .filter { $0.lastPathComponent.hasPrefix("sicherung-") }.sorted { $0.lastPathComponent > $1.lastPathComponent }
}
func laden() throws -> String? {
    if let s = gueltig(datei) { return s }
    let alt = sicherungen()
    if !fm.fileExists(atPath: datei.path) && alt.isEmpty { return nil }
    for u in alt { if let s = gueltig(u) {
        // beschädigte Datei aufheben, statt sie zu überschreiben
        if fm.fileExists(atPath: datei.path) { try fm.moveItem(at: datei, to: datenOrdner.appendingPathComponent("beschaedigt-\(Int(Date().timeIntervalSince1970)).json")) }
        return s
    } }
    throw Fehler("Die Datendatei ist beschädigt.")
}
func sichern(_ s: String) throws {
    guard let d = s.data(using: .utf8), (try? JSONSerialization.jsonObject(with: d)) is [String: Any] else { throw Fehler("Ungültige Daten.") }
    try fm.createDirectory(at: datenOrdner, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
    // eine Sicherung pro Tag, die letzten 14 bleiben
    let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
    let heute = datenOrdner.appendingPathComponent("sicherung-\(f.string(from: Date())).json")
    if !fm.fileExists(atPath: heute.path), gueltig(datei) != nil { try fm.copyItem(at: datei, to: heute); for u in sicherungen().dropFirst(14) { try? fm.removeItem(at: u) } }
    try d.write(to: datei, options: .atomic)
    try fm.setAttributes([.posixPermissions: 0o600], ofItemAtPath: datei.path)
}

/// Enthält eine der ersten Seiten echte Schrift? Bei reinen Scans liefert PDFKit sonst eigenen, ungenauen Text.
func hatSchrift(_ doc: PDFDocument) -> Bool {
    for i in 0..<min(3, doc.pageCount) {
        var d = doc.page(at: i)?.pageRef?.dictionary
        while let x = d {                        // Ressourcen können von übergeordneten Knoten geerbt sein
            var r: CGPDFDictionaryRef?, f: CGPDFDictionaryRef?, o: CGPDFDictionaryRef?
            if CGPDFDictionaryGetDictionary(x, "Resources", &r), let r {
                if CGPDFDictionaryGetDictionary(r, "Font", &f), let f, CGPDFDictionaryGetCount(f) > 0 { return true }
                break
            }
            d = CGPDFDictionaryGetDictionary(x, "Parent", &o) ? o : nil
        }
    }
    return false
}
func pdfText(_ u: URL) throws -> String {
    guard let doc = PDFDocument(url: u) else { throw Fehler("Diese Datei lässt sich nicht als PDF lesen.") }
    if doc.isLocked { throw Fehler("Dieses PDF ist mit einem Passwort geschützt.") }
    let t = hatSchrift(doc) ? doc.string ?? "" : ""
    if t.trimmingCharacters(in: .whitespacesAndNewlines).count >= 40 { return t }
    var aus: [String] = []                       // gescanntes PDF: Texterkennung auf den ersten Seiten
    for i in 0..<min(3, doc.pageCount) {
        guard let s = doc.page(at: i) else { continue }
        let r = s.bounds(for: .mediaBox), z = 2200 / max(r.width, r.height, 1)
        let gedreht = s.rotation % 180 != 0, b = Int((gedreht ? r.height : r.width) * z), h = Int((gedreht ? r.width : r.height) * z)
        guard let c = CGContext(data: nil, width: b, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { continue }
        c.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: b, height: h))
        c.interpolationQuality = .high; c.scaleBy(x: z, y: z); s.draw(with: .mediaBox, to: c)
        guard let bild = c.makeImage() else { continue }
        let q = VNRecognizeTextRequest(); q.recognitionLevel = .accurate; q.recognitionLanguages = ["de-DE", "en-US"]
        try VNImageRequestHandler(cgImage: bild).perform([q])
        aus.append((q.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n"))
    }
    return aus.joined(separator: "\n")
}
/// Banken liefern UTF-8, UTF-16 oder das alte Windows-Format
func csvText(_ u: URL) throws -> String {
    guard let g = try u.resourceValues(forKeys: [.fileSizeKey]).fileSize, g < 20_000_000 else { throw Fehler("Diese Datei ist zu groß.") }
    let d = try Data(contentsOf: u)
    if d.starts(with: [0xFF, 0xFE]) || d.starts(with: [0xFE, 0xFF]) { if let s = String(data: d, encoding: .utf16) { return s } }
    guard !d.prefix(4000).contains(0), let s = String(data: d, encoding: .utf8) ?? String(data: d, encoding: .windowsCP1252) ?? String(data: d, encoding: .isoLatin1) else { throw Fehler("Das ist keine CSV-Datei.") }
    return s
}
func sauber(_ s: String) -> String {
    let x = s.components(separatedBy: CharacterSet(charactersIn: "/\\:\0").union(.controlCharacters)).joined(separator: "-")
    return x.trimmingCharacters(in: CharacterSet(charactersIn: ". "))
}
func ablegen(_ q: URL, name: String, art: String, jahr: String) throws -> String {
    ablageVorbereiten(); let o = sauber(art), j = sauber(jahr), n = sauber(name)
    guard !o.isEmpty, !j.isEmpty, n.lowercased().hasSuffix(".pdf") else { throw Fehler("Ungültiger Name.") }
    let ziel = ablage.appendingPathComponent(o).appendingPathComponent(j)
    try fm.createDirectory(at: ziel, withIntermediateDirectories: true)
    let stamm = (n as NSString).deletingPathExtension; var u = ziel.appendingPathComponent(n), i = 2
    while fm.fileExists(atPath: u.path) { u = ziel.appendingPathComponent("\(stamm) (\(i)).pdf"); i += 1 }
    try fm.copyItem(at: q, to: u)
    return "\(o)/\(j)/\(u.lastPathComponent)"
}
func inAblage(_ rel: String) throws -> URL {
    ablageVorbereiten(); let u = ablage.appendingPathComponent(rel).standardizedFileURL.resolvingSymlinksInPath(), a = ablage.standardizedFileURL.resolvingSymlinksInPath()
    guard u.path.hasPrefix(a.path + "/"), u.pathExtension.lowercased() == "pdf" else { throw Fehler("Ungültiger Pfad.") }
    guard fm.fileExists(atPath: u.path) else { throw Fehler("Die Datei liegt nicht mehr in der Ablage.") }
    return u
}

/// Geschäftsbrief: Absender, Empfänger, Datum, Betreff, Text (A4)
func briefText(_ t: (String) -> String) -> NSAttributedString {
    let aus = NSMutableAttributedString(), f = NSFont(name: "Helvetica", size: 11) ?? .systemFont(ofSize: 11), fett = NSFont(name: "Helvetica-Bold", size: 11) ?? .boldSystemFont(ofSize: 11)
    func dazu(_ s: String, _ font: NSFont, _ nach: CGFloat, _ lage: NSTextAlignment = .left) {
        let p = NSMutableParagraphStyle(); p.alignment = lage; p.lineSpacing = 2; p.paragraphSpacing = 0
        aus.append(NSAttributedString(string: s + "\n", attributes: [.font: font, .paragraphStyle: p, .foregroundColor: NSColor.black]))
        let q = NSMutableParagraphStyle(); q.minimumLineHeight = nach; q.maximumLineHeight = nach
        if nach > 0 { aus.append(NSAttributedString(string: "\n", attributes: [.font: NSFont.systemFont(ofSize: 1), .paragraphStyle: q])) }
    }
    dazu(t("von"), f, 30); dazu(t("an"), f, 24); dazu(t("datum"), f, 20, .right); dazu(t("betreff"), fett, 14)
    let p = NSMutableParagraphStyle(); p.lineSpacing = 2
    aus.append(NSAttributedString(string: t("text"), attributes: [.font: f, .paragraphStyle: p, .foregroundColor: NSColor.black]))
    return aus
}
/// Lebenslauf: links Zeitraum, rechts Inhalt (Einzug statt Tabelle, damit Word und PDF gleich aussehen)
func lebenslaufText(_ d: [String: Any]) -> NSAttributedString {
    let aus = NSMutableAttributedString(), spalte: CGFloat = 128
    func schrift(_ g: CGFloat, _ fett: Bool = false) -> NSFont { NSFont(name: fett ? "Helvetica-Bold" : "Helvetica", size: g) ?? (fett ? .boldSystemFont(ofSize: g) : .systemFont(ofSize: g)) }
    func dazu(_ s: String, _ f: NSFont, vor: CGFloat = 0, nach: CGFloat = 0, einzug: Bool = false, haengend: Bool = false, farbe: NSColor = .black) {
        let p = NSMutableParagraphStyle(); p.lineSpacing = 1.5; p.paragraphSpacingBefore = vor; p.paragraphSpacing = nach
        p.headIndent = einzug || haengend ? spalte : 0; p.firstLineHeadIndent = einzug ? spalte : 0; p.tabStops = [NSTextTab(textAlignment: .left, location: spalte)]
        aus.append(NSAttributedString(string: s + "\n", attributes: [.font: f, .paragraphStyle: p, .foregroundColor: farbe]))
    }
    let t = { (k: String) in d[k] as? String ?? "" }, blau = NSColor(red: 0.06, green: 0.36, blue: 0.34, alpha: 1)
    dazu("Lebenslauf", schrift(11), farbe: .darkGray); dazu(t("name"), schrift(20, true), nach: 3); dazu(t("kontakt"), schrift(9.5), nach: 4, farbe: .darkGray)
    for x in d["teile"] as? [[String: Any]] ?? [] {
        dazu(x["titel"] as? String ?? "", schrift(12.5, true), vor: 13, nach: 5, farbe: blau)
        for z in x["zeilen"] as? [[String]] ?? [] where z.count == 3 {
            var rest = z[2].components(separatedBy: "\n").filter { !$0.isEmpty }
            let erste = z[1].isEmpty ? (rest.isEmpty ? "" : rest.removeFirst()) : z[1]
            let von = aus.length; dazu(z[0] + "\t" + erste, schrift(10.5), nach: rest.isEmpty ? 5 : 0, haengend: true)
            if !z[1].isEmpty { aus.addAttribute(.font, value: schrift(10.5, true), range: NSRange(location: von + (z[0] as NSString).length + 1, length: (erste as NSString).length)) }
            for (i, r) in rest.enumerated() { dazu(r, schrift(10.5), nach: i == rest.count - 1 ? 7 : 0, einzug: true) }
        }
    }
    dazu(t("schluss"), schrift(10.5), vor: 22)
    return aus
}
func briefSchreiben(_ s: NSAttributedString, _ art: String, _ u: URL) throws {
    let g = NSSize(width: 595.3, height: 841.9), r: CGFloat = 70.9          // A4, 2,5 cm Rand
    if art == "docx" {
        let d = try s.data(from: NSRange(location: 0, length: s.length), documentAttributes: [.documentType: NSAttributedString.DocumentType.officeOpenXML, .paperSize: NSValue(size: g), .leftMargin: r, .rightMargin: r, .topMargin: r, .bottomMargin: r])
        return try d.write(to: u, options: .atomic)
    }
    let i = NSPrintInfo(dictionary: [.jobDisposition: NSPrintInfo.JobDisposition.save, .jobSavingURL: u])
    i.paperSize = g; i.leftMargin = r; i.rightMargin = r; i.topMargin = r; i.bottomMargin = r; i.horizontalPagination = .fit; i.verticalPagination = .automatic; i.isVerticallyCentered = false
    let v = NSTextView(frame: NSRect(x: 0, y: 0, width: g.width - 2 * r, height: 10)); v.appearance = NSAppearance(named: .aqua); v.textContainerInset = .zero; v.textContainer?.lineFragmentPadding = 0
    v.textStorage?.setAttributedString(s); v.layoutManager?.ensureLayout(for: v.textContainer!); v.sizeToFit()
    let o = NSPrintOperation(view: v, printInfo: i); o.showsPrintPanel = false; o.showsProgressPanel = false
    guard o.run() else { throw Fehler("Das PDF ließ sich nicht erstellen.") }
}

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKNavigationDelegate, UNUserNotificationCenterDelegate {
    var fenster: NSWindow!, web: WKWebView!, gewaehlt = Set<String>()

    func applicationDidFinishLaunching(_ n: Notification) {
        let c = WKWebViewConfiguration(); c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "kompass")
        web = WKWebView(frame: .zero, configuration: c); web.navigationDelegate = self
        fenster = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1120, height: 780), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        fenster.title = programm; fenster.minSize = NSSize(width: 760, height: 520); fenster.contentView = web; fenster.isReleasedWhenClosed = false
        fenster.center(); fenster.setFrameAutosaveName(programm); fenster.makeKeyAndOrderFront(nil)
        let o = Bundle.main.resourceURL!.appendingPathComponent("web")
        web.loadFileURL(o.appendingPathComponent("index.html"), allowingReadAccessTo: o)
        if Bundle.main.bundleIdentifier != nil { UNUserNotificationCenter.current().delegate = self }
        NSApp.activate(ignoringOtherApps: true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { true }
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(a.request.url?.isFileURL == true ? .allow : .cancel)
    }
    func userNotificationCenter(_ c: UNUserNotificationCenter, willPresent n: UNNotification, withCompletionHandler h: @escaping (UNNotificationPresentationOptions) -> Void) { h([.banner, .sound]) }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler antwort: @escaping (Any?, String?) -> Void) {
        guard let b = m.body as? [String: Any], let a = b["a"] as? String else { return antwort(nil, "Ungültige Anfrage.") }
        let text = { (k: String) in b[k] as? String ?? "" }
        do {
            switch a {
            case "laden": antwort(try laden() ?? NSNull(), nil)
            case "sichern": try sichern(text("daten")); antwort(true, nil)
            case "pdfWaehlen":
                let p = NSOpenPanel(); p.allowedContentTypes = [.pdf]; p.prompt = "Auswählen"
                p.beginSheetModal(for: fenster) { r in
                    guard r == .OK, let x = p.url else { return antwort(NSNull(), nil) }
                    self.gewaehlt.insert(x.path); antwort(x.path, nil)
                }
            case "csvWaehlen":
                let p = NSOpenPanel(); p.allowedContentTypes = [.commaSeparatedText, .tabSeparatedText, .plainText]; p.prompt = "Auswählen"; p.message = "Welche Umsatz-Datei deiner Bank soll eingelesen werden?"
                p.beginSheetModal(for: fenster) { r in
                    guard r == .OK, let x = p.url else { return antwort(NSNull(), nil) }
                    do { antwort(["name": x.lastPathComponent, "text": try csvText(x)], nil) } catch { antwort(nil, error.localizedDescription) }
                }
            case "pdfText":
                guard gewaehlt.contains(text("pfad")) else { throw Fehler("Bitte die Datei neu auswählen.") }
                let x = URL(fileURLWithPath: text("pfad"))
                DispatchQueue.global(qos: .userInitiated).async {
                    let e = Result { try pdfText(x) }
                    DispatchQueue.main.async { switch e { case .success(let t): antwort(t, nil); case .failure(let f): antwort(nil, f.localizedDescription) } }
                }
            case "ablegen":
                guard gewaehlt.contains(text("pfad")) else { throw Fehler("Bitte die Datei neu auswählen.") }
                antwort(try ablegen(URL(fileURLWithPath: text("pfad")), name: text("name"), art: text("art"), jahr: text("jahr")), nil)
            case "oeffnen": NSWorkspace.shared.open(try inAblage(text("pfad"))); antwort(true, nil)
            case "kopieren": NSPasteboard.general.clearContents(); NSPasteboard.general.setString(text("text"), forType: .string); antwort(true, nil)
            case "brief", "lebenslauf":
                let art = text("art") == "docx" ? "docx" : "pdf", s = a == "brief" ? briefText(text) : lebenslaufText(b["daten"] as? [String: Any] ?? [:]), p = NSSavePanel()
                p.allowedContentTypes = [UTType(filenameExtension: art) ?? .data]; p.nameFieldStringValue = sauber(text("datei")) + "." + art
                p.beginSheetModal(for: fenster) { r in
                    guard r == .OK, let u = p.url else { return antwort(false, nil) }
                    do { try briefSchreiben(s, art, u); antwort(true, nil) } catch { antwort(nil, error.localizedDescription) }
                }
            case "erinnern": erinnern(b["liste"] as? [[String: Any]] ?? [], antwort)
            default: throw Fehler("Unbekannte Anfrage.")
            }
        } catch { antwort(nil, error.localizedDescription) }
    }

    func erinnern(_ liste: [[String: Any]], _ antwort: @escaping (Any?, String?) -> Void) {
        let c = UNUserNotificationCenter.current()
        c.requestAuthorization(options: [.alert, .sound]) { ok, _ in
            guard ok else { return DispatchQueue.main.async { antwort(nil, "Mitteilungen sind für \(programm) nicht erlaubt (Systemeinstellungen › Mitteilungen).") } }
            c.removeAllPendingNotificationRequests(); var n = 0
            for x in liste {
                for t in x["tage"] as? [String] ?? [] {
                    let z = t.split(separator: "-").compactMap { Int($0) }; guard z.count == 3 else { continue }
                    let w = DateComponents(year: z[0], month: z[1], day: z[2], hour: 9)
                    guard let d = Calendar.current.date(from: w), d > Date() else { continue }
                    let i = UNMutableNotificationContent(); i.title = x["titel"] as? String ?? "Frist"; i.body = x["text"] as? String ?? ""; i.sound = .default
                    c.add(UNNotificationRequest(identifier: UUID().uuidString, content: i, trigger: UNCalendarNotificationTrigger(dateMatching: w, repeats: false))); n += 1
                }
            }
            DispatchQueue.main.async { antwort("Eingeschaltet, \(n) Mitteilungen geplant (3 Tage vorher und am Tag selbst, 9 Uhr).", nil) }
        }
    }
}

func menue() -> NSMenu {
    let m = NSMenu()
    func unter(_ t: String, _ e: [(String, Selector, String)]) {
        let i = NSMenuItem(), s = NSMenu(title: t); e.forEach { s.addItem(withTitle: $0.0, action: $0.1, keyEquivalent: $0.2) }; i.submenu = s; m.addItem(i)
    }
    unter(programm, [("Über \(programm)", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), ("\(programm) ausblenden", #selector(NSApplication.hide(_:)), "h"), ("\(programm) beenden", #selector(NSApplication.terminate(_:)), "q")])
    unter("Bearbeiten", [("Widerrufen", Selector(("undo:")), "z"), ("Wiederholen", Selector(("redo:")), "Z"), ("Ausschneiden", #selector(NSText.cut(_:)), "x"), ("Kopieren", #selector(NSText.copy(_:)), "c"), ("Einsetzen", #selector(NSText.paste(_:)), "v"), ("Alles auswählen", #selector(NSText.selectAll(_:)), "a")])
    unter("Fenster", [("Schließen", #selector(NSWindow.performClose(_:)), "w"), ("Im Dock ablegen", #selector(NSWindow.performMiniaturize(_:)), "m")])
    return m
}

func pruefe(_ ok: Bool, _ zeile: Int = #line) throws { if !ok { throw Fehler("Selbsttest, Zeile \(zeile)") } }

// Selbsttest ohne Fenster: SpediLotse --selbsttest <pdf>  (nur mit eigenen Testordnern)
if CommandLine.arguments.count == 3, CommandLine.arguments[1] == "--selbsttest" {
    precondition(ProcessInfo.processInfo.environment["KOMPASS_DATEN"] != nil && ProcessInfo.processInfo.environment["KOMPASS_ABLAGE"] != nil)
    do {
        let q = URL(fileURLWithPath: CommandLine.arguments[2])
        try pruefe(try laden() == nil); try sichern("{\"a\":1}"); try sichern("{\"a\":2}"); try pruefe(try laden() == "{\"a\":2}")
        try pruefe((try? sichern("kaputt")) == nil)
        try "defekt".write(to: datei, atomically: true, encoding: .utf8); try pruefe(try laden() == "{\"a\":1}")
        let r1 = try ablegen(q, name: "2026-12-03 Test Rechnung.pdf", art: "Rechnung", jahr: "2026"), r2 = try ablegen(q, name: "2026-12-03 Test Rechnung.pdf", art: "Rechnung", jahr: "2026")
        try pruefe(r1 != r2 && fm.fileExists(atPath: q.path)); _ = try inAblage(r1); try pruefe((try? inAblage("../../etc/hosts")) == nil)
        let bt = ["von": "Max Muster\nTestallee 5\n12345 Musterstadt\n0123 456789", "an": "Muster Spedition GmbH\nHafenweg 1\n12345 Musterstadt", "datum": "Musterstadt, 22. Dezember 2026", "betreff": "Bewerbung um einen Praktikumsplatz vom 13. März 2028 bis zum 13. Oktober 2028", "text": (try? String(contentsOf: datenOrdner.deletingLastPathComponent().appendingPathComponent("brief.txt"), encoding: .utf8)) ?? "Text"]
        for a in ["pdf", "docx"] { try briefSchreiben(briefText { bt[$0] ?? "" }, a, datenOrdner.appendingPathComponent("brief." + a)) }
        let ll: [String: Any] = ["name": "Max Muster", "kontakt": "Testallee 5  |  12345 Musterstadt  |  0123 456789", "schluss": "Musterstadt, 23.12.2026", "teile": [["titel": "Persönliche Daten", "zeilen": [["Geboren", "", "01.02.1990 in Musterstadt"], ["Staatsangehörigkeit", "", "deutsch"]]], ["titel": "Berufserfahrung", "zeilen": [["09/2019 – 05/2024", "Fachkraft für Lagerlogistik in einem sehr großen Unternehmen mit langem Namen", "Muster GmbH, Musterstadt\n– Wareneingang\n– Kommissionierung"], ["seit 06/2024", "Fahrer", ""]]]]]
        for a in ["pdf", "docx"] { try briefSchreiben(lebenslaufText(ll), a, datenOrdner.appendingPathComponent("lebenslauf." + a)) }
        try pruefe(try pdfText(datenOrdner.appendingPathComponent("lebenslauf.pdf")).contains("Kommissionierung"))
        let u1 = datenOrdner.appendingPathComponent("umzug/Kompass"), u2 = datenOrdner.appendingPathComponent("umzug/SpediLotse"); try uebernehmen(u1, u2); try pruefe(!fm.fileExists(atPath: u2.path))
        try fm.createDirectory(at: u1, withIntermediateDirectories: true); try "{}".write(to: u1.appendingPathComponent("daten.json"), atomically: true, encoding: .utf8); try uebernehmen(u1, u2)
        try pruefe(gueltig(u2.appendingPathComponent("daten.json")) == "{}" && fm.fileExists(atPath: u1.path)); try "{\"a\":9}".write(to: u2.appendingPathComponent("daten.json"), atomically: true, encoding: .utf8); try uebernehmen(u1, u2); try pruefe(gueltig(u2.appendingPathComponent("daten.json")) == "{\"a\":9}")
        let c = datenOrdner.appendingPathComponent("test.csv")
        for k in [String.Encoding.utf8, .windowsCP1252, .utf16] { try "Empfänger;Betrag €".data(using: k)!.write(to: c); try pruefe(try csvText(c) == "Empfänger;Betrag €") }
        try Data([0x50, 0x4B, 0, 1, 2]).write(to: c); try pruefe((try? csvText(c)) == nil)
        print("Selbsttest ok\n" + (try pdfText(q)))
    } catch { print("Fehler:", error.localizedDescription); exit(1) }
    exit(0)
}

if programm == "SpediLotse", ProcessInfo.processInfo.environment["KOMPASS_DATEN"] == nil {
    do { try uebernehmen(datenOrdner.deletingLastPathComponent().appendingPathComponent("Kompass"), datenOrdner) }
    catch { let a = NSAlert(); a.messageText = "Deine Eingaben aus Kompass ließen sich nicht übernehmen."; a.informativeText = "Es wurde nichts verändert. Bitte öffne SpediLotse später noch einmal.\n\n" + error.localizedDescription; a.runModal(); exit(1) }
}
let app = NSApplication.shared, delegat = App()
app.delegate = delegat; app.setActivationPolicy(.regular); app.mainMenu = menue(); app.run()
