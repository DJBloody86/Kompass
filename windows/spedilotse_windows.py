"""SpediLotse für Windows – Fenster um die Oberfläche in web/. Alle Daten bleiben auf diesem PC.

Gegenstück zu main.swift (Mac): gleiche Anfragen, gleiches Datenformat (daten.json).
Selbsttest ohne Fenster:  SpediLotse.exe --selbsttest <Ergebnisdatei>
Fenstertest:              SpediLotse.exe --fenstertest <Ergebnisdatei>
Beide Tests nur mit eigenen Ordnern in KOMPASS_DATEN und KOMPASS_ABLAGE.
"""
import json
import os
import re
import shutil
import sys
import threading
import time
import traceback
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

WIN = sys.platform == "win32"
WURZEL = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parents[1]))
NAME = "SpediLotse"


VERSION = (WURZEL / "VERSION").read_text().strip()
UPDATE = os.environ.get("KOMPASS_UPDATE") or "https://github.com/DJBloody86/SpediLotse/releases/latest/download"   # Umgebung nur für Tests


class Fehler(Exception):
    pass


def dokumente():
    """Der echte Dokumente-Ordner, auch wenn er z. B. in OneDrive liegt."""
    if WIN:
        import ctypes
        puffer = ctypes.create_unicode_buffer(260)
        if ctypes.windll.shell32.SHGetFolderPathW(None, 5, None, 0, puffer) == 0 and puffer.value:
            return Path(puffer.value)
    return Path.home() / "Documents"


DATEN = Path(os.environ.get("KOMPASS_DATEN") or Path(os.environ.get("APPDATA") or Path.home() / ".config") / NAME)
ABLAGE = Path(os.environ.get("KOMPASS_ABLAGE") or dokumente() / "SpediLotse-Ablage")
DATEI = DATEN / "daten.json"


# ---------- Daten ----------
def uebernehmen(alt, neu):
    """SpediLotse hieß bis Version 1.4 „Kompass“: vorhandene Eingaben einmalig kopieren, die alten bleiben liegen."""
    if neu.exists() or not (alt / "daten.json").exists():
        return
    zwischen = neu.with_name(neu.name + ".neu")
    shutil.rmtree(zwischen, ignore_errors=True)
    shutil.copytree(alt, zwischen)
    zwischen.rename(neu)


def ablage_vorbereiten():
    alt = ABLAGE.with_name("Kompass-Ablage")
    if not ABLAGE.exists() and alt.exists():
        try:
            alt.rename(ABLAGE)
        except OSError:
            pass


def gueltig(p):
    try:
        text = p.read_text(encoding="utf-8")
        return text if isinstance(json.loads(text), dict) else None
    except (OSError, ValueError):
        return None


def sicherungen():
    return sorted(DATEN.glob("sicherung-*.json"), reverse=True)


def laden():
    text = gueltig(DATEI)
    if text is not None:
        return text
    alt = sicherungen()
    if not DATEI.exists() and not alt:
        return None
    for p in alt:
        text = gueltig(p)
        if text is not None:
            if DATEI.exists():                   # beschädigte Datei aufheben, statt sie zu überschreiben
                DATEI.rename(DATEN / f"beschaedigt-{int(time.time())}.json")
            return text
    raise Fehler("Die Datendatei ist beschädigt.")


def sichern(text):
    try:
        ok = isinstance(json.loads(text), dict)
    except ValueError:
        ok = False
    if not ok:
        raise Fehler("Ungültige Daten.")
    DATEN.mkdir(parents=True, exist_ok=True)
    heute = DATEN / f"sicherung-{date.today().isoformat()}.json"      # eine Sicherung pro Tag, die letzten 14 bleiben
    if not heute.exists() and gueltig(DATEI) is not None:
        shutil.copy2(DATEI, heute)
        for p in sicherungen()[14:]:
            p.unlink(missing_ok=True)
    neu = DATEN / "daten.json.neu"
    with open(neu, "w", encoding="utf-8", newline="") as f:
        f.write(text)
        f.flush()
        os.fsync(f.fileno())
    for i in range(20):
        try:
            return os.replace(neu, DATEI)
        except PermissionError:                  # z. B. gerade vom Virenscanner geöffnet
            if i == 19:
                raise
            time.sleep(0.1)


# ---------- Dokumente ----------
def pdf_text(p):
    from pypdf import PdfReader
    try:
        r = PdfReader(str(p))
        if r.is_encrypted and not r.decrypt(""):
            raise Fehler("Dieses PDF ist mit einem Passwort geschützt.")
        return "\n".join(s.extract_text() or "" for s in r.pages[:20])
    except Fehler:
        raise
    except Exception:
        raise Fehler("Diese Datei lässt sich nicht als PDF lesen.")


def sauber(s):
    s = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "-", str(s)).strip(". ")
    return "_" + s if re.match(r"(?i)(con|prn|aux|nul|com\d|lpt\d)(\.|$)", s) else s


def ablegen(quelle, name, art, jahr):
    ablage_vorbereiten()
    o, j, n = sauber(art), sauber(jahr), sauber(name)
    if not o or not j or not n.lower().endswith(".pdf"):
        raise Fehler("Ungültiger Name.")
    ziel = ABLAGE / o / j
    ziel.mkdir(parents=True, exist_ok=True)
    p, i = ziel / n, 2
    while p.exists():
        p, i = ziel / f"{n[:-4]} ({i}).pdf", i + 1
    shutil.copyfile(quelle, p)
    return f"{o}/{j}/{p.name}"


def in_ablage(rel):
    ablage_vorbereiten()
    p, a = (ABLAGE / rel).resolve(), ABLAGE.resolve()
    if a not in p.parents or p.suffix.lower() != ".pdf":
        raise Fehler("Ungültiger Pfad.")
    if not p.exists():
        raise Fehler("Die Datei liegt nicht mehr in der Ablage.")
    return p


# ---------- Anschreiben und Lebenslauf ----------
GRUEN, GRAU = (15, 92, 87), (85, 85, 85)


def zeilen_teilen(z):
    """[Zeitraum, fett, Rest] → Zeitraum, erste Zeile, ist sie fett?, weitere Zeilen (wie auf dem Mac)"""
    rest = [x for x in z[2].split("\n") if x]
    return z[0], z[1] or (rest.pop(0) if rest else ""), bool(z[1]), rest


def docx_neu():
    from docx import Document
    from docx.oxml.ns import qn
    from docx.shared import Pt
    d = Document()
    s = d.sections[0]
    s.page_width, s.page_height = Pt(595.3), Pt(841.9)
    s.left_margin = s.right_margin = s.top_margin = s.bottom_margin = Pt(70.9)
    st = d.styles["Normal"]
    st.font.name, st.font.size = "Arial", Pt(11)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Arial")
    st.paragraph_format.space_after = Pt(0)
    st.paragraph_format.line_spacing = 1.1
    return d


def docx_absatz(d, text, groesse=11, fett=False, vor=0, nach=0, farbe=None, rechts=False):
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.shared import Pt, RGBColor
    p = d.add_paragraph()
    r = p.add_run(text)
    r.font.size, r.bold = Pt(groesse), fett
    if farbe:
        r.font.color.rgb = RGBColor(*farbe)
    p.paragraph_format.space_before, p.paragraph_format.space_after = Pt(vor), Pt(nach)
    if rechts:
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    return p


def brief_docx(b, ziel):
    d = docx_neu()
    docx_absatz(d, b["von"], nach=30)
    docx_absatz(d, b["an"], nach=24)
    docx_absatz(d, b["datum"], nach=20, rechts=True)
    docx_absatz(d, b["betreff"], fett=True, nach=14)
    for z in b["text"].split("\n"):
        docx_absatz(d, z)
    d.save(str(ziel))


def lebenslauf_docx(b, ziel):
    from docx.shared import Pt
    d = docx_neu()
    docx_absatz(d, "Lebenslauf", farbe=GRAU)
    docx_absatz(d, b.get("name", ""), 20, True, nach=3)
    docx_absatz(d, b.get("kontakt", ""), 9.5, nach=4, farbe=GRAU)
    for t in b.get("teile", []):
        docx_absatz(d, t["titel"], 12.5, True, vor=13, nach=5, farbe=GRUEN).paragraph_format.keep_with_next = True
        for z in t["zeilen"]:
            zeit, erste, fett, rest = zeilen_teilen(z)
            p = docx_absatz(d, zeit + "\t", 10.5, nach=0 if rest else 5)
            r = p.add_run(erste)
            r.font.size, r.bold = Pt(10.5), fett
            p.paragraph_format.left_indent, p.paragraph_format.first_line_indent = Pt(128), Pt(-128)
            p.paragraph_format.tab_stops.add_tab_stop(Pt(128))
            p.paragraph_format.keep_with_next = bool(rest)
            for i, x in enumerate(rest):
                q = docx_absatz(d, x, 10.5, nach=7 if i == len(rest) - 1 else 0).paragraph_format
                q.left_indent, q.keep_with_next = Pt(128), i < len(rest) - 1
    docx_absatz(d, b.get("schluss", ""), 10.5, vor=22)
    d.save(str(ziel))


def pdf_neu():
    from fpdf import FPDF
    p = FPDF(unit="pt", format=(595.3, 841.9))
    p.set_margins(70.9, 70.9, 70.9)
    p.set_auto_page_break(True, 70.9)
    p.c_margin = 0
    schriften = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts" if WIN else Path("/System/Library/Fonts/Supplemental")
    # Arial einbetten: kann auch Namen wie „Şahin“ oder „Kowalczyk-Łuć“
    p.add_font("A", "", str(schriften / ("arial.ttf" if WIN else "Arial.ttf")))
    p.add_font("A", "B", str(schriften / ("arialbd.ttf" if WIN else "Arial Bold.ttf")))
    p.add_page()
    return p


def pdf_absatz(p, text, groesse=11, fett=False, vor=0, nach=0, farbe=(0, 0, 0), rechts=False, einzug=0):
    if vor:
        p.ln(vor)
    p.set_font("A", "B" if fett else "", groesse)
    p.set_text_color(*farbe)
    p.set_x(p.l_margin + einzug)
    p.multi_cell(0, groesse * 1.35, text, align="R" if rechts else "L", new_x="LMARGIN", new_y="NEXT")
    if nach:
        p.ln(nach)


def brief_pdf(b, ziel):
    p = pdf_neu()
    pdf_absatz(p, b["von"], nach=30)
    pdf_absatz(p, b["an"], nach=24)
    pdf_absatz(p, b["datum"], nach=20, rechts=True)
    pdf_absatz(p, b["betreff"], fett=True, nach=14)
    pdf_absatz(p, b["text"])
    p.output(str(ziel))


def lebenslauf_pdf(b, ziel):
    p = pdf_neu()
    pdf_absatz(p, "Lebenslauf", farbe=GRAU)
    pdf_absatz(p, b.get("name", ""), 20, True, nach=3)
    pdf_absatz(p, b.get("kontakt", ""), 9.5, nach=4, farbe=GRAU)
    for t in b.get("teile", []):
        if p.will_page_break(60):
            p.add_page()
        pdf_absatz(p, t["titel"], 12.5, True, vor=13, nach=5, farbe=GRUEN)
        for z in t["zeilen"]:
            zeit, erste, fett, rest = zeilen_teilen(z)
            if p.will_page_break(min(15 * (1 + len(rest)), 400)):       # eine Station nicht auf zwei Seiten verteilen
                p.add_page()
            y = p.get_y()
            pdf_absatz(p, zeit, 10.5)
            unten = p.get_y()
            p.set_y(y)
            pdf_absatz(p, erste, 10.5, fett, einzug=128)
            p.set_y(max(unten, p.get_y()))
            for x in rest:
                pdf_absatz(p, x, 10.5, einzug=128)
            p.ln(7 if rest else 5)
    pdf_absatz(p, b.get("schluss", ""), 10.5, vor=22)
    p.output(str(ziel))


def schreiben(was, art, b, ziel):
    {("brief", "docx"): brief_docx, ("brief", "pdf"): brief_pdf,
     ("lebenslauf", "docx"): lebenslauf_docx, ("lebenslauf", "pdf"): lebenslauf_pdf}[was, art](b, ziel)


# ---------- Fristen als Kalenderdatei ----------
def kalender(liste):
    """Termine mit Erinnerung (3 Tage vorher und am Tag selbst, 9 Uhr) für Outlook oder den Windows-Kalender"""
    import hashlib
    sauber_ = lambda s: str(s).replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")
    jetzt = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    aus = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SpediLotse//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"]
    for x in liste:
        tag = date.fromisoformat(x["tage"][-1])
        uid = hashlib.sha256(f"{x['titel']}|{tag}".encode()).hexdigest()[:24]       # gleiche Frist = gleicher Termin
        aus += ["BEGIN:VEVENT", f"UID:{uid}@kompass", f"DTSTAMP:{jetzt}", f"DTSTART;VALUE=DATE:{tag:%Y%m%d}",
                f"DTEND;VALUE=DATE:{tag + timedelta(days=1):%Y%m%d}", f"SUMMARY:{sauber_(x['titel'])}",
                f"DESCRIPTION:{sauber_(x.get('text', ''))}", "TRANSP:TRANSPARENT"]
        for vor in ("-P2DT15H", "PT9H"):
            aus += ["BEGIN:VALARM", "ACTION:DISPLAY", f"DESCRIPTION:{sauber_(x['titel'])}", f"TRIGGER:{vor}", "END:VALARM"]
        aus.append("END:VEVENT")
    aus.append("END:VCALENDAR")

    def falten(z):                               # höchstens 75 Bytes je Zeile
        teile, akt = [], ""
        for c in z:
            if len((akt + c).encode()) > 73:
                teile.append(akt)
                akt = ""
            akt += c
        return "\r\n ".join(teile + [akt])
    return "\r\n".join(map(falten, aus)) + "\r\n"


# ---------- Updates ----------
def neuer(a, b):
    zahlen = lambda v: tuple(int(x) for x in v.split(".")) + (0,) * (4 - len(v.split(".")))
    return zahlen(a) > zahlen(b)


def hole(name, ziel=None):
    """Lädt eine Datei der Download-Seite, in den Speicher oder nach ziel. Liefert Inhalt oder Prüfsumme."""
    import hashlib
    import ssl
    import urllib.request
    import certifi
    ctx = ssl.create_default_context()           # Zertifikate von Windows (z. B. Schulnetz) und die mitgelieferten
    ctx.load_verify_locations(certifi.where())
    try:
        with urllib.request.urlopen(urllib.request.Request(f"{UPDATE}/{name}", headers={"User-Agent": "SpediLotse", "Cache-Control": "no-cache"}), timeout=60, context=ctx) as r:
            if ziel is None:
                return r.read(1_000_000)
            h = hashlib.sha256()
            with open(ziel, "wb") as f:
                while teil := r.read(256 * 1024):
                    f.write(teil)
                    h.update(teil)
            return h.hexdigest()
    except PermissionError:
        raise Fehler("In diesem Ordner darf SpediLotse nichts speichern. Leg SpediLotse.exe zum Beispiel auf den Desktop und starte es dort.")
    except OSError:                              # auch URLError und Zeitüberschreitung
        raise Fehler("Keine Verbindung zur Download-Seite. Bitte später noch einmal versuchen.")


def update_suchen():
    try:
        j = json.loads(hole("version.json"))
        if not re.fullmatch(r"\d+(\.\d+){1,3}", j["version"]):
            raise ValueError
    except (ValueError, KeyError, TypeError):
        raise Fehler("Die Angaben zur neuen Version sind nicht lesbar.")
    return j if neuer(j["version"], VERSION) else None


def update_einspielen():
    """Neue EXE laden und prüfen. Ein kleines Skript tauscht sie nach dem Beenden aus und startet neu."""
    import subprocess
    import tempfile
    if not (WIN and getattr(sys, "frozen", False)):
        raise Fehler("Das geht nur im fertigen Programm.")
    j = update_suchen()
    if not j:
        raise Fehler("Du hast schon die neueste Version.")
    exe = Path(sys.executable)
    neu = exe.with_name(exe.stem + ".neu.exe")
    if hole("SpediLotse.exe", neu) != j.get("windows"):
        neu.unlink(missing_ok=True)
        raise Fehler("Das Update ist nicht vollständig angekommen. Bitte noch einmal versuchen.")
    bat = Path(tempfile.mkdtemp(prefix="spedilotse-")) / "update.cmd"
    # Pfade über die Umgebung, damit Umlaute im Benutzernamen kein Problem sind
    bat.write_text("@echo off\r\nset n=0\r\n:warte\r\nset /a n+=1\r\nif %n% gtr 90 goto ende\r\nping -n 2 127.0.0.1 >nul\r\n"
                   'move /y "%SL_NEU%" "%SL_EXE%" >nul 2>&1 || goto warte\r\n:ende\r\nset SL_NEU=\r\nstart "" "%SL_EXE%"\r\ndel "%~f0"\r\n', encoding="ascii", newline="")
    subprocess.Popen(["cmd", "/c", str(bat)], creationflags=0x08000000, close_fds=True, cwd=str(bat.parent),
                     env={**os.environ, "SL_NEU": str(neu), "SL_EXE": str(exe), "PYINSTALLER_RESET_ENVIRONMENT": "1"})


# ---------- Verbindung zur Oberfläche ----------
def oeffnen(p):
    if WIN:
        os.startfile(str(p))


def kopieren(text):
    import subprocess
    if WIN:
        subprocess.run(["clip"], input=text.encode("utf-16"), check=True, creationflags=0x08000000)
    else:
        subprocess.run(["pbcopy"], input=text.encode(), check=True)


class Bruecke:
    def __init__(self):
        self._fenster, self._gewaehlt = None, set()

    def _speichern(self, name, art, beschreibung):
        import webview
        r = self._fenster.create_file_dialog(webview.FileDialog.SAVE, directory=str(dokumente()), save_filename=f"{sauber(name)}.{art}", file_types=(f"{beschreibung} (*.{art})",))
        if not r:
            return None
        p = Path(r if isinstance(r, str) else r[0])
        return p if p.suffix.lower() == "." + art else p.with_name(p.name + "." + art)

    def _quelle(self, b):
        if b.get("pfad") not in self._gewaehlt:
            raise Fehler("Bitte die Datei neu auswählen.")
        return Path(b["pfad"])

    def _tu(self, b):
        a = b.get("a")
        if a == "laden":
            return laden()
        if a == "sichern":
            sichern(b["daten"])
            return True
        if a == "pdfWaehlen":
            import webview
            r = self._fenster.create_file_dialog(webview.FileDialog.OPEN, directory=str(dokumente()), file_types=("PDF Dateien (*.pdf)",))
            if not r:
                return None
            self._gewaehlt.add(r[0])
            return r[0]
        if a == "pdfText":
            return pdf_text(self._quelle(b))
        if a == "ablegen":
            return ablegen(self._quelle(b), b["name"], b["art"], b["jahr"])
        if a == "oeffnen":
            oeffnen(in_ablage(b["pfad"]))
            return True
        if a == "kopieren":
            kopieren(b["text"])
            return True
        if a in ("brief", "lebenslauf"):
            art = "docx" if b.get("art") == "docx" else "pdf"
            p = self._speichern(b["datei"], art, "Word Dokument" if art == "docx" else "PDF Datei")   # Bindestriche nimmt pywebview hier nicht an
            if not p:
                return False
            try:
                schreiben(a, art, b if a == "brief" else b["daten"], p)
            except PermissionError:
                raise Fehler("Die Datei ist noch in einem anderen Programm geöffnet. Bitte dort schließen.")
            return True
        if a == "info":
            return {"version": VERSION}
        if a == "datenOrdner":
            DATEN.mkdir(parents=True, exist_ok=True)
            oeffnen(DATEN)
            return True
        if a == "updatePruefen":
            return update_suchen()
        if a == "updateLaden":
            update_einspielen()
            threading.Timer(0.5, self._fenster.destroy).start()
            return True
        if a == "erinnern":
            liste = [x for x in b.get("liste", []) if x.get("tage")]
            if not liste:
                return "Es gibt gerade keine offenen Fristen."
            p = self._speichern("SpediLotse-Fristen", "ics", "Kalenderdatei")
            if not p:
                return "Abgebrochen."
            p.write_text(kalender(liste), encoding="utf-8", newline="")
            oeffnen(p)
            return "Gespeichert. Übernimm die Termine jetzt in deinem Kalender."
        raise Fehler("Unbekannte Anfrage.")

    def ruf(self, b):
        try:
            return {"ok": self._tu(b)}
        except Fehler as e:
            return {"fehler": str(e)}
        except Exception as e:
            traceback.print_exc()
            return {"fehler": f"Das hat nicht geklappt: {e}"}


def meldung(text):
    if WIN:
        import ctypes
        ctypes.windll.user32.MessageBoxW(None, text, NAME, 0x40)
    else:
        print(text)


def schon_offen():
    """Zwei Fenster würden sich gegenseitig die Daten überschreiben: das offene nach vorne holen."""
    if not WIN:
        return False
    import ctypes
    k, u = ctypes.WinDLL("kernel32", use_last_error=True), ctypes.windll.user32
    schon_offen.halten = k.CreateMutexW(None, False, "SpediLotse-laeuft")
    if ctypes.get_last_error() != 183:
        return False
    h = u.FindWindowW(None, NAME)
    if h:
        u.ShowWindow(h, 9)
        u.SetForegroundWindow(h)
    return True


def fenster(test=None):
    import webview
    if schon_offen():
        return
    if not os.environ.get("KOMPASS_DATEN"):
        try:
            uebernehmen(DATEN.with_name("Kompass"), DATEN)
        except OSError as e:
            return meldung(f"Deine Eingaben aus Kompass ließen sich nicht übernehmen. Es wurde nichts verändert. Bitte öffne SpediLotse später noch einmal.\n\n{e}")
    b = Bruecke()
    b._fenster = webview.create_window(NAME, str(WURZEL / "web" / "index.html"), js_api=b, width=1120, height=800, min_size=(760, 520), text_select=True)

    def start():
        if WIN and webview.renderer != "edgechromium":
            meldung("SpediLotse braucht „Microsoft Edge WebView2“. Auf Windows 11 ist es schon dabei.\n\nBitte von der Microsoft-Seite installieren: Suche nach „WebView2 Runtime“. Danach SpediLotse neu öffnen.")
            b._fenster.destroy()
        elif test:
            test(b)
    webview.start(start, gui="edgechromium" if WIN else None)


# ---------- Tests ----------
def melde(ziel, fn):
    try:
        text, code = "ok\n" + (fn() or ""), 0
    except BaseException:
        text, code = "FEHLER\n" + traceback.format_exc(), 1
    Path(ziel).write_text(text, encoding="utf-8")
    return code


def selbsttest():
    assert os.environ.get("KOMPASS_DATEN") and os.environ.get("KOMPASS_ABLAGE")

    def scheitert(fn, *a):
        try:
            fn(*a)
        except Fehler:
            return True
        return False
    assert laden() is None
    sichern('{"a":1}')
    sichern('{"a":2,"u":"ä€"}')
    assert json.loads(laden())["u"] == "ä€" and scheitert(sichern, "kaputt") and scheitert(sichern, "[1]")
    DATEI.write_text("defekt", encoding="utf-8")
    assert json.loads(laden()) == {"a": 1} and list(DATEN.glob("beschaedigt-*"))
    brief = {"von": "Max Muster\nTestallee 5\n12345 Musterstadt", "an": "Müller & Şahin GmbH\nHafenweg 1", "datum": "Musterstadt, 22. Dezember 2026",
             "betreff": "Bewerbung um einen Praktikumsplatz", "text": "Sehr geehrte Damen und Herren,\n\n" + "ich bewerbe mich für ein Praktikum – gern ab März. " * 12 + "\n\nMit freundlichen Grüßen\n\n\nMax Muster"}
    lauf = {"name": "Max Łukasz Muster", "kontakt": "Testallee 5  |  12345 Musterstadt", "schluss": "Musterstadt, 23.12.2026",
            "teile": [{"titel": "Persönliche Daten", "zeilen": [["Geboren", "", "01.02.1990 in Musterstadt"]]},
                      {"titel": "Berufserfahrung", "zeilen": [["09/2019 – 12/2021", "Fachkraft im Lager", "Muster GmbH\n– Kommissionierung\n– Versand"]] * 14}]}
    for was, d in (("brief", brief), ("lebenslauf", lauf)):
        for art in ("pdf", "docx"):
            schreiben(was, art, d, DATEN / f"{was}.{art}")
    t = pdf_text(DATEN / "brief.pdf")
    assert "Şahin" in t and "Grüßen" in t and "Kommissionierung" in pdf_text(DATEN / "lebenslauf.pdf")
    from docx import Document
    assert any("Kommissionierung" in p.text for p in Document(str(DATEN / "lebenslauf.docx")).paragraphs)
    q = DATEN / "brief.pdf"
    r1, r2 = (ablegen(q, "2026-12-03 Test: Rechnung.pdf", "Rechnung", "2026") for _ in range(2))
    assert r1 != r2 and q.exists() and in_ablage(r1).exists() and scheitert(in_ablage, "../../daten.pdf") and scheitert(pdf_text, DATEI)
    alt, neu = DATEN / "umzug" / "Kompass", DATEN / "umzug" / "SpediLotse"
    uebernehmen(alt, neu)
    assert not neu.exists()
    alt.mkdir(parents=True)
    (alt / "daten.json").write_text("{}")
    uebernehmen(alt, neu)
    assert (neu / "daten.json").read_text() == "{}" and alt.exists()
    (neu / "daten.json").write_text('{"a":9}')
    uebernehmen(alt, neu)
    assert (neu / "daten.json").read_text() == '{"a":9}'
    assert neuer("1.10", "1.9") and neuer("2.0", "1.9.9") and not neuer("1.7", "1.7") and not neuer("1.7", "1.7.0") and re.fullmatch(r"\d+(\.\d+)+", VERSION)
    k = kalender([{"titel": "Bewerbung, Müller; GmbH " + "ü" * 60, "text": "Frist", "tage": ["2027-01-07", "2027-01-10"]}])
    assert "DTSTART;VALUE=DATE:20270110" in k and all(len(z.encode()) <= 75 for z in k.split("\r\n"))
    return f"{r1}\n{r2}"


def dialog_bestaetigen(datei=None):
    """Test: wartet auf das echte Windows-Dateifenster, trägt die Datei ein und bestätigt es."""
    import ctypes
    from ctypes import wintypes
    u = ctypes.WinDLL("user32")
    u.FindWindowExW.restype = u.GetDlgItem.restype = wintypes.HWND
    u.FindWindowExW.argtypes = [wintypes.HWND, wintypes.HWND, wintypes.LPCWSTR, wintypes.LPCWSTR]
    u.GetDlgItem.argtypes = [wintypes.HWND, ctypes.c_int]
    u.SendMessageW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPCWSTR]
    u.PostMessageW.argtypes = [wintypes.HWND, wintypes.UINT, wintypes.WPARAM, wintypes.LPARAM]
    for _ in range(60):
        h = None
        while h := u.FindWindowExW(None, h, "#32770", None):
            pid = wintypes.DWORD()
            u.GetWindowThreadProcessId(wintypes.HWND(h), ctypes.byref(pid))
            if pid.value == os.getpid() and u.IsWindowVisible(wintypes.HWND(h)):
                time.sleep(1.5)
                if datei:
                    u.SendMessageW(u.GetDlgItem(h, 0x47C), 0x000C, 0, str(datei))
                    time.sleep(0.5)
                u.PostMessageW(h, 0x0111, 1, 0)
                return
        time.sleep(0.25)
    raise AssertionError("Das Dateifenster ging nicht auf.")


def updatetest(ziel):
    """Findet im echten Fenster das Update aus KOMPASS_UPDATE und spielt es ein. Den Tausch prüft windows.yml."""
    def lauf(b):
        def pruefe():
            js = b._fenster.evaluate_js
            for _ in range(60):
                if js("!!document.getElementById('ujetzt')"):
                    break
                time.sleep(0.5)
            text = js("document.getElementById('upd').innerText")
            assert "ist da" in text, text
            js("window.MELDUNG='';const alt=toast;nativ('updateLaden').then(()=>{MELDUNG='ok'}).catch(e=>{MELDUNG=e.message});1")
            for _ in range(120):
                if m := js("window.MELDUNG"):
                    assert m == "ok", m
                    return text
                time.sleep(0.25)
            raise AssertionError("Update kam nicht an.")
        if melde(ziel, pruefe):
            b._fenster.destroy()
    fenster(lauf)


def fenstertest(ziel):
    """Öffnet das echte Fenster, geht alle Seiten durch, speichert und macht Bilder."""
    code = [1]

    def lauf(b):
        def pruefe():
            js, bilder = b._fenster.evaluate_js, []
            for _ in range(60):
                if js("typeof ANSICHT !== 'undefined' && !!document.querySelector('nav button')"):
                    break
                time.sleep(0.5)
            js("window.FEHLER=[];window.onerror=(m)=>{FEHLER.push(String(m))};window.onunhandledrejection=(e)=>{FEHLER.push(String(e.reason))};1")
            seiten = json.loads(js("JSON.stringify(Object.keys(SEITEN))"))
            assert len(seiten) == 13, seiten
            for s in seiten:
                js(f"geh('{s}');1")
                time.sleep(0.4)
                assert js("document.querySelector('main h1').textContent.length") > 2, s
                if WIN and s in ("start", "pruefung", "ladung", "englisch", "excel", "einst"):
                    from PIL import ImageGrab
                    time.sleep(0.6)
                    ImageGrab.grab().save(Path(ziel).with_name(f"bild-{s}.png"))
                    bilder.append(s)
            assert "Mac" not in js("geh('start');document.body.innerText")
            js("D.eigene.push({id:'t',test:'Grüße ✓'});sichern();1")
            time.sleep(1.5)
            assert "Grüße ✓" in DATEI.read_text(encoding="utf-8")
            js("nativ('laden').then(t=>{window.GELADEN=t});nativ('oeffnen',{pfad:'../x.pdf'}).catch(e=>{window.ABGELEHNT=e.message});nativ('kopieren',{text:'Grüße aus Köln'}).then(()=>{window.KOPIERT=1});1")
            time.sleep(1.5)
            assert "Grüße ✓" in js("window.GELADEN") and js("window.ABGELEHNT") == "Ungültiger Pfad." and js("window.KOPIERT") == 1
            if WIN:                              # echte Dateifenster: zweimal speichern, einmal öffnen
                frage = "nativ('%s',%s).then(x=>{window.ANTWORT=JSON.stringify(x)}).catch(e=>{window.ANTWORT='FEHLER '+e.message});1"

                def antwort():
                    for _ in range(40):
                        if a := js("window.ANTWORT||''"):
                            js("window.ANTWORT='';1")
                            return a
                        time.sleep(0.25)
                    raise AssertionError("Keine Antwort nach dem Dateifenster.")
                for art in ("docx", "pdf"):
                    js(frage % ("brief", json.dumps({"art": art, "datei": "Anschreiben Test", "von": "A", "an": "B", "datum": "C", "betreff": "D", "text": "Grüße"})))
                    dialog_bestaetigen()
                    a = antwort()
                    assert a == "true" and (dokumente() / f"Anschreiben Test.{art}").exists(), a
                js(frage % ("pdfWaehlen", "{}"))
                dialog_bestaetigen(dokumente() / "Anschreiben Test.pdf")
                a = antwort()
                assert "Anschreiben Test.pdf" in a, a
                js(frage % ("pdfText", '{"pfad":%s}' % a))
                assert "Grüße" in antwort()
                bilder.append("Dateifenster ok")
            fehler = js("JSON.stringify(FEHLER)")
            assert fehler == "[]", fehler
            return f"{len(seiten)} Seiten, Bilder: {bilder}, Stimmen: " + js("speechSynthesis.getVoices().map(v=>v.name+' '+v.lang).join('; ')")
        code[0] = melde(ziel, pruefe)
        b._fenster.destroy()
    fenster(lauf)
    return code[0]


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--selbsttest":
        sys.exit(melde(sys.argv[2], selbsttest))
    if len(sys.argv) == 3 and sys.argv[1] == "--updatetest":
        sys.exit(updatetest(sys.argv[2]))
    if len(sys.argv) == 3 and sys.argv[1] == "--fenstertest":
        sys.exit(fenstertest(sys.argv[2]))
    fenster()
