"use strict";
// Seite „Englisch“ in SpediLotse: Themen, Übungsrunden und Vorlesen. Lernstand in D.englisch (Kennung = englischer Text).
const E = (() => {
  // Feste Themen und die selbst eingetragenen Wörter
  const TH = () => D.enEigene.length ? { ...ENGLISCH, eigene: { name: "Eigene Wörter", w: D.enEigene.map((x) => x.bsp ? [x.en, x.de, x.bsp, ""] : [x.en, x.de]) } } : ENGLISCH;
  const alle = () => Object.values(TH()).flatMap((t) => t.w), ARTEN = { mix: "Gemischt", ende: "Englisch → Deutsch", deen: "Deutsch → Englisch", schreib: "Schreiben", hoer: "Hören" };
  let art = "mix", thema = null, runde = null, lesen = false, eigen = false;
  const sitzt = (w) => (D.englisch[w[0]]?.fach || 0) >= 2, gelernt = (l = alle()) => l.filter(sitzt).length;
  const klang = (en) => en.split(" / ")[0];
  const stimme = () => { const v = speechSynthesis.getVoices().filter((x) => x.localService); return ["Daniel", "Kate", "Serena", "Samantha"].map((n) => v.find((x) => x.name.startsWith(n) && x.lang.startsWith("en"))).find(Boolean) || v.find((x) => x.lang === "en-GB") || v.find((x) => x.lang.startsWith("en")); };
  function sprich(en) {
    if (!("speechSynthesis" in window)) return toast("Vorlesen geht hier nicht.");
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(klang(en)), v = stimme(); u.lang = "en-GB"; u.rate = EI.tempo(); if (v) { u.voice = v; u.lang = v.lang; } speechSynthesis.speak(u);
  }
  if ("speechSynthesis" in window) speechSynthesis.getVoices();   // Stimmen vorab laden
  const ton = (en, t = "Anhören") => `<button class="b" data-ton="${esc(en)}">🔊 ${t}</button>`;
  const toene = () => $("main").querySelectorAll("[data-ton]").forEach((b) => b.onclick = () => sprich(b.dataset.ton));
  const liste = () => thema ? TH()[thema].w : alle();

  function start(t) {
    thema = t; const l = R.enRunde(liste(), D.englisch, heute());
    runde = { l, i: 0, gut: 0, falsch: [] }; frageBauen(); zeig();
  }
  function frageBauen() {
    const w = runde.l[runde.i], satz = R.enSatz(w[0]);
    let a = art === "mix" ? R.mische(satz ? ["ende", "schreib", "hoer"] : ["ende", "deen", "schreib", "hoer"])[0] : art;
    runde.f = { w, a, satz, fertig: false, opt: a === "schreib" ? null : R.enAuswahl(w, thema ? TH()[thema].w : Object.values(ENGLISCH).find((t) => t.w.includes(w))?.w || alle(), alle(), a === "deen" ? 0 : 1), worte: a === "schreib" && satz ? R.mische(w[0].split(" ")) : null, gelegt: [] };
    if (a === "hoer") setTimeout(() => runde?.f?.w === w && seite === "englisch" && sprich(w[0]), 250);
  }
  async function antwort(richtig, text) {
    const f = runde.f; if (f.fertig) return;
    f.fertig = true; f.richtig = richtig; f.text = text; richtig ? runde.gut++ : runde.falsch.push(f.w);
    D.englisch[f.w[0]] = R.karteWeiter(D.englisch[f.w[0]], richtig, heute()); geuebt(); await sichern(); zeig(); $("weiter")?.focus();
  }
  function frageSeite() {
    const f = runde.f, w = f.w, n = runde.l.length;
    const auftrag = { ende: "Was heißt das auf Deutsch?", deen: "Was heißt das auf Englisch?", hoer: "Hör zu: Was heißt das auf Deutsch?", schreib: f.satz ? "Bring die Wörter in die richtige Reihenfolge." : "Schreib es auf Englisch." }[f.a];
    const vorn = f.a === "ende" ? `${esc(w[0])} ${ton(w[0])}` : f.a === "hoer" ? ton(w[0], "Noch einmal hören") : esc(w[1]);
    let feld = "";
    if (f.opt) feld = `<div class="wahl">${f.opt.map((o, i) => `<button class="a${f.fertig ? (o === w[f.a === "deen" ? 0 : 1] ? " gut" : o === f.text ? " falsch" : "") : ""}" data-o="${i}"${f.fertig ? " disabled" : ""}>${esc(o)}</button>`).join("")}</div>`;
    else if (!f.fertig && f.worte) feld = `<div class="satz" aria-label="Dein Satz">${f.gelegt.map((i, p) => `<button data-z="${p}">${esc(f.worte[i])}</button>`).join("")}</div><div class="worte">${f.worte.map((x, i) => `<button data-w="${i}"${f.gelegt.includes(i) ? " disabled" : ""}>${esc(x)}</button>`).join("")}</div><button class="b p" id="pruef"${f.gelegt.length < f.worte.length ? " disabled" : ""}>Prüfen</button>`;
    else if (!f.fertig) feld = `<form class="zeile" id="ef"><input id="ein" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Englische Antwort" style="max-width:340px"><button class="b p">Prüfen</button><button type="button" class="l" id="kein">Weiß ich nicht</button></form>`;
    const loesung = f.fertig ? `<div class="weg" role="status"><p class="${f.richtig ? "ok" : "bad"}"><b>${f.richtig ? "Richtig!" : "Leider nicht."}</b>${!f.richtig && !f.opt && f.text ? ` <span class="mut">Deine Antwort: ${esc(f.text)}</span>` : ""}</p><p><b>${esc(w[0])}</b> = ${esc(w[1])}</p>${w[2] ? `<p>${esc(w[2])}<br><span class="mut">${esc(w[3])}</span></p>` : ""}</div><div class="zeile">${ton(w[0])}${w[2] ? ton(w[2], "Beispielsatz") : ""}<span class="sp"></span><button class="b p" id="weiter">${runde.i + 1 < n ? "Weiter" : "Zum Ergebnis"}</button></div>` : "";
    $("main").innerHTML = kopf("Englisch", esc(thema ? TH()[thema].name : "Alle Themen"), '<button class="b" id="raus">Übung beenden</button>') +
      `<section class="card"><div class="zeile mut"><span>Frage ${runde.i + 1} von ${n}</span><span class="sp"></span><span>${runde.gut} richtig</span></div><div class="balken" style="margin:8px 0 18px"><i style="width:${(runde.i + (f.fertig ? 1 : 0)) / n * 100}%"></i></div><p class="mut" style="margin:0">${auftrag}</p><p class="frage"><b>${vorn}</b></p>${feld}${loesung}</section>`;
    $("raus").onclick = () => { runde = null; zeig(); };
    if (f.opt) $("main").querySelectorAll("[data-o]").forEach((b) => b.onclick = () => { const o = f.opt[+b.dataset.o]; antwort(o === w[f.a === "deen" ? 0 : 1], o); });
    if (!f.fertig && f.worte) {
      $("main").querySelectorAll("[data-w]").forEach((b) => b.onclick = () => { f.gelegt.push(+b.dataset.w); zeig(); });
      $("main").querySelectorAll("[data-z]").forEach((b) => b.onclick = () => { f.gelegt.splice(+b.dataset.z, 1); zeig(); });
      $("pruef").onclick = () => { const s = f.gelegt.map((i) => f.worte[i]).join(" "); antwort(R.enPruefe(w[0], s), s); };
    } else if (!f.fertig && !f.opt) {
      $("ein").focus(); $("kein").onclick = () => antwort(false, "");
      $("ef").onsubmit = (e) => { e.preventDefault(); const s = $("ein").value.trim(); if (s) antwort(R.enPruefe(w[0], s), s); };
    }
    if (f.fertig) $("weiter").onclick = () => { runde.i++; runde.i < n ? frageBauen() : runde.ende = true; zeig(); };
    toene();
  }
  const tabelle = (l) => `<table>${l.map((w) => `<tr><td><b>${esc(w[0])}</b>${w[2] ? `<br><span class="mut">${esc(w[2])}</span>` : ""}</td><td>${esc(w[1])}${w[3] ? `<br><span class="mut">${esc(w[3])}</span>` : ""}</td><td class="r">${sitzt(w) ? '<span class="tag">sitzt</span> ' : ""}<button class="b" data-ton="${esc(w[0])}" aria-label="${esc(klang(w[0]))} anhören">🔊</button></td></tr>`).join("")}</table>`;
  function ergebnis() {
    const n = runde.l.length, g = runde.gut;
    $("main").innerHTML = kopf("Englisch", esc(thema ? TH()[thema].name : "Alle Themen")) + `<section class="card"><p class="gross">${g} von ${n} richtig</p><p class="mut">${g === n ? "Alles richtig, super!" : g >= n * 0.7 ? "Gut gemacht." : "Übung macht den Meister. Schau dir die Wörter unten noch einmal an."}</p><div class="zeile"><button class="b p" id="neu">Nächste Runde</button><button class="b" id="zur">Zu den Themen</button></div></section>` +
      (runde.falsch.length ? `<section class="card"><h2>Noch einmal ansehen</h2>${tabelle(runde.falsch)}</section>` : "");
    $("neu").onclick = () => start(thema); $("zur").onclick = () => { runde = null; zeig(); }; toene();
  }
  function themen() {
    $("main").innerHTML = kopf("Englisch", "Für Bewerbung, Büro und Spedition. Jede Runde hat 10 Fragen, was du falsch hast, kommt bald wieder.", '<button class="b p" id="los">Alle Themen üben</button>') +
      `<section class="card"><div class="zeile"><label style="min-width:230px">Übungsart<select id="art">${Object.entries(ARTEN).map(([k, v]) => `<option value="${k}"${k === art ? " selected" : ""}>${v}</option>`).join("")}</select></label><span class="sp"></span><span class="mut">${gelernt()} von ${alle().length} sitzen</span></div></section>
      <div class="grid">${Object.entries(TH()).map(([k, t]) => { const g = gelernt(t.w); return `<section class="card"><h2>${esc(t.name)}</h2><p class="mut" style="margin:0 0 8px">${g} von ${t.w.length} sitzen</p><div class="balken" style="margin-bottom:12px"><i style="width:${g / t.w.length * 100}%"></i></div><div class="zeile"><button class="b p" data-ueb="${k}" aria-label="${esc(t.name)} üben">Üben</button><button class="b" data-ans="${k}" aria-label="${esc(t.name)} ansehen">Ansehen</button></div></section>`; }).join("")}</div>
      <section class="card" style="margin-top:14px"><h2>Gespräche üben</h2><p class="mut">Du hörst einen Satz und suchst die passende Antwort aus.</p><div class="zeile">${Object.entries(GESPRAECHE).map(([k, g]) => `<button class="b" data-ges="${k}">${D.gespraeche[k] ? "✓ " : ""}${esc(g.name)}</button>`).join("")}</div></section>
      <section class="card"><h2>Grammatik</h2><div class="zeile">${Object.entries(GRAMMATIK).map(([k, g]) => `<button class="b" data-gra="${k}">${esc(g.name)} <span class="mut">${g.f.filter((f) => sitztSchon(D.grammatik, f[0])).length}/${g.f.length}</span></button>`).join("")}</div></section>
      <section class="card"><div class="zeile"><div><h2 style="margin:0">Eigene Wörter</h2><span class="mut">${D.enEigene.length ? D.enEigene.length + " eingetragen, sie werden mitgeübt." : "Trag Vokabeln aus deinem Unterricht ein, sie werden dann mitgeübt."}</span></div><span class="sp"></span><button class="b" id="eig">Eigene Wörter öffnen</button></div></section>`;
    $("eig").onclick = () => { eigen = true; zeig(); $("main").scrollTop = 0; };
    $("main").querySelectorAll("[data-ges]").forEach((b) => b.onclick = () => GS.start(b.dataset.ges)); $("main").querySelectorAll("[data-gra]").forEach((b) => b.onclick = () => grammatik(b.dataset.gra));
    $("art").onchange = (e) => art = e.target.value; $("los").onclick = () => start(null);
    $("main").querySelectorAll("[data-ueb]").forEach((b) => b.onclick = () => start(b.dataset.ueb));
    $("main").querySelectorAll("[data-ans]").forEach((b) => b.onclick = () => { thema = b.dataset.ans; lesen = true; zeig(); $("main").scrollTop = 0; });
  }
  function ansehen() {
    $("main").innerHTML = kopf(esc(TH()[thema].name), "Zum Durchlesen und Anhören.", '<button class="b" id="zur">Zu den Themen</button><button class="b p" id="los">Üben</button>') + `<section class="card">${tabelle(TH()[thema].w)}</section>`;
    $("zur").onclick = () => { lesen = false; zeig(); }; $("los").onclick = () => { lesen = false; start(thema); }; toene();
  }
  function eigene() {
    const e = eintrag("enEigene", "Wort", [["en", "Englisch *", "text"], ["de", "Deutsch *", "text"], ["bsp", "Beispielsatz auf Englisch (freiwillig)", "text"]], () => ({}), (r) => { const f = R.enForm(r.en); if (!f || !r.de) return "Bitte beide Sprachen ausfüllen.";
      return Object.values(ENGLISCH).some((t) => t.w.some((w) => R.enPruefe(w[0], r.en))) || D.enEigene.some((x) => x.id !== r.id && R.enForm(x.en) === f) ? "Dieses Wort gibt es schon." : ""; });
    $("main").innerHTML = kopf("Eigene Wörter", "Zum Ändern oder Löschen eine Zeile anklicken.", '<button class="b" id="zur">Zu den Themen</button><button class="b p" id="neu">Wort eintragen</button>') + `<section class="card">${D.enEigene.length ? `<table>${D.enEigene.map((x) => `<tr class="k" data-id="${x.id}"><td><b>${esc(x.en)}</b>${x.bsp ? `<br><span class="mut">${esc(x.bsp)}</span>` : ""}</td><td>${esc(x.de)}</td></tr>`).join("")}</table>` : '<p class="leer">Noch keine eigenen Wörter.</p>'}</section>`;
    $("zur").onclick = () => { eigen = false; zeig(); }; $("neu").onclick = () => e(); an("tr.k", e);
  }
  return { alle, gelernt, sprich, zeig: () => Q.an("englisch") ? Q.zeig() : GS.an() ? GS.zeig() : eigen ? eigene() : runde ? (runde.ende ? ergebnis() : frageSeite()) : lesen ? ansehen() : themen(), _test: () => runde };
})();
