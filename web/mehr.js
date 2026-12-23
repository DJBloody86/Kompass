"use strict";
// Quiz mit Auswahlfragen (Prüfungstrainer, Länder und Häfen, Grammatik), Gespräche, Interviewkarten und Lebenslauf
const sitztSchon = (stand, k) => (stand[k]?.fach || 0) >= 2;
const themenKarten = (l, knopf) => `<div class="grid">${l.map((t) => `<section class="card"><h2>${esc(t.name)}</h2><p class="mut" style="margin:0 0 8px">${t.g} von ${t.n} sitzen</p><div class="balken" style="margin-bottom:12px"><i style="width:${t.g / t.n * 100}%"></i></div><button class="b p" data-t="${t.k}" aria-label="${esc(t.name)} üben">${knopf}</button></section>`).join("")}</div>`;
const Q = (() => {
  let q = null, uhr = null;
  // o: { seite, titel, unter, stand, fragen: [{ k, frage, opt, richtig, erkl, ton }], minuten?, nochmal }
  function start(o) { if (q?.minuten && !q.ende) { toast("Deine Probeprüfung läuft noch. Gib sie zuerst ab oder brich sie ab."); return geh(q.seite); } clearInterval(uhr); q = { ...o, i: 0, wahl: [], fertig: false }; if (o.minuten) { q.bis = Date.now() + o.minuten * 60000; uhr = setInterval(tick, 1000); } zeig(); $("main").scrollTop = 0; }
  const rest = () => Math.max(0, Math.ceil((q.bis - Date.now()) / 1000)), zeitText = () => `${Math.floor(rest() / 60)}:${String(rest() % 60).padStart(2, "0")}`;
  function tick() { if (!q?.bis || q.ende) return clearInterval(uhr); if (!rest()) return abgeben(); if ($("uhr")) $("uhr").textContent = zeitText(); }
  const merke = (f, ok) => { q.stand[f.k] = R.karteWeiter(q.stand[f.k], ok, heute()); geuebt(); };
  async function abgeben() {
    clearInterval(uhr); q.ende = true; const ok = q.fragen.filter((f, i) => q.wahl[i] === f.richtig).length;
    if (q.minuten) { q.fragen.forEach((f, i) => q.wahl[i] != null && merke(f, q.wahl[i] === f.richtig)); D.pruefungen.unshift({ d: heute(), ok, n: q.fragen.length }); D.pruefungen.length = Math.min(D.pruefungen.length, 20); await sichern(); }
    if (seite === q.seite) { zeig(); $("main").scrollTop = 0; }
  }
  function frage() {
    const f = q.fragen[q.i], n = q.fragen.length, w = q.wahl[q.i], auf = !q.minuten && q.fertig, ok = q.fragen.filter((x, i) => q.wahl[i] === x.richtig).length;
    $("main").innerHTML = kopf(esc(q.titel), esc(q.unter), `<button class="b" id="raus">${q.minuten ? "Prüfung abbrechen" : "Übung beenden"}</button>`) +
      `<section class="card"><div class="zeile mut"><span>Frage ${q.i + 1} von ${n}</span><span class="sp"></span><span>${q.minuten ? `Restzeit <b id="uhr">${zeitText()}</b>` : ok + " richtig"}</span></div><div class="balken" style="margin:8px 0 18px"><i style="width:${(q.minuten ? q.wahl.filter((x) => x != null).length : q.i + (auf ? 1 : 0)) / n * 100}%"></i></div>
      <p class="frage"><b>${esc(f.frage)}</b></p><div class="wahl">${f.opt.map((o, i) => `<button class="a${auf ? (o === f.richtig ? " gut" : o === w ? " falsch" : "") : o === w ? " gewaehlt" : ""}" data-o="${i}"${auf ? " disabled" : ""}${q.minuten ? ` aria-pressed="${o === w}"` : ""}>${esc(o)}</button>`).join("")}</div>
      ${auf ? `<div class="weg" role="status"><p class="${w === f.richtig ? "ok" : "bad"}"><b>${w === f.richtig ? "Richtig!" : "Leider nicht. Richtig ist: " + esc(f.richtig)}</b></p>${f.erkl ? `<p>${esc(f.erkl)}</p>` : ""}</div>` : ""}
      <div class="zeile" style="margin-top:14px">${q.minuten ? `<button class="b" id="zurueck"${q.i ? "" : " disabled"}>Zurück</button>` : auf && f.ton ? `<button class="b" id="ton">🔊 Anhören</button>` : ""}<span class="sp"></span>${q.minuten ? (q.i + 1 < n ? '<button class="b p" id="weiter">Weiter</button>' : "") + '<button class="b" id="ab_">Abgeben</button>' : auf ? `<button class="b p" id="weiter">${q.i + 1 < n ? "Weiter" : "Zum Ergebnis"}</button>` : ""}</div></section>`;
    $("raus").onclick = (e) => { if (q.minuten && !e.target.dataset.sicher) { e.target.dataset.sicher = 1; e.target.textContent = "Wirklich abbrechen?"; return; } aus(); };
    $("main").querySelectorAll("[data-o]").forEach((b) => b.onclick = async () => { const o = f.opt[+b.dataset.o]; if (q.fertig && !q.minuten) return; q.wahl[q.i] = o; if (!q.minuten) { q.fertig = true; merke(f, o === f.richtig); await sichern(); } zeig(); (q.minuten ? null : $("weiter"))?.focus(); });
    if ($("ton")) $("ton").onclick = () => E.sprich(f.ton);
    if ($("zurueck")) $("zurueck").onclick = () => { q.i--; zeig(); };
    if ($("weiter")) $("weiter").onclick = () => { q.fertig = false; if (q.i + 1 < n) { q.i++; zeig(); } else abgeben(); };
    if ($("ab_")) $("ab_").onclick = (e) => { const leer = n - q.fragen.filter((_, i) => q.wahl[i] != null).length; if (leer && !e.target.dataset.sicher) { e.target.dataset.sicher = 1; e.target.textContent = `Noch ${leer} offen, trotzdem abgeben?`; return; } abgeben(); };
  }
  function ergebnis() {
    const n = q.fragen.length, f = q.fragen.map((x, i) => ({ ...x, w: q.wahl[i] })), ok = f.filter((x) => x.w === x.richtig).length, p = ok / n * 100, falsch = f.filter((x) => x.w !== x.richtig), note = R.note(p);
    $("main").innerHTML = kopf(esc(q.titel), esc(q.unter)) + `<section class="card"><p class="gross">${ok} von ${n} richtig</p>${q.minuten ? `<p><b class="${p >= 50 ? "ok" : "bad"}">${R.de(p, 0)} %, Note ${note}: ${p >= 50 ? "bestanden" : "nicht bestanden"}</b><br><span class="mut">Note nach dem üblichen IHK-Schlüssel, bestanden ab 50 %.</span></p>` : `<p class="mut">${ok === n ? "Alles richtig, super!" : p >= 70 ? "Gut gemacht." : "Übung macht den Meister. Schau dir die Antworten unten noch einmal an."}</p>`}<div class="zeile"><button class="b p" id="neu">${q.minuten ? "Neue Probeprüfung" : "Nächste Runde"}</button><button class="b" id="zur">Zu den Themen</button></div></section>` +
      (falsch.length ? `<section class="card"><h2>Noch einmal ansehen</h2>${falsch.map((x) => `<div class="weg"><p><b>${esc(x.frage)}</b></p><p class="ok">${esc(x.richtig)}</p><p class="mut">Deine Antwort: ${x.w == null ? "keine" : esc(x.w)}</p>${x.erkl ? `<p>${esc(x.erkl)}</p>` : ""}</div>`).join("")}</section>` : "");
    $("neu").onclick = () => q.nochmal(); $("zur").onclick = aus;
  }
  const aus = () => { clearInterval(uhr); q = null; zeig(); };
  return { start, an: (s) => q?.seite === s, zeig: () => q.ende ? ergebnis() : frage(), _q: () => q };
})();

// ---------- Prüfungstrainer ----------
const PT = (() => {
  const mach = (f) => ({ k: f[0], frage: f[0], opt: R.mische(f.slice(1, 5)), richtig: f[1], erkl: f[5] }), alle = () => Object.values(PRUEFUNG).flatMap((t) => t.f);
  const ueben = (t) => Q.start({ seite: "pruefung", titel: "Prüfungstrainer", unter: t ? PRUEFUNG[t].name : "Alle Themen", stand: D.pruefung, fragen: R.enRunde(t ? PRUEFUNG[t].f : alle(), D.pruefung, heute()).map(mach), nochmal: () => ueben(t) });
  // Probeprüfung: aus jedem Thema gleich viele, der Rest zufällig
  const test = () => { const n = 30, th = Object.values(PRUEFUNG), je = Math.floor(n / th.length), l = th.flatMap((t) => R.mische(t.f).slice(0, je)); for (const f of R.mische(alle())) if (l.length < n && !l.includes(f)) l.push(f);
    Q.start({ seite: "pruefung", titel: "Probeprüfung", unter: "30 Fragen in 45 Minuten. Die Lösungen siehst du am Ende.", stand: D.pruefung, fragen: R.mische(l).map(mach), minuten: 45, nochmal: test }); };
  function zeigen() {
    if (Q.an("pruefung")) return Q.zeig();
    $("main").innerHTML = kopf("Prüfungstrainer", "Eigene Übungsfragen mit Erklärung, keine echten IHK-Aufgaben. Gesetze können sich ändern, im Zweifel gilt dein Unterricht.", '<button class="b" id="alle">Alle Themen üben</button>') +
      `<section class="card"><div class="zeile"><div><h2>Probeprüfung</h2><p class="mut" style="margin:0">30 Fragen aus allen Themen, 45 Minuten, mit Note.</p></div><span class="sp"></span><button class="b p" id="test">Probeprüfung starten</button></div>${D.pruefungen.length ? `<table style="margin-top:10px">${D.pruefungen.slice(0, 5).map((x) => `<tr><td>${dat(x.d)}</td><td>${x.ok} von ${x.n} richtig</td><td class="r">${R.de(x.ok / x.n * 100, 0)} %, Note ${R.note(x.ok / x.n * 100)}</td></tr>`).join("")}</table>` : ""}</section>` +
      themenKarten(Object.entries(PRUEFUNG).map(([k, t]) => ({ k, name: t.name, n: t.f.length, g: t.f.filter((f) => sitztSchon(D.pruefung, f[0])).length })), "Üben");
    $("alle").onclick = () => ueben(null); $("test").onclick = test; $("main").querySelectorAll("[data-t]").forEach((b) => b.onclick = () => ueben(b.dataset.t));
  }
  return { zeig: zeigen };
})();

// ---------- Länder und Häfen ----------
const GE = (() => {
  // Jede Karte: [Kennung, Frage, richtig, andere Antworten]
  const karten = (t) => { const T = GEO[t], seite = (i) => [...new Set(T.w.map((w) => w[i]))]; return T.w.flatMap((w) => [[`${t}:${w[0]}`, T.vor.replace("{x}", w[0]), w[1], seite(1)], ...(T.rueck ? [[`${t}<${w[0]}`, T.rueck.replace("{x}", w[1]), w[0], seite(0)]] : [])]); };
  const ueben = (t) => Q.start({ seite: "geo", titel: "Länder und Häfen", unter: t ? GEO[t].name : "Alle Themen", stand: D.geo, nochmal: () => ueben(t),
    fragen: R.enRunde(t ? karten(t) : Object.keys(GEO).flatMap(karten), D.geo, heute()).map(([k, frage, richtig, l]) => ({ k, frage, richtig, opt: R.mische([richtig, ...R.mische(l.filter((x) => x !== richtig)).slice(0, 3)]) })) });
  function zeigen() {
    if (Q.an("geo")) return Q.zeig();
    $("main").innerHTML = kopf("Länder und Häfen", "Hauptstädte, Seehäfen, Flughäfen und Länderkennzeichen. Jede Runde hat 10 Fragen.", '<button class="b p" id="alle">Alle Themen üben</button>') +
      themenKarten(Object.entries(GEO).map(([k, t]) => { const c = karten(k); return { k, name: t.name, n: c.length, g: c.filter((x) => sitztSchon(D.geo, x[0])).length }; }), "Üben");
    $("alle").onclick = () => ueben(null); $("main").querySelectorAll("[data-t]").forEach((b) => b.onclick = () => ueben(b.dataset.t));
  }
  return { zeig: zeigen, karten };
})();

// ---------- Englisch: Grammatik und Gespräche ----------
const grammatik = (t) => Q.start({ seite: "englisch", titel: "Grammatik", unter: GRAMMATIK[t].name, stand: D.grammatik, nochmal: () => grammatik(t),
  fragen: R.enRunde(GRAMMATIK[t].f, D.grammatik, heute()).map((f) => ({ k: f[0], frage: f[0], opt: R.mische(f.slice(1, 4)), richtig: f[1], erkl: f[4], ton: f[1].split(" … ").reduce((s, w) => s.replace("___", w), f[0]) })) });
const GS = (() => {
  let g = null;
  const start = (k) => { g = { k, i: 0, fehler: 0, falsch: [], opt: null, da: false, de: false }; zeig(); $("main").scrollTop = 0; setTimeout(() => g?.k === k && E.sprich(GESPRAECHE[k].s[0].en), 250); };
  function zeigen() {
    const G = GESPRAECHE[g.k], s = G.s[g.i], ende = !s; if (s && !g.opt) g.opt = R.mische(s.a);
    const blase = (t, ich) => `<p style="max-width:75%;margin:0 0 10px ${ich ? "auto" : "0"};padding:9px 13px;border-radius:12px;background:var(${ich ? "--accs" : "--bg"});border:1px solid var(--line)">${esc(t)}</p>`;
    $("main").innerHTML = kopf(esc(G.name), esc(G.rolle), '<button class="b" id="raus">Gespräch beenden</button>') + `<section class="card">${G.s.slice(0, g.i).map((x) => blase(x.en) + blase(x.a[0], true)).join("")}` + (ende ? `<h2>Geschafft!</h2><p class="mut">${g.fehler ? `${g.fehler} Mal war es nicht gleich die passende Antwort. Lies das Gespräch oben noch einmal laut.` : "Jede Antwort hat gleich gepasst."}</p><div class="zeile"><button class="b p" id="neu">Noch einmal</button><button class="b" id="zur">Zu den Themen</button></div>` :
      `${blase(s.en)}<div class="zeile" style="margin-bottom:12px"><button class="b" id="ton">🔊 Anhören</button><button class="l" id="de">${g.de ? esc(s.de) : "Übersetzung zeigen"}</button></div>${g.da ? `${blase(s.a[0], true)}<div class="weg" role="status"><p class="ok"><b>Passt!</b></p><p>${esc(s.w)}</p></div><div class="zeile"><button class="b" id="ich">🔊 Deine Antwort</button><span class="sp"></span><button class="b p" id="weiter">Weiter</button></div>` : `<p class="mut">Was antwortest du?</p><div class="wahl">${g.opt.map((o, i) => `<button class="a${g.falsch.includes(o) ? " falsch" : ""}" data-o="${i}"${g.falsch.includes(o) ? " disabled" : ""}>${esc(o)}</button>`).join("")}</div>`}`) + "</section>";
    const aus = () => { g = null; zeig(); }; $("raus").onclick = aus;
    if (ende) { $("neu").onclick = () => start(g.k); $("zur").onclick = aus; return; }
    $("ton").onclick = () => E.sprich(s.en); $("de").onclick = () => { g.de = true; zeig(); };
    if (g.da) { $("ich").onclick = () => E.sprich(s.a[0]); $("weiter").onclick = () => { g.i++; g.opt = null; g.falsch = []; g.da = g.de = false; zeig(); const n = G.s[g.i]; if (n) E.sprich(n.en); }; $("weiter").focus(); }
    $("main").querySelectorAll("[data-o]").forEach((b) => b.onclick = async () => { const o = g.opt[+b.dataset.o]; if (o === s.a[0]) { g.da = true; geuebt(); if (g.i + 1 === G.s.length) D.gespraeche[g.k] = heute(); await sichern(); } else { g.falsch.push(o); g.fehler++; toast("Das passt hier nicht. Versuch es noch einmal."); } zeig(); });
  }
  return { start, an: () => !!g, zeig: zeigen };
})();

// ---------- Vorstellungsgespräch auf Deutsch ----------
const IV = (() => {
  let i = null, folge = [];
  const feld = (n) => `<label>Meine Antwort in Stichworten<textarea rows="4" id="iva" data-n="${n}">${esc(D.interview[INTERVIEW[n][0]] || "")}</textarea></label>`;
  const merke = async () => { const a = $("iva"); if (!a) return; const k = INTERVIEW[+a.dataset.n][0], v = a.value.trim(); if ((D.interview[k] || "") === v) return; v ? D.interview[k] = v : delete D.interview[k]; await sichern(); };
  function zeigen() {
    if (i != null) {
      const n = folge[i], [f, tipp] = INTERVIEW[n];
      $("main").innerHTML = kopf("Vorstellungsgespräch", "Antworte zuerst laut, dann schau dir den Tipp an.", '<button class="b" id="raus">Beenden</button>') + `<section class="card"><p class="mut" style="margin:0">Frage ${i + 1} von ${folge.length}</p><p class="frage"><b>${esc(f)}</b></p><button class="b" id="auf">Tipp und meine Antwort zeigen</button><div id="tip" hidden><div class="weg"><p>${esc(tipp)}</p></div>${feld(n)}</div><div class="zeile" style="margin-top:14px"><span class="sp"></span><button class="b p" id="weiter">${i + 1 < folge.length ? "Nächste Frage" : "Fertig"}</button></div></section>`;
      $("auf").onclick = () => { $("tip").hidden = false; $("auf").hidden = true; }; $("iva").onchange = merke;
      $("raus").onclick = async () => { await merke(); i = null; zeig(); }; $("weiter").onclick = async () => { await merke(); geuebt(); await sichern(); i = i + 1 < folge.length ? i + 1 : null; zeig(); if (i == null) toast("Gut geübt!"); };
      return;
    }
    const da = INTERVIEW.filter((x) => D.interview[x[0]]).length;
    $("main").innerHTML = kopf("Vorstellungsgespräch", `Typische Fragen mit Tipps. Du hast ${da} von ${INTERVIEW.length} Antworten vorbereitet.`, '<button class="b p" id="los">Gespräch üben</button>') + INTERVIEW.map(([f, t], n) => `<details class="card" data-n="${n}"><summary><b>${esc(f)}</b>${D.interview[f] ? ' <span class="tag">vorbereitet</span>' : ""}</summary><div class="weg"><p>${esc(t)}</p></div><label>Meine Antwort in Stichworten<textarea rows="3">${esc(D.interview[f] || "")}</textarea></label></details>`).join("");
    $("los").onclick = () => { folge = R.mische(INTERVIEW.map((_, n) => n)).slice(0, 6); i = 0; zeig(); };
    $("main").querySelectorAll("details textarea").forEach((a) => a.onchange = async () => { const k = INTERVIEW[+a.closest("details").dataset.n][0], v = a.value.trim(); v ? D.interview[k] = v : delete D.interview[k]; await sichern(); toast("Gespeichert."); });
  }
  return { zeig: zeigen };
})();

// ---------- Lebenslauf ----------
function lebenslaufSeite() {
  const p = D.profil, l = D.lebenslauf, st = R.stationen(D.stationen);
  const e = eintrag("stationen", "Station", [["art", "Art", "wahl", R.STATIONEN], ["was", "Beruf, Tätigkeit oder Abschluss *", "text"], ["wo", "Firma oder Schule, Ort", "text"], ["von", "Von (Monat/Jahr) *", "text"], ["bis", "Bis (leer = heute)", "text"], ["details", "Aufgaben, eine je Zeile (freiwillig)", "lang"]], () => ({ art: R.STATIONEN[0] }), (r) => {
    const v = R.monatJahr(r.von), b = r.bis ? R.monatJahr(r.bis) : ""; if (!v) return "„Von“ bitte als Monat und Jahr eintragen, zum Beispiel 09/2019."; if (b === null) return "„Bis“ bitte als Monat und Jahr eintragen oder leer lassen.";
    if (b && R.mjWert(b, true) < R.mjWert(v)) return "Das Ende liegt vor dem Anfang."; r.von = v; r.bis = b; return ""; });
  const pers = () => formular("Persönliches und Kenntnisse", [["geb", "Geburtsdatum", "datum"], ["gebort", "Geburtsort", "text"], ["staat", "Staatsangehörigkeit", "text"], ["familie", "Familienstand (freiwillig)", "text"], ["fs", "Führerschein", "text"], ["sprachen", "Sprachen, eine je Zeile", "lang"], ["edv", "Computerkenntnisse", "lang"], ["hobbys", "Interessen (freiwillig)", "lang"]], l, async (r) => { D.lebenslauf = r; await sichern(); zeig(); });
  $("main").innerHTML = kopf("Lebenslauf", "Einmal eintragen, dann als Word oder PDF speichern. Das Neueste steht automatisch oben.", '<button class="b" id="w">Als Word</button><button class="b p" id="pdf">Als PDF</button>') +
    `<section class="card"><div class="zeile"><h2 style="margin:0">Name und Adresse</h2><span class="sp"></span><button class="b" id="prof">Ändern</button></div><p style="margin:8px 0 0">${p ? esc([p.name, p.strasse, p.ort, p.tel, p.mail].filter(Boolean).join(", ")) : '<span class="warn">Noch leer. Ohne Namen kann der Lebenslauf nicht gespeichert werden.</span>'}</p></section>
    <section class="card"><div class="zeile"><h2 style="margin:0">Persönliches und Kenntnisse</h2><span class="sp"></span><button class="b" id="pers">Ändern</button></div><p class="mut" style="margin:8px 0 0">${esc([l.geb && "geboren am " + dat(l.geb), l.staat, l.familie, l.fs && "Führerschein " + l.fs, l.sprachen?.replace(/\n/g, ", "), l.edv?.replace(/\n/g, ", ")].filter(Boolean).join(" · ")) || "Noch nichts eingetragen."}</p></section>
    <section class="card"><div class="zeile"><h2 style="margin:0">Berufe, Ausbildung und Schule</h2><span class="sp"></span><button class="b p" id="neu">Station hinzufügen</button></div>${st.length ? `<table>${st.map((s) => `<tr class="k" data-id="${s.id}"><td style="white-space:nowrap">${esc(R.zeitraum(s))}</td><td><b>${esc(s.was)}</b><br><span class="mut">${esc(s.wo)}</span></td><td><span class="tag">${esc(s.art)}</span></td></tr>`).join("")}</table>` : '<p class="leer">Fang mit deiner Umschulung an, dann deine letzten Berufe, Ausbildung und Schule.</p>'}</section>
    <p class="mut">Tipp: Lücken von mehr als zwei Monaten kurz erklären, zum Beispiel mit Elternzeit oder Arbeitssuche. Ein Foto kannst du in Word selbst einfügen, es ist freiwillig.</p>`;
  const raus = async (art) => { if (!D.profil) return profil(() => raus(art)); if (!D.stationen.length) return toast("Bitte zuerst mindestens eine Station eintragen.");
    try { if (await nativ("lebenslauf", { art, datei: "Lebenslauf " + D.profil.name, daten: R.lebenslauf(D.profil, D.lebenslauf, D.stationen, heute()) })) toast("Gespeichert."); } catch (x) { toast(x.message || String(x)); } };
  $("w").onclick = () => raus("docx"); $("pdf").onclick = () => raus("pdf"); $("prof").onclick = () => profil(zeig); $("pers").onclick = pers; $("neu").onclick = () => e(); an("tr.k", e);
}

// ---------- Lernserie ----------
const geuebt = () => { const s = D.serie, t = s.tage[heute()] = s.tage[heute()] || { n: 0 }; t.n++; if (t.n >= s.ziel && !t.ok) { t.ok = true; const n = R.serie(s.tage, heute()); toast(n > 1 ? `Tagesziel geschafft! ${n} Tage in Folge.` : "Tagesziel geschafft!"); } };
const serienKarte = () => { const s = D.serie, h = heute(), n = R.serie(s.tage, h), t = s.tage[h]?.n || 0;
  return `<section class="card"><div class="zeile"><div><h2 style="margin:0">Lernserie</h2><span class="gross">${n} ${n === 1 ? "Tag" : "Tage"}</span><br><span class="mut">Heute ${t} von ${s.ziel} Aufgaben${t >= s.ziel ? ", geschafft" : ""}</span></div><span class="sp"></span><div class="zeile" aria-label="Die letzten 7 Tage">${[6, 5, 4, 3, 2, 1, 0].map((i) => { const d = R.plusTage(h, -i), ok = s.tage[d]?.ok; return `<span style="text-align:center;font-size:12px" class="mut">${R.tag(d).toLocaleDateString("de-DE", { weekday: "short" })}<br><span style="display:inline-grid;place-content:center;width:26px;height:26px;border-radius:50%;border:1px solid var(--line);${ok ? "background:var(--acc);color:var(--bg)" : ""}" aria-label="${ok ? "geschafft" : "offen"}">${ok ? "✓" : ""}</span></span>`; }).join("")}</div><label style="width:130px">Tagesziel<select id="ziel">${[5, 10, 20, 30, 50].map((z) => `<option value="${z}"${z === s.ziel ? " selected" : ""}>${z} Aufgaben</option>`).join("")}</select></label></div><div class="balken" style="margin-top:12px"><i style="width:${Math.min(100, t / s.ziel * 100)}%"></i></div></section>`; };
const serienWahl = () => { if ($("ziel")) $("ziel").onchange = async (e) => { D.serie.ziel = +e.target.value; const t = D.serie.tage[heute()]; if (t && t.n >= D.serie.ziel) t.ok = true; await sichern(); zeig(); }; };
