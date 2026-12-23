"use strict";
// Seite „Excel“: Themen, Übungstabelle und Fragen. Stand in D.excel (Kennung = Aufgabe oder Frage).
const XL = (() => {
  let z = null;                                                      // { t, i, text, erg, loesung }
  const geloest = (a) => (D.excel[a.k]?.fach || 0) >= 1, stand = () => { const l = Object.values(EXCEL).flatMap((t) => t.a); return [l.filter(geloest).length, l.length]; };
  const fragen = (t) => Q.start({ seite: "excel", titel: "Excel-Fragen", unter: EXCEL_FRAGEN[t].name, stand: D.excel, nochmal: () => fragen(t), fragen: R.enRunde(EXCEL_FRAGEN[t].f, D.excel, heute()).map((f) => ({ k: f[0], frage: f[0], opt: R.mische(f.slice(1, 5)), richtig: f[1], erkl: f[5] })) });
  const oeffne = (t, i) => { z = { t, i, text: "", erg: null, loesung: false }; zeig(); $("main").scrollTop = 0; $("fx")?.focus(); };
  const start = (t) => { const i = EXCEL[t].a.findIndex((a) => !geloest(a)); oeffne(t, Math.max(0, i)); };
  const falten = (s) => s.replace(/;/g, ";<wbr>");

  function uebersicht() {
    const [g, n] = stand();
    $("main").innerHTML = kopf("Excel", "Formeln selbst eintippen und sofort sehen, was herauskommt. Dafür brauchst du kein Excel.") +
      `<section class="card"><div class="zeile"><div><h2>Dein Stand</h2><p class="mut" style="margin:0">${g} von ${n} Aufgaben gelöst</p></div><span class="sp"></span><button class="b p" id="xw">${g === n ? "Noch einmal von vorn" : g ? "Weitermachen" : "Loslegen"}</button></div><div class="balken" style="margin-top:12px"><i style="width:${g / n * 100}%"></i></div></section>
      <h2 style="margin:20px 0 10px">Aufgaben</h2><div class="grid">${Object.entries(EXCEL).map(([k, t]) => { const f = t.a.filter(geloest).length; return `<section class="card"><h2>${esc(t.name)}</h2><p class="mut" style="margin:0 0 8px">${f} von ${t.a.length} gelöst</p><div class="balken" style="margin-bottom:12px"><i style="width:${f / t.a.length * 100}%"></i></div><button class="b" data-x="${k}" aria-label="${esc(t.name)} üben">Üben</button></section>`; }).join("")}</div>
      <h2 style="margin:20px 0 10px">Fragen</h2>` + themenKarten(Object.entries(EXCEL_FRAGEN).map(([k, t]) => ({ k, name: t.name, n: t.f.length, g: t.f.filter((f) => sitztSchon(D.excel, f[0])).length })), "Üben") +
      `<details class="card" style="margin-top:14px"><summary><b>Spickzettel: die wichtigsten Formeln</b></summary><table style="margin-top:8px">${EXCEL_SPICK.map(([a, b]) => `<tr><td><code>${falten(esc(a))}</code></td><td>${esc(b)}</td></tr>`).join("")}</table></details>`;
    $("xw").onclick = () => start(Object.keys(EXCEL).find((k) => EXCEL[k].a.some((a) => !geloest(a))) || Object.keys(EXCEL)[0]);
    $("main").querySelectorAll("[data-x]").forEach((b) => b.onclick = () => start(b.dataset.x)); $("main").querySelectorAll("[data-t]").forEach((b) => b.onclick = () => fragen(b.dataset.t));
  }

  function tabelle(a) {
    const c = X.zellen(a), n = Math.max(...a.daten.map((r) => r.length)), ziel = Object.fromEntries(X.ziele(a)), kopfz = X.adr(a.ziel)[1] > 1 && a.daten[0].filter((v) => v !== "").length > 1 && a.daten[0].every((v) => typeof v === "string");
    return `<div style="overflow-x:auto"><table class="xl" id="xt"><tr><th></th>${Array.from({ length: n }, (_, i) => `<th>${X.buchst(i + 1)}</th>`).join("")}</tr>${a.daten.map((r, j) => `<tr><th>${j + 1}</th>${Array.from({ length: n }, (_, i) => { const k = X.buchst(i + 1) + (j + 1), art = a.f?.[k] || a.f?.[X.buchst(i + 1)], da = k in ziel, w = da ? z.erg?.werte?.[ziel[k]] : c[k];
      return `<td data-z="${k}" class="${typeof w === "number" ? "r" : ""}${da ? " ziel" : ""}${da && z.erg ? z.erg.ok ? " gut" : " falsch" : ""}${kopfz && !j ? " kopfz" : ""}">${da && z.erg?.werte == null ? k === a.ziel ? "?" : "" : esc(X.zeige(w, art))}</td>`; }).join("")}</tr>`).join("")}</table></div>`;
  }
  // Zellen anklicken oder über einen Bereich ziehen schreibt den Bezug in die Formel, wie in Excel
  function anklicken(a) {
    const t = $("xt"), fx = $("fx"); let von = null, stelle = null; const ziel = new Set(X.ziele(a).map((x) => x[0]));
    const setze = (bis) => { const s = von === bis ? von : [von, bis].map(X.adr).reduce(([p, q], [s2, z2]) => [[Math.min(p[0], s2), Math.min(p[1], z2)], [Math.max(q[0], s2), Math.max(q[1], z2)]], [[99, 99], [0, 0]]).map(([s2, z2]) => X.buchst(s2) + z2).join(":");
      fx.value = fx.value.slice(0, stelle[0]) + s + fx.value.slice(stelle[1]); stelle[1] = stelle[0] + s.length; fx.setSelectionRange(stelle[1], stelle[1]); z.text = fx.value; };
    t.onpointerdown = (e) => { const k = e.target.dataset?.z; if (!k || ziel.has(k) || fx.disabled) return; e.preventDefault(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); fx.focus(); if (!fx.value.trim()) { fx.value = "="; fx.setSelectionRange(1, 1); }
      let p = fx.selectionStart, q = fx.selectionEnd; const vor = /\$?[A-Z]{1,2}\$?\d+(:\$?[A-Z]{1,2}\$?\d+)?$/i.exec(fx.value.slice(0, p)); if (vor && p === q) p = vor.index;   // direkt danach geklickt: Bezug ersetzen
      stelle = [p, q]; von = k; setze(k); };
    t.onpointerover = (e) => { const k = e.target.dataset?.z; if (von && k && !ziel.has(k)) setze(k); }; window.onpointerup = () => { von = null; };
  }

  function aufgabe() {
    const T = EXCEL[z.t], a = T.a[z.i], e = z.erg, fertig = e?.ok || z.loesung, letzte = z.i + 1 >= T.a.length;
    $("main").innerHTML = kopf("Excel: " + esc(T.name.replace(/^\d+\. /, "")), `Aufgabe ${z.i + 1} von ${T.a.length}${geloest(a) ? ", schon gelöst" : ""}`, '<button class="b" id="xz">Zu den Themen</button>') +
      `<details class="card"${z.i ? "" : " open"}><summary><b>So geht es</b></summary><p style="margin:8px 0 0">${esc(T.lern)}</p></details>
      <section class="card"><p class="frage">${esc(a.text)}</p>${tabelle(a)}
      <form id="xf" class="zeile" style="margin-top:14px"><b>${a.ziel}</b><input id="fx" style="flex:1;min-width:200px;font-family:ui-monospace,Menlo,Consolas,monospace" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="=" aria-label="Formel für ${a.ziel}" value="${esc(z.text)}"${fertig ? " disabled" : ""}>${fertig ? "" : '<button class="b p">Prüfen</button>'}</form>
      ${fertig ? "" : `<div class="zeile"><span class="mut">Du kannst Zellen auch anklicken oder mit der Maus darüberziehen.</span><span class="sp"></span><button class="l" id="xtipp">Tipp</button><button class="l" id="xl">Lösung zeigen</button></div>`}
      <div role="status">${e && !fertig ? `<p class="${e.ok === null ? "warn" : "bad"}"><b>${e.ok === null ? "" : "Noch nicht ganz. "}${esc(e.tipp)}</b></p>` : ""}${z.tipp && !fertig ? `<p>Tipp: ${esc(a.tipp)}</p>` : ""}
      ${fertig ? `<div class="weg"><p class="${e?.ok ? "ok" : ""}"><b>${e?.ok && !z.loesung ? "Richtig!" : "So geht es:"}</b></p><p><code>${falten(esc(a.loesung))}</code></p><p>${esc(a.erkl)}</p></div>` : ""}</div>
      ${fertig ? `<div class="zeile">${z.loesung ? '<button class="b" id="xn">Selbst versuchen</button>' : ""}<span class="sp"></span><button class="b p" id="xw">${letzte ? "Fertig" : "Nächste Aufgabe"}</button></div>` : ""}</section>
      <div class="zeile"><button class="b" id="xv"${z.i ? "" : " disabled"}>‹ Vorige</button><span class="sp"></span><button class="b" id="xu"${letzte ? " disabled" : ""}>Überspringen ›</button></div>`;
    const fx = $("fx"); fx.oninput = () => { z.text = fx.value; }; anklicken(a);
    $("xz").onclick = () => { z = null; zeig(); }; $("xv").onclick = () => oeffne(z.t, z.i - 1); $("xu").onclick = () => oeffne(z.t, z.i + 1);
    $("xf").onsubmit = async (ev) => { ev.preventDefault(); if (fertig) return; z.erg = X.pruefe(a, z.text); if (z.erg.ok !== null) { if (z.erg.ok || !geloest(a)) D.excel[a.k] = R.karteWeiter(D.excel[a.k], z.erg.ok, heute()); if (z.erg.ok) geuebt(); await sichern(); } zeig(); if (z.erg.ok) $("xw")?.focus(); else { const f = $("fx"); f.focus(); f.setSelectionRange(f.value.length, f.value.length); } };
    if ($("xtipp")) $("xtipp").onclick = () => { z.tipp = true; zeig(); $("fx").focus(); };
    if ($("xl")) $("xl").onclick = () => { z.loesung = true; z.text = a.loesung; z.erg = X.pruefe(a, a.loesung); zeig(); $("xw").focus(); };
    if ($("xn")) $("xn").onclick = () => oeffne(z.t, z.i);
    if ($("xw")) $("xw").onclick = () => { if (letzte) { z = null; zeig(); toast("Thema geschafft!"); } else oeffne(z.t, z.i + 1); };
  }
  return { zeig: () => Q.an("excel") ? Q.zeig() : z ? aufgabe() : uebersicht(), stand };
})();
