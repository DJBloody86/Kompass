"use strict";
// Seite „Einstellungen“ und Update-Hinweis. Stand in D.einst.
const EI = (() => {
  const SEITE = "https://github.com/DJBloody86/SpediLotse/releases/latest";
  const ist = () => ({ farbe: "auto", groesse: "100", tempo: "0.9", updates: true, ...D.einst });
  let upd = null, laedt = false, info = null, ausgeblendet = "";
  const setze = async (x) => { D.einst = { ...ist(), ...x }; anwenden(); await sichern(); };
  function anwenden() { const e = ist(), w = document.documentElement; if (e.farbe === "auto") delete w.dataset.farbe; else w.dataset.farbe = e.farbe; w.style.setProperty("--z", (+e.groesse || 100) / 100); }
  const wahl = (id_, name, wert, l) => `<label>${name}<select id="${id_}">${l.map(([w, n]) => `<option value="${w}"${String(wert) === w ? " selected" : ""}>${n}</option>`).join("")}</select></label>`;
  const nurText = (s) => String(s || "").replace(/\*\*|`/g, "").trim();

  function banner() {
    const b = $("upd"); b.hidden = !upd || ausgeblendet === upd.version; if (b.hidden) return;
    b.innerHTML = `<div><b>${laedt ? "Update wird geladen …" : `Version ${esc(upd.version)} ist da`}</b><br><span class="mut">${laedt ? "SpediLotse startet danach von allein neu." : "Mit einem Klick aktualisieren. Deine Eingaben bleiben erhalten."}</span></div><span class="sp"></span>${laedt ? "" : '<div class="zeile"><button class="b" id="uneu">Was ist neu?</button><button class="b" id="uspaeter">Später</button><button class="b p" id="ujetzt">Jetzt aktualisieren</button></div>'}`;
    if (laedt) return; $("ujetzt").onclick = holen; $("uspaeter").onclick = () => { ausgeblendet = upd.version; banner(); };
    $("uneu").onclick = () => { const d = $("dlg"); d.innerHTML = `<h2>Neu in Version ${esc(upd.version)}</h2><p style="white-space:pre-line">${esc(nurText(upd.notizen)) || "Verbesserungen und Fehlerbehebungen."}</p><div class="zeile"><span class="sp"></span><button class="b" id="dzu">Später</button><button class="b p" id="djetzt">Jetzt aktualisieren</button></div>`; $("dzu").onclick = () => d.close(); $("djetzt").onclick = () => { d.close(); holen(); }; d.showModal(); };
  }
  async function holen() {
    if (laedt) return; laedt = true; banner(); await sichern();
    try { await nativ("updateLaden"); } catch (e) { laedt = false; banner(); toast(e.message || String(e)); }
  }
  // von: "auto" beim Start und alle 6 Stunden, sonst auf Knopfdruck
  async function suche(von) {
    if (NUR_BUCH || !bruecke || laedt || von === "auto" && !ist().updates) return null;
    try { upd = await nativ("updatePruefen"); if (von !== "auto") ausgeblendet = ""; banner(); return upd ? `Version ${upd.version} ist da, siehe oben.` : "Du hast die neueste Version."; }
    catch (e) { if (von === "auto") return null; throw e; }
  }
  async function start() {
    anwenden(); if (NUR_BUCH || !bruecke) return; try { info = await nativ("info"); } catch { return; }
    const alt = D.einst?.version; if (alt !== info.version && !gesperrt) { await setze({ version: info.version }); if (alt) toast(`SpediLotse ist jetzt auf Version ${info.version}.`); }
    setTimeout(() => suche("auto"), 1500); setInterval(() => suche("auto"), 6 * 36e5);
  }
  function zeigen() {
    const e = ist();
    $("main").innerHTML = kopf("Einstellungen", "Änderungen gelten sofort.") +
      `<section class="card"><h2>Aussehen</h2><div class="f">${wahl("efarbe", "Farben", e.farbe, [["auto", "Wie der Computer"], ["hell", "Hell"], ["dunkel", "Dunkel"]])}${wahl("egroesse", "Schriftgröße", e.groesse, [["90", "Klein"], ["100", "Normal"], ["115", "Groß"], ["130", "Sehr groß"]])}</div></section>
      <section class="card"><h2>Lernen</h2><div class="f">${wahl("ziel", "Tagesziel", D.serie.ziel, [5, 10, 20, 30, 50].map((n) => [String(n), n + " Aufgaben"]))}${wahl("etempo", "Englisch vorlesen", e.tempo, [["0.7", "Langsam"], ["0.9", "Normal"], ["1.1", "Schnell"]])}</div><button class="b" id="eton" style="margin-top:12px">🔊 Probe hören</button></section>
      <section class="card"><h2>Updates</h2><label style="display:flex;gap:8px;align-items:center;color:var(--ink);font-size:14px"><input type="checkbox" id="eupd" style="margin:0"${e.updates ? " checked" : ""}> Automatisch nach neuen Versionen suchen</label>
      <p class="mut" style="margin:8px 0 12px">SpediLotse fragt dafür beim Start und alle 6 Stunden auf der Download-Seite bei GitHub nach. Deine Eingaben werden dabei nicht verschickt.</p><div class="zeile"><button class="b" id="esuche">Jetzt nach Updates suchen</button><span id="etext" role="status" class="mut">${info ? `Installiert ist Version ${esc(info.version)}.` : ""}</span></div></section>
      <section class="card"><h2>Daten und Weitergeben</h2><p class="mut" style="margin:0 0 12px">Deine Eingaben liegen nur auf diesem ${PC ? "PC" : "Mac"}. Jeden Tag wird eine Sicherung angelegt, die letzten 14 bleiben.</p><div class="zeile"><button class="b" id="eordner">Datenordner öffnen</button><button class="b" id="elink">Download-Link für Freunde kopieren</button></div></section>`;
    $("efarbe").onchange = (x) => setze({ farbe: x.target.value }); $("egroesse").onchange = (x) => setze({ groesse: x.target.value }); $("etempo").onchange = (x) => setze({ tempo: x.target.value });
    $("eton").onclick = () => E.sprich("The truck arrives at the warehouse at eight o'clock."); serienWahl();
    $("eupd").onchange = async (x) => { await setze({ updates: x.target.checked }); if (x.target.checked) suche("auto"); else if (!laedt) { upd = null; banner(); } };
    $("esuche").onclick = async (x) => { const b = x.target; b.disabled = true; $("etext").textContent = "Suche …"; let t; try { t = await suche("knopf") || "Das geht nur im fertigen Programm."; } catch (f) { t = f.message || String(f); } if ($("etext")) $("etext").textContent = t; b.disabled = false; };
    $("eordner").onclick = () => nativ("datenOrdner").catch((f) => toast(f.message)); $("elink").onclick = () => nativ("kopieren", { text: SEITE }).then(() => toast("Link kopiert."), (f) => toast(f.message));
  }
  return { zeig: zeigen, start, tempo: () => +ist().tempo || 0.9, suche };
})();
