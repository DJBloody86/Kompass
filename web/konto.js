"use strict";
// Kontoauszug einlesen: Umsätze aus der CSV-Datei der Bank. Kein Zugriff aufs Konto, keine Zugangsdaten.
const KONTO = (() => {
  const glatt = (s) => String(s ?? "").replace(/[\u00a0\s]+/g, " ").trim();
  const norm = (s) => glatt(s).toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

  function zerlegen(text, trenn) {
    const aus = []; let z = [], f = "", q = false; text = text.replace(/^\ufeff/, "");
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"' && !f.trim()) { q = true; f = ""; }
      else if (c === trenn) { z.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; z.push(f); f = ""; if (z.some((x) => x.trim())) aus.push(z); z = []; }
      else f += c; }
    z.push(f); if (z.some((x) => x.trim())) aus.push(z); return aus;
  }
  // Betrag in Cent, null wenn keine Zahl
  function cent(s) {
    let t = glatt(s).replace(/[−–]/g, "-").replace(/EUR|€|\s|'/gi, ""); if (!/^[+-]?\d[\d.,]*-?$|^[+-]?[.,]\d+$/.test(t)) return null;
    const minus = t.startsWith("-") || t.endsWith("-"); t = t.replace(/[+-]/g, "");
    const k = Math.max(t.lastIndexOf(","), t.lastIndexOf(".")), hinten = t.length - k - 1, beide = t.includes(",") && t.includes(".");
    const n = k < 0 || (!beide && hinten === 3) ? +t.replace(/[.,]/g, "") : +(t.slice(0, k).replace(/[.,]/g, "") + "." + t.slice(k + 1));
    return Number.isFinite(n) ? Math.round(n * 100) * (minus ? -1 : 1) : null;
  }
  function datum(s) {
    const t = glatt(s); let m, j, mo, d;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t))) [, j, mo, d] = m; else if ((m = /^(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})(?!\d)/.exec(t))) [, d, mo, j] = m; else return "";
    j = +j; if (j < 100) j += 2000; const x = new Date(j, mo - 1, +d, 12);
    return x.getMonth() === mo - 1 && x.getDate() === +d ? R.iso(x) : "";
  }
  // Spaltennamen der Banken, die wichtigsten zuerst
  const SPALTEN = {
    datum: [/^buchungs(tag|datum)$/, /^buchung$/, /^booking date$/, /^completed date$/, /^datum des abschlusses$/, /^datum$/, /^date$/, /^buchungstag/, /^(wertstellung|valuta)/],
    betrag: [/^betrag$/, /^betrag ?[(\[]?(in )?(eur|€)[)\]]?$/, /^umsatz ?(in )?[(\[]?(eur|€)?[)\]]?$/, /^amount( ?\(eur\))?$/],
    soll: [/^soll$/], haben: [/^haben$/],
    name: [/^beguenstigter ?\/ ?(zahlungspflichtiger|auftraggeber)$/, /^name zahlungsbeteiligter$/, /^(auftraggeber|sender) ?\/ ?(empfaenger|beguenstigter)$/, /^empfaenger ?\/ ?(auftraggeber|zahlungspflichtiger)$/, /^partner name$/, /^payee$/, /^gegenkonto ?inhaber$/, /^empfaenger 1$/, /^description$/, /^beschreibung$/, /^name$/],
    an: [/^zahlungsempfaenger/], von: [/^zahlungspflichtige/],
    zweck: [/^verwendungszweck$/, /^payment reference$/, /^vorgang ?\/ ?verwendungszweck$/, /^buchungstext$/, /^verwendungszweck/],
    vorgang: [/^buchungstext$/, /^umsatzart$/, /^umsatztyp$/, /^vorgang$/, /^type$/, /^art$/], status: [/^info$/, /^status$/, /^state$/], waehrung: [/^waehrung$/, /^currency$/],
  };
  const spalten = (z) => { const k = z.map(norm), s = {}; for (const [n, l] of Object.entries(SPALTEN)) { s[n] = -1; for (const r of l) { const i = k.findIndex((x) => r.test(x)); if (i >= 0) { s[n] = i; break; } } } return s; };
  const brauchbar = (s) => s.datum >= 0 && (s.betrag >= 0 || (s.soll >= 0 && s.haben >= 0));

  function lesen(text) {
    let beste = null;
    for (const t of [";", ",", "\t"]) { const z = zerlegen(text, t), i = z.slice(0, 40).findIndex((x) => x.length > 2 && brauchbar(spalten(x))); if (i >= 0) { beste = { z, i, s: spalten(z[i]) }; break; } }
    if (!beste) throw new Error("In dieser Datei habe ich keine Umsätze gefunden. Bitte im Online-Banking die Umsätze als CSV-Datei herunterladen.");
    const { z, i, s } = beste, aus = [], weg = { offen: 0, fremd: 0, unlesbar: 0 }, zahl = {};
    // Ältere Dateien der Volksbanken: Betrag ohne Vorzeichen, daneben eine Spalte mit S oder H
    const zeilen = z.slice(i + 1), sh = s.betrag >= 0 ? z[i].findIndex((_, k) => zeilen.length && zeilen.every((x) => x.length < z[i].length || /^[SH]$/.test(glatt(x[k])))) : -1;
    for (const x of zeilen) {
      const f = (k) => k >= 0 ? glatt(x[k]) : ""; if (x.length < 3) continue;
      if (/vorgemerkt|pending|ausstehend|reverted|declined|storniert$/i.test(f(s.status)) || /^offen$/i.test(f(s.datum))) { weg.offen++; continue; }
      const d = datum(f(s.datum)); let b;
      if (s.betrag >= 0) { b = cent(f(s.betrag)); if (b != null && sh >= 0) b = Math.abs(b) * (f(sh) === "S" ? -1 : 1); }
      else { const so = cent(f(s.soll)), ha = cent(f(s.haben)); b = so || ha ? Math.abs(ha || 0) - Math.abs(so || 0) : null; }
      if (!d || b == null) { if (f(s.datum) && !/saldo|kontostand/i.test(x.join(" "))) weg.unlesbar++; continue; }
      if (f(s.waehrung) && !/^(EUR|€|Euro)$/i.test(f(s.waehrung))) { weg.fremd++; continue; }
      if (!b) continue;
      let zweck = f(s.zweck), name = s.an >= 0 || s.von >= 0 ? f(b < 0 ? s.an : s.von) : f(s.name); const vorgang = s.vorgang === s.zweck ? "" : f(s.vorgang);
      const c = /(?:Auftraggeber|Empfänger|Zahlungspflichtiger)\s*:\s*(.+?)\s*(?:Kto\/IBAN|BLZ\/BIC|Buchungstext)\s*:/i.exec(zweck);   // comdirect
      if (c && !name) name = c[1]; zweck = zweck.replace(/^.*?Buchungstext\s*:\s*/i, "");
      const grund = [d, b, norm(name), norm(zweck)].join("|"), n = zahl[grund] = (zahl[grund] || 0) + 1;
      aus.push({ key: hash(grund + "|" + n), datum: d, betrag: Math.abs(b), art: b < 0 ? "Ausgabe" : "Einnahme", name: schoen(name || zweck || vorgang), zweck, vorgang });
    }
    if (!aus.length) throw new Error("In dieser Datei stehen keine gebuchten Umsätze.");
    return { liste: aus.sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0), weg };
  }
  function hash(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
  const schoen = (s) => glatt(s).split("//")[0].replace(/\s+sagt danke.*$/i, "").trim().slice(0, 60) || "Ohne Namen";
  const wer = (u) => norm(/^paypal/i.test(u.name) ? "paypal " + u.zweck : u.name).replace(/[^a-z&]+/g, " ").trim();        // für gemerkte Kategorien: ohne Filialnummern

  const REGELN = [
    ["Lebensmittel", /\b(rewe|edeka|aldi|lidl|netto|penny|kaufland|norma|tegut|nahkauf|globus|marktkauf|hit markt|denns|alnatura|baeckerei|backhaus|backwerk|metzgerei|fleischerei|getraenke\w*|supermarkt)\b/],
    ["Auto und Fahrten", /\b(shell|aral|esso|jet|total ?energies|agip|eni|avia|omv|hem|star tankstelle|\w*tankstelle|tanken|db vertrieb|deutsche bahn|flixbus|adac|kfz\w*|autohaus|werkstatt|atu|parkhaus|parken|easypark|vab|rmv|mvv|tuev|dekra|uber|bolt)\b/],
    ["Freizeit", /\b(netflix|spotify|disney\w*|steam\w*|valve|playstation|nintendo|xbox|epic games|roblox|dazn|sky|kino\w*|cinema\w*|mcdonald\w*|burger king|kfc|subway|restaurant|pizz\w+|doener|lieferando|fitness\w*|mcfit|eventim|schwimmbad|hotel|booking|airbnb)\b/],
    ["Kleidung", /\b(h ?& ?m|c ?& ?a|kik|zalando|deichmann|takko|nkd|ernsting\w*|new yorker|primark|zara|jack ?& ?jones|snipes|foot locker|adler mode\w*|textil\w*|schuh\w*)\b/],
    ["Gesundheit", /\b(\w*apotheke\w*|dm drogerie\w*|dm[- ]drogerie\w*|dm fil\w*|rossmann|mueller drogerie|arzt\w*|zahnarzt\w*|praxis|klinik\w*|optik\w*|fielmann|apollo|sanitaetshaus|krankenkasse|aok|barmer)\b/],
    ["Wohnen", /\b(\w*miete|nebenkosten|hausverwaltung|wohnbau\w*|stadtwerke|strom|erdgas|gas|energie|e\.?on|vattenfall|enbw|telekom|vodafone|o2|telefonica|1&1|rundfunk\w*|ard zdf|ikea|obi|bauhaus|hornbach|toom|hagebau\w*|xxxlutz|poco|roller|jysk)\b/],
  ];
  const suche = (t) => (REGELN.find(([, r]) => r.test(t)) || [])[0];
  const kategorie = (u, gemerkt = {}) => gemerkt[wer(u)] || (/^paypal/i.test(u.name) ? suche(norm(u.zweck)) : suche(norm(u.name)) || suche(norm(u.zweck))) || "Sonstiges";

  const FUELL = new Set(["fuer", "und", "der", "die", "das", "von", "gmbh", "rate", "raten", "monatlich", "feste", "kredit", "vertrag", "versicherung", "konto", "bank", "handy", "auto", "geld"]);
  const worte = (s) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !FUELL.has(w));
  // Was ist neu, was schon als fester Posten oder von Hand eingetragen?
  function einordnen(liste, D) {
    const g = D.konto?.gesehen || {}, drin = new Set(D.buch.map((x) => x.umsatz).filter(Boolean)), hand = D.buch.filter((x) => !x.umsatz), handWeg = new Set(), belegt = new Set();
    const aus = liste.map((u) => ({ ...u, kat: u.art === "Einnahme" ? "Sonstiges" : kategorie(u, D.konto?.regeln), gruppe: "neu", grund: "", an: true }));
    const setze = (u, gruppe, grund) => Object.assign(u, { gruppe, grund, an: false });
    aus.forEach((u) => { if (drin.has(u.key)) { setze(u, "drin", "schon eingelesen"); u.fest = true; } else if (g[u.key]) setze(u, "drin", "beim letzten Mal ausgelassen"); });
    aus.forEach((u) => { if (u.gruppe !== "neu") return; const h = hand.find((x) => !handWeg.has(x.id) && x.art === u.art && x.betrag === u.betrag && Math.abs(R.tageBis(x.datum, u.datum)) <= 4);
      if (h) { handWeg.add(h.id); setze(u, "drin", "schon von Hand eingetragen" + (h.text ? `: ${h.text}` : "")); } });
    // erst nach Namen, dann nach genau gleichem Betrag; jeder feste Posten höchstens einmal im Monat
    for (const genau of [true, false]) for (const v of D.vertraege) for (const u of aus) {
      const m = u.datum.slice(0, 7), k = v.id + m; if (u.gruppe !== "neu" || v.art !== u.art || belegt.has(k) || v.ende && v.ende.slice(0, 7) < m || v.rate === "Ja" && v.beginn && v.beginn.slice(0, 7) > m) continue;
      const t = " " + worte(u.name + " " + u.zweck).join(" ") + " ", name = worte(v.name).some((w) => t.includes(w.length > 4 ? w : ` ${w} `));
      if (genau ? name && Math.abs(u.betrag - v.betrag) <= v.betrag * 0.15 : u.betrag === v.betrag && !["Lebensmittel", "Kleidung"].includes(kategorie(u))) { belegt.add(k); setze(u, "fest", v.name); }
    }
    aus.forEach((u) => { if (u.gruppe === "neu" && /umbuchung|uebertrag|eigenuebertrag/.test(norm(u.vorgang + " " + u.zweck + " " + u.name))) { u.grund = "Umbuchung zwischen eigenen Konten?"; u.an = false; } });
    return aus;
  }
  return { zerlegen, cent, datum, lesen, kategorie, einordnen, wer };
})();

// ---------- Seite „Kontoauszug“ ----------
const KS = { liste: null, weg: null, datei: "" };
const mehrzahl = (n, e, m) => `${n} ${n === 1 ? e : m}`;
function kontoSeite() {
  const K = D.konto = { gesehen: {}, regeln: {}, letzter: null, ...D.konto };
  if (!KS.liste) {
    const l = K.letzter && D.buch.filter((x) => x.import === K.letzter.id).length ? K.letzter : null;
    $("main").innerHTML = kopf("Kontoauszug einlesen", "Umsätze aus einer Datei deiner Bank übernehmen.") + `<section class="card"><h2>So geht es</h2><ol style="margin:0 0 14px;padding-left:20px"><li>Melde dich im Browser beim Online-Banking an und öffne deine Umsätze.</li><li>Lade sie als <b>CSV</b> herunter. Der Knopf heißt meist „Exportieren“ oder „Download“. Gibt es mehrere, nimm „CSV-CAMT“.</li><li>Wähle die Datei hier aus. Du prüfst alles, bevor etwas gespeichert wird.</li></ol><button class="b p" id="kwahl">Datei auswählen</button><p class="mut" style="margin:14px 0 0">Das Haushaltsbuch hat keinen Zugriff auf dein Konto. Es liest nur diese Datei, und alles bleibt auf diesem Mac.</p></section>` +
      (l ? `<section class="card"><h2>Zuletzt eingelesen</h2><div class="zeile"><span>${dat(l.am)}: ${mehrzahl(D.buch.filter((x) => x.import === l.id).length, "Eintrag", "Einträge")} aus „${esc(l.datei)}“</span><span class="sp"></span><button class="l d" id="kzur">Rückgängig machen</button></div></section>` : "");
    $("kwahl").onclick = async () => { try { const r = await nativ("csvWaehlen"); if (!r) return; kontoLaden(r.text, r.name); } catch (e) { toast(e.message || String(e)); } };
    if (l) $("kzur").onclick = async (e) => { const b = e.target; if (!b.dataset.sicher) { b.dataset.sicher = 1; b.textContent = "Wirklich alle entfernen?"; return; }
      const n = D.buch.length; D.buch = D.buch.filter((x) => x.import !== l.id); for (const k in K.gesehen) if (K.gesehen[k] === l.id) delete K.gesehen[k];
      K.letzter = null; await sichern(); zeig(); toast(`${mehrzahl(n - D.buch.length, "Eintrag", "Einträge")} entfernt.`); };
    return;
  }
  const L = KS.liste, zeile = (u) => { const i = L.indexOf(u); return `<tr><td><input type="checkbox" data-i="${i}"${u.an ? " checked" : ""}${u.fest ? " disabled" : ""} aria-label="${esc(u.name)} übernehmen"></td><td>${dat(u.datum)}</td><td><b>${esc(u.name)}</b>${u.grund ? `<br><span class="${u.gruppe === "neu" ? "warn" : "mut"}">${u.gruppe === "fest" ? "gehört zu „" + esc(u.grund) + "“" : esc(u.grund)}</span>` : ""}${u.zweck && u.zweck !== u.name ? `<br><span class="mut">${esc(u.zweck.slice(0, 90))}</span>` : ""}</td><td>${u.art === "Ausgabe" ? `<select data-k="${i}" aria-label="Kategorie für ${esc(u.name)}">${KAT.map((k) => `<option${k === u.kat ? " selected" : ""}>${k}</option>`).join("")}</select>` : '<span class="mut">Einnahme</span>'}</td><td class="r ${u.art === "Einnahme" ? "ok" : ""}">${u.art === "Einnahme" ? "+" : "−"}${eur(u.betrag)}</td></tr>`; };
  const g = (n) => L.filter((u) => u.gruppe === n), tab = (l) => `<table>${l.map(zeile).join("")}</table>`, neu = g("neu"), fest = g("fest"), drin = g("drin"), w = KS.weg;
  const weg = [w.offen && mehrzahl(w.offen, "noch nicht gebuchter Umsatz", "noch nicht gebuchte Umsätze"), w.fremd && `${w.fremd} in fremder Währung`, w.unlesbar && mehrzahl(w.unlesbar, "unlesbare Zeile", "unlesbare Zeilen")].filter(Boolean).join(", ");
  $("main").innerHTML = kopf("Umsätze prüfen", `${esc(KS.datei)}: ${mehrzahl(L.length, "Umsatz", "Umsätze")} vom ${dat(L[L.length - 1].datum)} bis ${dat(L[0].datum)}`) +
    `<section class="card" style="position:sticky;top:-26px;z-index:2"><div class="zeile"><span id="ksum"></span><span class="sp"></span><button class="b" id="kab">Abbrechen</button><button class="b p" id="kok"></button></div>${weg ? `<p class="warn" style="margin:8px 0 0">Nicht dabei: ${weg}.</p>` : ""}</section>
    <section class="card"><h2>Neu (${neu.length})</h2>${neu.length ? `<p class="mut" style="margin:0 0 8px">Stimmt eine Kategorie nicht, ändere sie. Das Haushaltsbuch merkt sich das für diesen Namen.</p>${tab(neu)}` : '<p class="leer">Nichts Neues in dieser Datei.</p>'}</section>
    ${fest.length ? `<section class="card"><h2>Schon als fester Posten drin (${fest.length})</h2><p class="mut" style="margin:0 0 8px">Diese zählen jeden Monat schon mit. Nur ankreuzen, wenn die Zuordnung falsch ist.</p>${tab(fest)}</section>` : ""}
    ${drin.length ? `<details class="card"><summary>Schon eingetragen oder ausgelassen (${drin.length})</summary>${tab(drin)}</details>` : ""}`;
  const summe = () => { const a = L.filter((u) => u.an), s = (art) => a.filter((u) => u.art === art).reduce((x, u) => x + u.betrag, 0); $("ksum").innerHTML = `Ausgewählt: <b>+${eur(s("Einnahme"))}</b> Einnahmen, <b>−${eur(s("Ausgabe"))}</b> Ausgaben`; $("kok").textContent = a.length ? `${mehrzahl(a.length, "Eintrag", "Einträge")} übernehmen` : "Übernehmen"; $("kok").disabled = !a.length; };
  $("main").querySelectorAll("[data-i]").forEach((e) => e.onchange = () => { L[e.dataset.i].an = e.checked; summe(); });
  $("main").querySelectorAll("[data-k]").forEach((e) => e.onchange = () => { const u = L[e.dataset.k], n = KONTO.wer(u); L.forEach((x, i) => { if (x.art === "Ausgabe" && (x === u || n && KONTO.wer(x) === n)) { x.kat = e.value; x.geaendert = true; const s = $("main").querySelector(`[data-k="${i}"]`); if (s) s.value = e.value; } }); });
  $("kab").onclick = () => { KS.liste = null; zeig(); };
  $("kok").onclick = async () => { $("kok").disabled = true; const nr = id(), a = L.filter((u) => u.an && !u.fest);
    a.forEach((u) => D.buch.push({ id: id(), datum: u.datum, text: u.name, betrag: u.betrag, art: u.art, kat: u.kat, umsatz: u.key, import: nr }));
    L.forEach((u) => { if (!K.gesehen[u.key] || u.an) K.gesehen[u.key] = nr; if (u.geaendert && KONTO.wer(u)) K.regeln[KONTO.wer(u)] = u.kat; });
    K.letzter = { id: nr, am: heute(), datei: KS.datei }; BU.m = a[0].datum.slice(0, 7); KS.liste = null; await sichern(); geh("buch"); toast(`${mehrzahl(a.length, "Eintrag", "Einträge")} übernommen.`); };
  summe();
}
function kontoLaden(text, name) { const r = KONTO.lesen(text); KS.liste = KONTO.einordnen(r.liste, D); KS.weg = r.weg; KS.datei = name; zeig(); $("main").scrollTop = 0; }
