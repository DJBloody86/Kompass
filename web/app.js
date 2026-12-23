"use strict";
const $ = (id) => document.getElementById(id), esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const PC = window.WINDOWS === true, bruecke = window.KOMPASS_BRUECKE || window.webkit?.messageHandlers?.kompass, nativ = (a, x = {}) => bruecke ? bruecke.postMessage({ a, ...x }) : Promise.reject(new Error("Das geht nur im fertigen Programm."));
const heute = () => R.iso(new Date()), dat = (s) => s ? s.split("-").reverse().join(".") : "–", eur = (c) => R.de(c / 100) + " €", id = () => crypto.randomUUID();
const LEER = { v: 1, trainer: {}, karten: {}, englisch: {}, enEigene: [], grammatik: {}, gespraeche: {}, pruefung: {}, pruefungen: [], geo: {}, excel: {}, interview: {}, lebenslauf: {}, stationen: [], serie: { ziel: 10, tage: {} }, eigene: [], einst: {}, profil: null, bewerbungen: [], doks: [], buch: [], vertraege: [], konto: {}, ladung: { f: "sattel", posten: [{ name: "Europalette", l: 120, b: 80, h: 150, kg: 400, anzahl: 20, stapelbar: false }] } };
let D = structuredClone(LEER), seite = PROGRAMM === "Haushaltsbuch" ? "buch" : "start", gesperrt = false, tt;
const toast = (t) => { $("toast").textContent = t; $("toast").classList.add("an"); clearTimeout(tt); tt = setTimeout(() => $("toast").classList.remove("an"), 3500); };
async function sichern() {
  if (gesperrt) return toast("Nicht gespeichert: Die Datendatei ist beschädigt.");
  try { bruecke ? await nativ("sichern", { daten: JSON.stringify(D) }) : localStorage.setItem(PROGRAMM, JSON.stringify(D)); } catch (e) { toast("Speichern hat nicht geklappt: " + (e.message || e)); }
}
// Zwei Programme aus einer Grundlage: SpediLotse und das eigenständige Haushaltsbuch
const NUR_BUCH = PROGRAMM === "Haushaltsbuch";
const SEITEN = NUR_BUCH ? { buch: "Monat", ein: "Einnahmen", aus: "Ausgaben", konto: "Kontoauszug", start: "Fristen und Raten" } : { start: "Übersicht", pruefung: "Prüfungstrainer", trainer: "Speditions-Trainer", geo: "Länder und Häfen", karten: "Karteikarten", englisch: "Englisch", excel: "Excel", ladung: "Laderaum-Planer", bewerbung: "Bewerbungen", lebenslauf: "Lebenslauf", interview: "Vorstellungsgespräch", doks: "Dokumente", einst: "Einstellungen" };
document.title = PROGRAMM;
function geh(s) { seite = s; zeig(); $("main").scrollTop = 0; }
function zeig() {
  const f = faellige().length;
  // Ältere Einträge ohne Angabe: Ausgabe mit Enddatum, aber ohne Kündigungsfrist = Ratenzahlung
  if (NUR_BUCH) D.vertraege.forEach((x) => { x.rate ??= x.art === "Ausgabe" && x.ende && !x.frist ? "Ja" : "Nein"; });
  $("nav").innerHTML = `<b>${PROGRAMM}</b>` + Object.entries(SEITEN).map(([k, n]) => `<button data-s="${k}"${k === seite ? ' aria-current="page"' : ""}><span>${n}</span>${k === "karten" && f ? `<span>${f}</span>` : ""}</button>`).join("") + `<small>Alles bleibt auf diesem ${PC ? "PC" : "Mac"}.</small>`;
  $("nav").querySelectorAll("button").forEach((b) => b.onclick = () => geh(b.dataset.s));
  ANSICHT[seite]();
}
const kopf = (t, u, knopf = "") => `<div class="kopf"><div><h1>${t}</h1><p class="sub">${u}</p></div><div class="zeile">${knopf}</div></div>`;
const an = (sel, fn) => $("main").querySelectorAll(sel).forEach((e) => e.onclick = () => fn(e.dataset.id, e));

// ---------- Formular ----------
// Felder: [schlüssel, Beschriftung, Art, Auswahl]. Art: text, zahl, geld, datum, wahl, lang
function formular(titel, felder, w, fertig, loeschen) {
  const d = $("dlg");
  d.innerHTML = `<form><h2>${esc(titel)}</h2><div class="f">${felder.map(([k, n, art, opt]) => { const v = art === "geld" ? (w[k] != null ? R.de(w[k] / 100) : "") : art === "zahl" ? (w[k] != null ? R.kurz(w[k]) : "") : w[k] ?? "";
    const a = `name="${k}"`; return `<label class="${art === "lang" ? "breit" : ""}">${esc(n)}${art === "wahl" ? `<select ${a}>${opt.map((o) => `<option${o === v ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>` : art === "lang" ? `<textarea ${a} rows="3">${esc(v)}</textarea>` : `<input ${a} type="${art === "datum" ? "date" : "text"}" value="${esc(v)}"${n.endsWith("*") ? " required" : ""}>`}</label>`; }).join("")}</div>
    <p class="bad" id="fehl" role="alert"></p><div class="zeile">${loeschen ? '<button type="button" class="l d" id="weg">Löschen</button>' : ""}<span class="sp"></span><button type="button" class="b" id="ab">Abbrechen</button><button class="b p">Speichern</button></div></form>`;
  $("ab").onclick = () => d.close();
  if (loeschen) $("weg").onclick = (e) => { if (e.target.dataset.sicher) { d.close(); loeschen(); } else { e.target.dataset.sicher = 1; e.target.textContent = "Wirklich löschen?"; } };
  d.querySelector("form").onsubmit = async (e) => { e.preventDefault(); const r = { ...w };
    for (const [k, n, art] of felder) { const v = e.target.elements[k].value.trim();
      if (art === "geld" || art === "zahl") { const z = R.zahl(v); if (v && (Number.isNaN(z) || z < 0) || (!v && n.endsWith("*"))) return $("fehl").textContent = `„${n.replace("*", "").trim()}“ ist keine gültige Zahl.`; r[k] = v ? (art === "geld" ? Math.round(z * 100) : z) : null; } else r[k] = v; }
    try { const f = await fertig(r); if (f) return $("fehl").textContent = f; d.close(); } catch (x) { $("fehl").textContent = x.message || String(x); } };
  d.showModal();
}
function eintrag(liste, titel, felder, neu, pruef) {
  return (i) => { const alt = D[liste].find((x) => x.id === i);
    formular(alt ? titel + " bearbeiten" : titel + " anlegen", felder, alt || { id: id(), ...neu() }, async (r) => { const f = pruef && pruef(r); if (f) return f; const n = D[liste].findIndex((x) => x.id === r.id); n < 0 ? D[liste].push(r) : D[liste][n] = r; await sichern(); zeig(); },
      alt && (async () => { D[liste] = D[liste].filter((x) => x.id !== i); await sichern(); zeig(); })); };
}

// Löschen direkt in der Zeile: erster Klick fragt nach, zweiter löscht
const weg = (x) => `<td class="r"><button class="l d weg" data-id="${x.id}" aria-label="${esc(x.name || x.text || x.kat)} löschen">Löschen</button></td>`;
function wegKnoepfe() {
  $("main").querySelectorAll(".weg").forEach((k) => k.onclick = async (ev) => {
    ev.stopPropagation();
    if (!k.dataset.sicher) { k.dataset.sicher = 1; k.textContent = "Wirklich löschen?"; setTimeout(() => { delete k.dataset.sicher; k.textContent = "Löschen"; }, 5000); return; }
    k.disabled = true; const liste = k.closest("tr").dataset.v ? "vertraege" : "buch";
    D[liste] = D[liste].filter((x) => x.id !== k.dataset.id); await sichern(); zeig(); toast("Gelöscht.");
  });
}

const istRate = (x) => x.art === "Ausgabe" && x.rate === "Ja" && !!x.ende, tilg = (x) => R.tilgung(x.beginn, x.ende, x.takt, heute()), offen = (x) => tilg(x).offen;
const ratenText = (x) => { const { gesamt, bezahlt, offen: n } = tilg(x); return gesamt && n ? `${bezahlt} von ${gesamt} Raten bezahlt, noch ${n} offen, zusammen ${eur(n * x.betrag)}` : n ? `noch ${n} Rate${n === 1 ? "" : "n"} offen, zusammen ${eur(n * x.betrag)}` : "alle Raten bezahlt"; };
// ---------- Haushaltsbuch: Monatswahl, Seiten „Einnahmen“ und „Ausgaben“ ----------
const monatsWahl = () => `<div class="zeile"><button class="b" id="zur" aria-label="Voriger Monat">‹</button><h2 style="margin:0">${R.tag(BU.m + "-01").toLocaleDateString("de-DE", { month: "long", year: "numeric" })}</h2><button class="b" id="vor" aria-label="Nächster Monat">›</button></div>`;
function monatsKnoepfe() {
  const wechsel = (n) => { const d = R.tag(BU.m + "-15"); d.setMonth(d.getMonth() + n); BU.m = R.iso(d).slice(0, 7); zeig(); };
  $("zur").onclick = () => wechsel(-1); $("vor").onclick = () => wechsel(1);
}
function geldSeite(art) {
  const m = monat(BU.m), ein = art === "Einnahme", arten = ["Ausgabe", "Einnahme"], z = ein ? "+" : "−";
  const e = eintrag("buch", ein ? "Einmalige Einnahme" : "Einmalige Ausgabe", [["text", "Wofür", "text"], ["betrag", "Betrag in € *", "geld"], ["datum", "Datum *", "datum"], ...(ein ? [] : [["kat", "Kategorie", "wahl", KAT]]), ["art", "Art", "wahl", arten]],
    () => ({ art, kat: ein ? "Sonstiges" : KAT[0], datum: BU.m === heute().slice(0, 7) ? heute() : BU.m + "-01" }));
  const v = eintrag("vertraege", ein ? "Feste Einnahme" : "Feste Ausgabe", [["name", "Name *", "text"], ["betrag", "Betrag in € *", "geld"], ["takt", "Zahlung", "wahl", ["monatlich", "vierteljährlich", "halbjährlich", "jährlich"]], ...(ein ? [] : [["rate", "Ratenzahlung?", "wahl", ["Nein", "Ja"]], ["beginn", "Erste Rate am", "datum"]]), ["ende", ein ? "Läuft bis" : "Letzte Rate am / läuft bis", "datum"], ...(ein ? [] : [["anzahl", "oder: Anzahl der Raten", "zahl"]]), ["frist", "Kündigungsfrist", "zahl"], ["einheit", "Einheit", "wahl", ["Monate", "Wochen", "Tage"]], ["art", "Art", "wahl", arten]],
    () => ({ art, takt: "monatlich", einheit: "Monate", rate: "Nein" }), (r) => {
      const n = r.anzahl; r.anzahl = null;
      if (r.art === "Ausgabe" && r.rate === "Ja") {
        if (n != null && (!Number.isInteger(n) || n < 1 || n > 600)) return "Die Anzahl der Raten muss eine ganze Zahl ab 1 sein.";
        if (n != null && !r.beginn) return "Bitte auch eintragen, wann die erste Rate war.";
        if (n != null) { const e = R.rateAm(r.beginn, r.takt, n); if (r.ende && r.ende.slice(0, 7) !== e.slice(0, 7)) return `Das passt nicht zusammen: ${n} Raten enden am ${dat(e)}. Bitte nur das Datum der letzten Rate oder nur die Anzahl eintragen.`; r.ende = r.ende || e; }
        if (!r.ende) return "Bitte die letzte Rate eintragen, oder die erste Rate und die Anzahl. Den Rest rechnet die App aus.";
        if (r.beginn && r.beginn > r.ende) return "Die letzte Rate liegt vor der ersten.";
      }
      return r.frist != null && !Number.isInteger(r.frist) ? "Die Kündigungsfrist muss eine ganze Zahl sein." : ""; });
  const fest = D.vertraege.filter((x) => x.art === art), schuld = fest.filter((x) => istRate(x) && offen(x)), einmal = m.liste.filter((x) => x.art === art);
  $("main").innerHTML = kopf(ein ? "Einnahmen" : "Ausgaben", "Zum Ändern eine Zeile anklicken.") +
    `<section class="card">${monatsWahl()}<p style="margin:14px 0 0"><span class="gross ${ein ? "ok" : ""}">${eur(ein ? m.ein : m.aus)}</span><br><span class="mut">${ein ? "Einnahmen" : "Ausgaben"} in diesem Monat</span></p>${schuld.length ? `<p style="margin:12px 0 0"><b>${eur(schuld.reduce((a, x) => a + offen(x) * x.betrag, 0))}</b> <span class="mut">Raten insgesamt noch offen (${schuld.length} Posten, Stand heute)</span></p>` : ""}</section>
    <section class="card"><div class="zeile"><h2 style="margin:0">Jeden Monat fest</h2><span class="sp"></span><button class="b p" id="vneu">Fest eintragen</button></div>${fest.length ? `<table>${fest.map((x) => { const k = R.kuendigenBis(x.ende, x.frist || 0, x.einheit), alt = x.ende && x.ende.slice(0, 7) < BU.m, t = istRate(x) ? tilg(x) : {}; return `<tr class="k" data-id="${x.id}" data-v="1"><td><b>${esc(x.name)}</b>${alt ? `<br><span class="mut">abgelaufen, zählt in diesem Monat nicht mit</span>` : istRate(x) ? `<br><span class="mut">${ratenText(x)}<br>${x.beginn ? `von ${dat(x.beginn)} bis ${dat(x.ende)}` : `letzte Rate am ${dat(x.ende)}`}</span>${t.gesamt ? `<div class="balken" style="margin-top:6px"><i style="width:${t.bezahlt / t.gesamt * 100}%"></i></div>` : ""}` : k && !ein ? `<br><span class="mut">kündigen bis ${dat(k)}</span>` : ""}</td><td class="r">${z}${eur(x.betrag)}<br><span class="mut">${esc(x.takt)}${x.takt === "monatlich" ? "" : `, im Monat ${eur(R.proMonat(x.betrag, x.takt))}`}</span></td>${weg(x)}</tr>`; }).join("")}</table>` : `<p class="leer">${ein ? "Gehalt, Kindergeld oder andere regelmäßige Einnahmen hier einmal eintragen." : "Miete, Strom, Handy oder Versicherungen hier einmal eintragen."}</p>`}</section>
    <section class="card"><div class="zeile"><h2 style="margin:0">Nur in diesem Monat</h2><span class="sp"></span><button class="b" id="neu">Einmalig eintragen</button></div>${einmal.length ? `<table>${einmal.map((x) => `<tr class="k" data-id="${x.id}"><td>${dat(x.datum)}</td><td>${esc(x.text || x.kat)}${ein ? "" : `<br><span class="mut">${esc(x.kat)}</span>`}</td><td class="r">${z}${eur(x.betrag)}</td>${weg(x)}</tr>`).join("")}</table>` : `<p class="leer">Keine einmaligen ${ein ? "Einnahmen" : "Ausgaben"} in diesem Monat.</p>`}</section>`;
  monatsKnoepfe(); $("neu").onclick = () => e(); $("vneu").onclick = () => v(); an("tr.k", (i, el) => (el.dataset.v ? v : e)(i)); wegKnoepfe();
}

// ---------- Übersicht ----------
function fristen() {
  const h = heute(), aus = [];
  D.bewerbungen.forEach((b) => b.frist && !["Zusage", "Absage"].includes(b.status) && aus.push({ d: b.frist, t: b.firma, u: b.naechstes || "Bewerbung: " + b.status, s: "bewerbung" }));
  D.doks.forEach((x) => x.frist && !x.erledigt && aus.push({ d: x.frist, t: `${x.art} ${x.absender}`, u: "Dokument mit Frist", s: "doks" }));
  if (NUR_BUCH) D.vertraege.forEach((v) => { if (istRate(v)) { if (v.ende >= h) aus.push({ d: v.ende, t: v.name, u: "letzte Rate, " + ratenText(v), s: "aus" }); return; } const k = R.kuendigenBis(v.ende, v.frist || 0, v.einheit); if (k && k >= h) aus.push({ d: k, t: v.name, u: v.art === "Einnahme" ? "läuft aus" : "spätestens kündigen", s: v.art === "Einnahme" ? "ein" : "aus" }); });
  return aus.sort((a, b) => a.d < b.d ? -1 : 1);
}
const wann = (d) => { const n = R.tageBis(d, heute()); return n < 0 ? `<span class="bad">seit ${-n} Tag${n === -1 ? "" : "en"} überfällig</span>` : n === 0 ? '<span class="bad">heute</span>' : `<span class="${n < 8 ? "warn" : "mut"}">${n === 1 ? "morgen" : "in " + R.dauer(heute(), d)}</span>`; };
const ANSICHT = {
  konto: () => kontoSeite(),
  start() {
    const f = fristen(), t = Object.values(D.trainer).reduce((a, x) => [a[0] + x.ok, a[1] + x.n], [0, 0]);
    $("main").innerHTML = kopf(NUR_BUCH ? "Fristen und Raten" : "Übersicht", new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" }), bruecke ? `<button class="b" id="erin">${PC ? "Fristen in den Kalender übernehmen" : "Mac-Mitteilungen für Fristen einschalten"}</button>` : "") +
      `<section class="card"><h2>Nächste Fristen</h2>${f.length ? `<table>${(NUR_BUCH ? f : f.slice(0, 8)).map((x) => `<tr class="k" data-id="${x.s}"><td>${dat(x.d)}</td><td><b>${esc(x.t)}</b><br><span class="mut">${esc(x.u)}</span></td><td class="r">${wann(x.d)}</td></tr>`).join("")}</table>` : `<p class="leer">${NUR_BUCH ? "Keine Kündigungsfristen. Sie erscheinen hier, sobald du bei einem festen Posten einträgst, bis wann der Vertrag läuft." : "Keine offenen Fristen. Sie erscheinen hier, sobald du Bewerbungen oder Dokumente mit Datum anlegst."}</p>`}</section>` + (NUR_BUCH ? "" : serienKarte() + `
      <div class="grid"><section class="card"><h2>Karteikarten</h2><p class="gross">${faellige().length}</p><p class="mut">heute dran</p><button class="b" data-g="karten">Lernen</button></section>
      <section class="card"><h2>Speditions-Trainer</h2><p class="gross">${t[1] ? Math.round(t[0] / t[1] * 100) + " %" : "–"}</p><p class="mut">${t[1] ? `${t[0]} von ${t[1]} Aufgaben richtig` : "noch keine Aufgabe gerechnet"}</p><button class="b" data-g="trainer">Üben</button></section>
      <section class="card"><h2>Englisch</h2><p class="gross">${E.gelernt()} / ${E.alle().length}</p><p class="mut">Wörter und Sätze sitzen</p><button class="b" data-g="englisch">Englisch üben</button></section>
      <section class="card"><h2>Prüfungstrainer</h2><p class="gross">${D.pruefungen[0] ? "Note " + R.note(D.pruefungen[0].ok / D.pruefungen[0].n * 100) : "–"}</p><p class="mut">${D.pruefungen[0] ? "letzte Probeprüfung am " + dat(D.pruefungen[0].d) : "noch keine Probeprüfung"}</p><button class="b" data-g="pruefung">Zur Prüfung</button></section>
      <section class="card"><h2>Excel</h2><p class="gross">${XL.stand().join(" / ")}</p><p class="mut">Aufgaben gelöst</p><button class="b" data-g="excel">Excel üben</button></section></div>`);
    an("tr.k", geh); $("main").querySelectorAll("[data-g]").forEach((b) => b.onclick = () => geh(b.dataset.g)); serienWahl();
    if ($("erin")) $("erin").onclick = async () => { try { toast(await erinnern()); } catch (e) { toast(e.message || String(e)); } };
  },
  trainer() {
    $("main").innerHTML = kopf("Speditions-Trainer", "Jede Aufgabe hat neue Zahlen. Umrechnungswerte stehen in der Aufgabe, weil sie je nach Spedition abweichen.") +
      `<section class="card"><label>Thema<select id="typ"><option value="">Gemischt</option>${Object.entries(R.TYPEN).map(([k, n]) => `<option value="${k}"${k === TR.typ ? " selected" : ""}>${n}</option>`).join("")}</select></label></section><section class="card" id="auf"></section>
      <section class="card"><h2>Dein Stand</h2>${Object.entries(R.TYPEN).map(([k, n]) => { const x = D.trainer[k] || { ok: 0, n: 0 }, p = x.n ? x.ok / x.n * 100 : 0; return `<div class="zeile"><span>${n}</span><span class="sp"></span><span class="mut">${x.ok} von ${x.n}</span></div><div class="balken" style="margin-bottom:9px"><i style="width:${p}%"></i></div>`; }).join("")}</section>`;
    $("typ").onchange = (e) => { TR.typ = e.target.value; TR.a = null; zeig(); }; aufgabe();
  },
  ladung() {
    const L = D.ladung, F = R.FAHRZEUGE[L.f] || R.FAHRZEUGE.sattel, p = R.planen(L.posten, F), farb = ["#0f766e", "#b45309", "#6d28d9", "#be185d", "#1d4ed8", "#4d7c0f"];
    $("main").innerHTML = kopf("Laderaum-Planer", "Draufsicht. Vorschlag nach Platz, ohne Achslast und Ladungssicherung. Maße sind übliche Innenmaße, für echte Ladungen bitte die Fahrzeugdaten prüfen.") +
      `<section class="card"><label>Fahrzeug<select id="fz">${Object.entries(R.FAHRZEUGE).map(([k, x]) => `<option value="${k}"${k === L.f ? " selected" : ""}>${x.name}, ${R.de(x.kg, 0)} kg Nutzlast</option>`).join("")}</select></label></section>
      <section class="card"><svg viewBox="-12 -12 ${F.l + 24} ${F.b + 24}" role="img" aria-label="${p.geladen} von ${p.stueck} Packstücken geladen"><rect x="0" y="0" width="${F.l}" height="${F.b}" fill="none" stroke="currentColor" stroke-width="4"/>${p.plaetze.map((q) => `<g><rect x="${q.x + 1}" y="${q.y + 1}" width="${q.l - 2}" height="${q.b - 2}" rx="4" fill="${farb[q.art % 6]}"/><text x="${q.x + q.l / 2}" y="${q.y + q.b / 2 + 8}" text-anchor="middle" font-size="24" fill="#fff">${q.art + 1}${q.lagen > 1 ? "×" + q.lagen : ""}</text></g>`).join("")}</svg><p class="mut">Links ist die Stirnwand. Die Zahl steht für die Zeile in der Liste, ×2 heißt gestapelt.</p>
      ${p.warn.map((w) => `<p class="bad"><b>${esc(w)}</b></p>`).join("")}<div class="grid"><div><span class="gross">${p.geladen} / ${p.stueck}</span><br><span class="mut">Packstücke geladen</span></div><div><span class="gross">${R.de(p.laenge / 100)} m</span><br><span class="mut">belegte Länge, frei: ${R.de(p.frei / 100)} m</span></div><div><span class="gross">${R.de(p.ldm)}</span><br><span class="mut">Lademeter rechnerisch</span></div><div><span class="gross">${R.de(p.kg, 0)} kg</span><br><span class="mut">Gewicht, Fläche zu ${R.de(p.auslastung, 0)} % belegt</span></div></div></section>
      <section class="card"><div class="zeile"><h2>Packstücke</h2><span class="sp"></span><button class="b" id="neu">Packstück hinzufügen</button></div>${L.posten.length ? `<table><tr><th></th><th>Bezeichnung</th><th class="r">Anzahl</th><th class="r">Maße (cm)</th><th class="r">kg je Stück</th><th>Stapelbar</th></tr>${L.posten.map((x, i) => `<tr class="k" data-id="${i}"><td><b style="color:${farb[i % 6]}">${i + 1}</b></td><td>${esc(x.name)}</td><td class="r">${x.anzahl}</td><td class="r">${R.kurz(x.l)} × ${R.kurz(x.b)} × ${R.kurz(x.h)}</td><td class="r">${R.kurz(x.kg)}</td><td>${x.stapelbar ? "ja" : "nein"}</td></tr>`).join("")}</table>` : '<p class="leer">Füge Packstücke hinzu, um den Plan zu sehen.</p>'}</section>`;
    $("fz").onchange = async (e) => { L.f = e.target.value; await sichern(); zeig(); };
    const bearb = (i) => { const x = L.posten[i]; formular(x ? "Packstück bearbeiten" : "Packstück hinzufügen", [["name", "Bezeichnung *", "text"], ["anzahl", "Anzahl *", "zahl"], ["l", "Länge in cm *", "zahl"], ["b", "Breite in cm *", "zahl"], ["h", "Höhe in cm *", "zahl"], ["kg", "Gewicht je Stück in kg *", "zahl"], ["st", "Stapelbar (2 Lagen)", "wahl", ["nein", "ja"]]],
      { name: "Europalette", l: 120, b: 80, h: 150, kg: 300, anzahl: 1, ...x, st: x?.stapelbar ? "ja" : "nein" }, async (r) => {
        if (!Number.isInteger(r.anzahl) || r.anzahl < 1 || r.anzahl > 200) return "Die Anzahl muss eine ganze Zahl von 1 bis 200 sein."; if (![r.l, r.b, r.h].every((v) => v >= 5)) return "Länge, Breite und Höhe müssen mindestens 5 cm sein.";
        if (L.posten.reduce((a, y, j) => a + (j == i ? 0 : y.anzahl), r.anzahl) > 300) return "Zusammen sind höchstens 300 Packstücke möglich.";
        r.stapelbar = r.st === "ja"; delete r.st; x ? L.posten[i] = r : L.posten.push(r); await sichern(); zeig(); }, x && (async () => { L.posten.splice(i, 1); await sichern(); zeig(); })); };
    $("neu").onclick = () => bearb(-1); an("tr.k", (i) => bearb(+i));
  },
  englisch() { E.zeig(); },
  excel() { XL.zeig(); },
  einst() { EI.zeig(); },
  pruefung() { PT.zeig(); },
  geo() { GE.zeig(); },
  interview() { IV.zeig(); },
  lebenslauf() { lebenslaufSeite(); },
  karten() {
    const f = faellige(), k = f[0];
    $("main").innerHTML = kopf("Karteikarten", "Incoterms 2020, Fachbegriffe und Englisch. Was du nicht weißt, kommt gleich noch einmal, was sitzt, immer seltener.", '<button class="b" id="neu">Eigene Karte</button>') +
      (k ? `<section class="card"><div class="zeile mut"><span>Fach ${(D.karten[k[0]]?.fach || 0) + 1} von 6</span><span class="sp"></span><span>noch ${f.length} heute</span></div><div class="karte"><b>${esc(k[1])}</b><p id="rueck" hidden>${esc(k[2])}</p></div><div class="zeile" style="justify-content:center" id="kn"><button class="b p" id="um">Antwort zeigen</button></div></section>` : '<section class="card"><p class="leer">Für heute geschafft. Morgen geht es weiter.</p></section>') +
      `<section class="card"><h2>Verteilung</h2><div class="zeile">${[0, 1, 2, 3, 4, 5].map((n) => `<span class="tag">Fach ${n + 1}: ${alle().filter((c) => (D.karten[c[0]]?.fach || 0) === n).length}</span>`).join("")}</div></section>` + (D.eigene.length ? `<section class="card"><h2>Eigene Karten</h2><table>${D.eigene.map((e) => `<tr class="k" data-id="${e.id}"><td>${esc(e.vorn)}</td><td class="mut">${esc(e.hinten)}</td></tr>`).join("")}</table></section>` : "");
    const e = eintrag("eigene", "Karte", [["vorn", "Vorderseite *", "lang"], ["hinten", "Rückseite *", "lang"]], () => ({}), (r) => r.vorn && r.hinten ? "" : "Bitte beide Seiten ausfüllen.");
    $("neu").onclick = () => e(); an("tr.k", e);
    if (k) $("um").onclick = () => { $("rueck").hidden = false; $("kn").innerHTML = '<button class="b" id="nein">Noch nicht gewusst</button><button class="b p" id="ja">Gewusst</button>';
      const w = async (g) => { geuebt(); D.karten[k[0]] = R.karteWeiter(D.karten[k[0]], g, heute()); if (!g) D.karten[k[0]].zuletzt = Date.now(); await sichern(); zeig(); }; $("nein").onclick = () => w(false); $("ja").onclick = () => w(true); $("ja").focus(); };
  },
  bewerbung() {
    const offen = (b) => !["Zusage", "Absage"].includes(b.status), l = [...D.bewerbungen].sort((a, b) => offen(b) - offen(a) || ((a.frist || "9") < (b.frist || "9") ? -1 : 1));
    const e = eintrag("bewerbungen", "Bewerbung", [["firma", "Firma *", "text"], ["stelle", "Stelle", "text"], ["status", "Status", "wahl", ["Geplant", "Beworben", "Gespräch", "Zusage", "Absage"]], ["datum", "Beworben am", "datum"], ["naechstes", "Nächster Schritt", "text"], ["frist", "Bis wann", "datum"], ["anrede", "Anrede", "wahl", ANREDE], ["person", "Ansprechpartner/in", "text"], ["kontakt", "Telefon oder E-Mail", "text"], ["adresse", "Adresse der Firma", "lang"], ["notiz", "Notizen", "lang"]], () => ({ status: "Geplant", stelle: "Praktikum Spedition" }));
    $("main").innerHTML = kopf("Bewerbungen", "Praktikum und Stellen mit Status und nächstem Schritt.", '<button class="b" id="prof">Meine Daten</button><button class="b" id="neu">Ohne Anschreiben</button>') + `<section class="card"><h2>Neues Anschreiben</h2><form class="zeile" id="schnell"><input id="sfirma" required placeholder="Name der Spedition" aria-label="Name der Spedition" style="flex:1;min-width:220px;width:auto"><button class="b p">Anschreiben erstellen</button></form><p class="mut" style="margin:8px 0 0">Mehr brauchst du nicht. Den Text kannst du danach noch ändern.</p></section><section class="card">${l.length ? `<table><tr><th>Firma</th><th>Status</th><th>Nächster Schritt</th><th class="r">Bis</th><th></th></tr>${l.map((b) => `<tr class="k" data-id="${b.id}"><td><b>${esc(b.firma)}</b><br><span class="mut">${esc(b.stelle)}</span></td><td><span class="tag">${esc(b.status)}</span></td><td>${esc(b.naechstes || "–")}<br><span class="mut">${esc([b.person, b.kontakt].filter(Boolean).join(", "))}</span></td><td class="r">${b.frist ? dat(b.frist) + (offen(b) ? "<br>" + wann(b.frist) : "") : "–"}</td><td class="r"><button class="l br" data-id="${b.id}">Anschreiben</button></td></tr>`).join("")}</table>` : '<p class="leer">Noch keine Bewerbung. Lege die erste Firma an, die dich interessiert.</p>'}</section>`;
    $("neu").onclick = () => e(); an("tr.k", e); $("prof").onclick = () => profil();
    $("main").querySelectorAll(".br").forEach((x) => x.onclick = (ev) => { ev.stopPropagation(); brief(D.bewerbungen.find((b) => b.id === x.dataset.id)); });
    $("schnell").onsubmit = (ev) => { ev.preventDefault(); const firma = $("sfirma").value.trim(); if (firma) brief({ id: id(), firma, stelle: "Praktikum Spedition", status: "Geplant" }); };
  },
  doks() {
    const l = [...D.doks].sort((a, b) => a.datum < b.datum ? 1 : -1);
    $("main").innerHTML = kopf("Dokumente", "PDFs werden gelesen, benannt und nach „Dokumente › SpediLotse-Ablage“ kopiert. Das Original bleibt, wo es ist.", '<button class="b p" id="neu">PDF ablegen</button>') + `<section class="card"><input id="such" type="search" placeholder="Suchen nach Absender, Art oder Inhalt" aria-label="Dokumente durchsuchen"><div id="dl"></div></section>`;
    const mal = () => { const q = $("such").value.toLowerCase().split(/\s+/).filter(Boolean), t = l.filter((x) => { const s = [x.absender, x.art, x.datum, dat(x.datum), x.notiz, x.text].join(" ").toLowerCase(); return q.every((w) => s.includes(w)); });
      $("dl").innerHTML = t.length ? `<table>${t.map((x) => `<tr><td>${dat(x.datum)}</td><td><b>${esc(x.absender || "Unbekannt")}</b> <span class="tag">${esc(x.art)}</span>${x.betrag != null ? `<br><span class="mut">${eur(x.betrag)}</span>` : ""}${x.frist ? `<br>Frist ${dat(x.frist)} ${x.erledigt ? '<span class="ok">erledigt</span>' : wann(x.frist)}` : ""}</td><td class="r"><button class="l o" data-id="${x.id}">Öffnen</button>${x.frist ? `<button class="l e" data-id="${x.id}">${x.erledigt ? "Wieder offen" : "Erledigt"}</button>` : ""}<button class="l a" data-id="${x.id}">Bearbeiten</button></td></tr>`).join("")}</table>` : `<p class="leer">${l.length ? "Nichts gefunden." : "Noch keine Dokumente. Leg ein PDF ab, dann schlägt SpediLotse Name, Datum und Frist vor."}</p>`;
      an(".o", async (i) => { try { await nativ("oeffnen", { pfad: D.doks.find((x) => x.id === i).pfad }); } catch (e) { toast(e.message || String(e)); } }); an(".e", async (i) => { const x = D.doks.find((y) => y.id === i); x.erledigt = !x.erledigt; await sichern(); zeig(); });
      an(".a", eintrag("doks", "Dokument (die Datei bleibt erhalten)", DOKF, () => ({}))); };
    $("such").oninput = mal; mal(); $("neu").onclick = ablegen;
  },
  buch() {
    const m = monat(BU.m), kat = Object.entries(m.kat).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...kat.map((x) => x[1]));
    $("main").innerHTML = kopf("Haushaltsbuch", "Dein Monat auf einen Blick.") +
      `<section class="card">${monatsWahl()}<div class="grid" style="margin-top:14px"><div><span class="gross ok">${eur(m.ein)}</span><br><button class="l" data-g="ein">Einnahmen ansehen</button></div><div><span class="gross">${eur(m.aus)}</span><br><button class="l" data-g="aus">Ausgaben ansehen</button></div><div><span class="gross ${m.rest < 0 ? "bad" : ""}">${eur(m.rest)}</span><br><span class="mut">übrig</span></div></div></section>
      <section class="card"><h2>Ausgaben nach Kategorie</h2>${kat.map(([k, c]) => `<div class="zeile"><span>${esc(k)}</span><span class="sp"></span><span>${eur(c)}</span></div><div class="balken" style="margin-bottom:9px"><i style="width:${c / max * 100}%"></i></div>`).join("") || '<p class="leer">Noch keine Ausgaben.</p>'}${kat.length ? '<button class="l" data-g="aus">Ausgaben ändern oder löschen</button>' : ""}</section>`;
    $("main").querySelectorAll("[data-g]").forEach((b) => b.onclick = () => geh(b.dataset.g)); monatsKnoepfe();
  },
  ein() { geldSeite("Einnahme"); },
  aus() { geldSeite("Ausgabe"); },
};

// ---------- Anschreiben ----------
const ANREDE = ["", "Frau", "Herr"], BERUF = ["Kaufmann für Spedition und Logistikdienstleistung (IHK)", "Kauffrau für Spedition und Logistikdienstleistung (IHK)", "Kaufmann/-frau für Spedition und Logistikdienstleistung (IHK)"];
const profil = (danach) => formular("Meine Daten", [["name", "Vor- und Nachname *", "text"], ["strasse", "Straße und Nummer *", "text"], ["ort", "PLZ und Ort *", "text"], ["tel", "Telefon", "text"], ["mail", "E-Mail", "text"], ["beruf", "Umschulung als", "wahl", BERUF], ["schule", "Umschulung bei (z. B. der WBS TRAINING)", "text"], ["von", "Praktikum von", "datum"], ["bis", "Praktikum bis", "datum"],
  ["vorher", "Was hast du vorher gemacht? (1–2 eigene Sätze, landen so im Brief)", "lang"], ["staerke", "Was kannst du gut? (1–2 eigene Sätze)", "lang"]],
  { beruf: BERUF[2], schule: R.SCHULE, ...D.profil }, async (r) => { if (r.von && r.bis && r.von > r.bis) return "Das Praktikum endet vor dem Beginn."; if (!r.tel && !r.mail) return "Bitte Telefon oder E-Mail angeben, sonst kann dich niemand erreichen."; D.profil = r; await sichern(); toast("Deine Daten sind gespeichert."); if (danach) setTimeout(danach, 0); });
function brief(b) {
  if (!D.profil) return profil(() => brief(b));
  const d = $("dlg"), p = D.profil, neu = () => R.anschreiben(p, b); let v = b.brief || neu();
  d.innerHTML = `<form><h2>Anschreiben an ${esc(b.firma)}</h2><label>Betreff<input id="bb" value="${esc(v.betreff)}" required></label><label style="margin-top:10px">Text<textarea id="bt" rows="15" required>${esc(v.text)}</textarea></label>
    <details style="margin:10px 0"><summary>Persönlicher machen (freiwillig)</summary><div class="f" style="margin-top:8px"><label>Anrede<select id="ba">${ANREDE.map((a) => `<option${a === (b.anrede || "") ? " selected" : ""}>${a}</option>`).join("")}</select></label><label>Ansprechpartner/in<input id="bp" value="${esc(b.person)}"></label><label class="breit">Adresse der Firma<textarea id="bo" rows="2">${esc(b.adresse)}</textarea></label><label class="breit">Warum gerade diese Firma? Ein eigener Satz.<input id="bg" value="${esc(b.grund)}"></label></div><p><button type="button" class="b" id="bneu">Text neu erstellen</button> <span class="mut">Eigene Änderungen am Text gehen dabei verloren.</span></p></details>
    <p class="bad" id="fehl" role="alert"></p><div class="zeile"><button type="button" class="b" id="bw">Als Word</button><button type="button" class="b" id="bpdf">Als PDF</button><button type="button" class="b" id="bk">Text kopieren</button><span class="sp"></span><button type="button" class="b" id="ab">Schließen</button><button class="b p">Speichern</button></div></form>`;
  const nimm = () => { b.anrede = $("ba").value; b.person = $("bp").value.trim(); b.adresse = $("bo").value.trim(); b.grund = $("bg").value.trim(); };
  const merke = async () => { nimm(); b.brief = { betreff: $("bb").value.trim(), text: $("bt").value.trim() }; const n = D.bewerbungen.findIndex((x) => x.id === b.id); n < 0 ? D.bewerbungen.push(b) : D.bewerbungen[n] = b; await sichern(); zeig(); };
  const raus = async (art) => { try { await merke(); const an_ = [b.firma, b.anrede && b.person ? `${b.anrede === "Herr" ? "Herrn" : "Frau"} ${b.person}` : b.person, ...(b.adresse || "").split("\n")].filter(Boolean);
    const r = await nativ("brief", { art, datei: `Anschreiben ${b.firma}`, von: [p.name, p.strasse, p.ort, p.tel, p.mail].filter(Boolean).join("\n"), an: an_.join("\n"), datum: `${p.ort.replace(/^\d{4,5}\s+/, "")}, ${R.lang(heute())}`, betreff: b.brief.betreff, text: `${b.brief.text}\n\nMit freundlichen Grüßen\n\n\n${p.name}` }); if (r) toast("Gespeichert."); } catch (e) { $("fehl").textContent = e.message || String(e); } };
  $("ab").onclick = () => d.close(); $("bw").onclick = () => raus("docx"); $("bpdf").onclick = () => raus("pdf");
  $("bk").onclick = async () => { try { await nativ("kopieren", { text: `${$("bt").value.trim()}\n\nMit freundlichen Grüßen\n${p.name}` }); toast("Kopiert."); } catch (e) { $("fehl").textContent = e.message || String(e); } };
  $("bneu").onclick = () => { nimm(); v = neu(); $("bb").value = v.betreff; $("bt").value = v.text; };
  d.querySelector("form").onsubmit = async (e) => { e.preventDefault(); await merke(); d.close(); toast("Gespeichert."); }; d.showModal();
}
// ---------- Trainer ----------
const TR = { typ: "", a: null };
function aufgabe() {
  const ks = Object.keys(R.TYPEN); TR.a = TR.a || R.aufgabe(TR.typ || ks[Math.floor(Math.random() * ks.length)]); const a = TR.a;
  $("auf").innerHTML = `<span class="tag">${R.TYPEN[a.typ]}</span><p class="frage">${esc(a.text)}</p><form class="zeile" id="af"><input id="ein" style="width:170px" autocomplete="off" aria-label="Deine Antwort"><span>${a.einheit}</span><button class="b p">Prüfen</button><button type="button" class="l" id="los">Lösung zeigen</button></form><div id="erg" role="status"></div>`;
  $("ein").focus();
  const ende = async (richtig, gezeigt) => { const x = D.trainer[a.typ] = D.trainer[a.typ] || { ok: 0, n: 0 }; x.n++; if (richtig) x.ok++; if (!gezeigt) geuebt(); TR.a = null;
    $("erg").innerHTML = `<p class="${richtig ? "ok" : "bad"}"><b>${richtig ? "Richtig." : gezeigt ? "So geht es:" : "Leider nicht. Richtig ist: " + (a.zeit ? R.uhr(a.loesung) : R.kurz(a.loesung)) + " " + a.einheit}</b></p><div class="weg">${a.weg.map((w) => `<p>${esc(w)}</p>`).join("")}</div><button class="b p" id="nx">Nächste Aufgabe</button>`;
    $("af").querySelectorAll("input,button").forEach((e) => e.disabled = true); $("nx").onclick = zeig; $("nx").focus(); await sichern(); };
  $("af").onsubmit = (e) => { e.preventDefault(); const p = R.pruefe(a, $("ein").value); p === null ? $("erg").innerHTML = `<p class="warn">Bitte ${a.zeit ? "eine Uhrzeit wie 14:30" : "eine Zahl wie 12,5"} eingeben.</p>` : ende(p); };
  $("los").onclick = () => ende(false, true);
}
// ---------- Karten ----------
const alle = () => [...KARTEN, ...D.eigene.map((e) => [e.id, e.vorn, e.hinten])];
const faellige = () => { const h = heute(); return alle().filter((k) => (D.karten[k[0]]?.faellig || h) <= h).sort((a, b) => (D.karten[a[0]]?.zuletzt || 0) - (D.karten[b[0]]?.zuletzt || 0)); };
// ---------- Haushaltsbuch ----------
const KAT = ["Lebensmittel", "Wohnen", "Auto und Fahrten", "Freizeit", "Kleidung", "Gesundheit", "Sonstiges"], BU = { m: heute().slice(0, 7) };
function monat(m) {
  const liste = D.buch.filter((x) => x.datum.startsWith(m)).sort((a, b) => a.datum < b.datum ? 1 : -1), s = (l) => l.reduce((a, x) => a + x, 0);
  const v = D.vertraege.filter((x) => (!x.ende || x.ende.slice(0, 7) >= m) && !(x.rate === "Ja" && x.beginn && x.beginn.slice(0, 7) > m)), fest = s(v.filter((x) => x.art === "Ausgabe").map((x) => R.proMonat(x.betrag, x.takt))), kat = {};
  if (fest) kat["Feste Posten"] = fest; liste.filter((x) => x.art === "Ausgabe").forEach((x) => kat[x.kat] = (kat[x.kat] || 0) + x.betrag);
  const ein = s(liste.filter((x) => x.art === "Einnahme").map((x) => x.betrag)) + s(v.filter((x) => x.art === "Einnahme").map((x) => R.proMonat(x.betrag, x.takt))), aus = s(Object.values(kat)); return { liste, fest, kat, ein, aus, rest: ein - aus };
}
// ---------- Dokumente ----------
const DARTEN = ["Rechnung", "Mahnung", "Vertrag", "Bescheid", "Lohn", "Kontoauszug", "Bescheinigung", "Brief"];
const DOKF = [["absender", "Absender", "text"], ["art", "Art", "wahl", DARTEN], ["datum", "Datum *", "datum"], ["frist", "Frist", "datum"], ["betrag", "Betrag in €", "geld"], ["notiz", "Notiz", "lang"]];
async function ablegen() {
  try { const p = await nativ("pdfWaehlen"); if (!p) return; toast("Lese das Dokument …");
    const text = await nativ("pdfText", { pfad: p }), g = R.erkenne(text, heute());
    formular("Vorschlag prüfen", DOKF, { id: id(), ...g, betrag: g.betrag != null ? Math.round(g.betrag * 100) : null, text: text.slice(0, 20000) }, async (r) => {
      r.pfad = await nativ("ablegen", { pfad: p, name: R.dateiname(r), art: r.art, jahr: r.datum.slice(0, 4) }); D.doks.push(r); await sichern(); zeig(); toast("Abgelegt."); });
    if (!text.trim()) toast("Kein Text erkannt, bitte selbst ausfüllen.");
  } catch (e) { toast(e.message || String(e)); }
}
const erinnern = () => nativ("erinnern", { liste: fristen().filter((x) => x.d >= heute()).slice(0, 30).map((x) => ({ titel: x.t, text: `${x.u} – Frist ${dat(x.d)}`, tage: [R.plusTage(x.d, -3), x.d] })) });

(async () => {
  try { const t = bruecke ? await nativ("laden") : localStorage.getItem(PROGRAMM); if (t) D = { ...structuredClone(LEER), ...JSON.parse(t) }; }
  catch (e) { gesperrt = true; toast("Deine Daten ließen sich nicht lesen. Es wird nichts überschrieben."); }
  zeig(); EI.start();
})();
