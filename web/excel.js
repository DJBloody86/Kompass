"use strict";
// Excel lernen: kleine Übungstabelle, die deutsche Excel-Formeln wirklich ausrechnet. Eigener Rechenteil, ohne Oberfläche testbar.
const X = (() => {
  class XF { constructor(e) { this.e = e; } }                       // Fehlerwert wie #DIV/0!
  class Tipp extends Error {}                                       // Formel lässt sich nicht lesen, mit Hinweis
  const F = (e) => new XF(e), istF = (v) => v instanceof XF;
  const spalte = (s) => [...s].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0), buchst = (n) => { let s = ""; while (n) { n--; s = String.fromCharCode(65 + n % 26) + s; n = Math.floor(n / 26); } return s; };
  const ENGL = { SUM: "SUMME", AVERAGE: "MITTELWERT", IF: "WENN", VLOOKUP: "SVERWEIS", ROUND: "RUNDEN", ROUNDUP: "AUFRUNDEN", ROUNDDOWN: "ABRUNDEN", COUNT: "ANZAHL", COUNTA: "ANZAHL2", COUNTIF: "ZÄHLENWENN", SUMIF: "SUMMEWENN", AND: "UND", OR: "ODER", IFERROR: "WENNFEHLER", LEFT: "LINKS", RIGHT: "RECHTS", TODAY: "HEUTE", INT: "GANZZAHL", MOD: "REST" };

  function lies(t) {
    const aus = []; let i = 0;
    while (i < t.length) { const r = t.slice(i); let m;
      if ((m = /^\s+/.exec(r))) { i += m[0].length; continue; }
      if ((m = /^"((?:[^"]|"")*)"/.exec(r))) aus.push({ a: "text", w: m[1].replace(/""/g, '"') });
      else if (/^["„“”]/.test(r)) throw new Tipp('Text gehört in gerade Anführungszeichen, zum Beispiel "ja". Am Ende fehlt vielleicht eins.');
      else if ((m = /^\$?([A-Z]{1,2}):\$?([A-Z]{1,2})(?![A-Z0-9])/i.exec(r))) aus.push({ a: "bereich", w: [[spalte(m[1].toUpperCase()), 1, 1, 1], [spalte(m[2].toUpperCase()), 40, 1, 1]] });
      else if ((m = /^(\$?)([A-Z]{1,2})(\$?)(\d{1,4})(?![A-Z0-9(])/i.exec(r))) { const z = [spalte(m[2].toUpperCase()), +m[4], !!m[1], !!m[3]]; if (!z[1]) throw new Tipp("Die Zeilen beginnen bei 1."); aus.push({ a: "zelle", w: z }); }
      else if ((m = /^[A-ZÄÖÜ][A-ZÄÖÜ0-9.]*/i.exec(r))) aus.push({ a: "name", w: m[0].toUpperCase() });
      else if ((m = /^\d+(,\d+)?/.exec(r))) { if (/^\.\d{3}(?!\d)/.test(r.slice(m[0].length))) throw new Tipp("Schreib große Zahlen in Formeln ohne Punkt, also 1000 und nicht 1.000."); if (/^\.\d/.test(r.slice(m[0].length))) throw new Tipp("Im deutschen Excel schreibst du Kommazahlen mit Komma, also 1,19 und nicht 1.19."); aus.push({ a: "zahl", w: +m[0].replace(",", ".") }); }
      else if ((m = /^(<=|>=|<>|[-+*\/^&=<>%();:])/.exec(r))) aus.push({ a: m[0], w: m[0] });
      else if (r[0] === ",") throw new Tipp("Im deutschen Excel trennst du die Teile einer Funktion mit einem Semikolon ; und nicht mit einem Komma.");
      else if (/^[×·x]/i.test(r)) throw new Tipp("Malnehmen geht in Excel mit dem Sternchen *.");
      else throw new Tipp(`Das Zeichen ${r[0]} gehört nicht in diese Formel.`);
      i += m[0].length; }
    return aus;
  }
  function baue(formel) {
    const t = lies(formel.trim().replace(/^=/, "")); let i = 0; const ist = (...a) => t[i] && a.includes(t[i].a), nimm = () => t[i++];
    if (!t.length) throw new Tipp("Nach dem = fehlt noch die Formel.");
    const kette = (unter, ...ops) => () => { let l = unter(); while (ist(...ops)) { const o = nimm().a; l = { o, l, r: unter() }; } return l; };
    function wert() { const x = nimm();
      if (!x) throw new Tipp("Die Formel ist noch nicht fertig, am Ende fehlt etwas.");
      if (x.a === "zahl" || x.a === "text") return { w: x.w };
      if (x.a === "zelle") { if (ist(":")) { nimm(); const y = nimm(); if (y?.a !== "zelle") throw new Tipp("Nach dem Doppelpunkt fehlt die letzte Zelle, zum Beispiel B2:B5."); return { bereich: [x.w, y.w] }; } return { zelle: x.w }; }
      if (x.a === "bereich") return { bereich: x.w };
      if (x.a === "(") { const e = alles(); if (!ist(")")) throw new Tipp("Eine Klammer ist nicht geschlossen."); nimm(); return e; }
      if (x.a === "name") { if (!ist("(")) { if (x.w === "WAHR" || x.w === "FALSCH") return { w: x.w === "WAHR" }; if (FN[x.w] || ENGL[x.w]) throw new Tipp(`Nach ${x.w} fehlt die Klammer auf.`); return { fehler: "#NAME?", name: x.w }; }
        nimm(); const args = []; if (!ist(")")) for (;;) { args.push(ist(";", ")") ? { leer: true } : alles()); if (ist(";")) { nimm(); continue; } break; }
        if (!ist(")")) throw new Tipp(t[i] ? "In der Klammer fehlt etwas. Trenne die Teile mit einem Semikolon ;" : "Am Ende fehlt die Klammer zu."); nimm(); return { fn: x.w, args }; }
      if (x.a === ")") throw new Tipp("Hier ist eine Klammer zu viel, oder es fehlt etwas davor."); throw new Tipp(`Vor oder nach dem Zeichen ${x.w} fehlt etwas.`); }
    const vorz = () => { if (ist("-", "+")) { const o = nimm().a, x = vorz(); return o === "-" ? { neg: x } : x; } let w = wert(); while (ist("%")) { nimm(); w = { proz: w }; } return w; };
    const alles = kette(kette(kette(kette(kette(vorz, "^"), "*", "/"), "+", "-"), "&"), "=", "<>", "<", ">", "<=", ">=");
    const b = alles(); if (i < t.length) throw new Tipp(t[i].a === ")" ? "Hier ist eine Klammer zu viel." : `Vor ${t[i].a === "zelle" ? "der Zelle" : t[i].a === "name" ? t[i].w : t[i].w} fehlt ein Rechenzeichen.`); return b;
  }

  const zahl = (v) => { if (istF(v) || typeof v === "number") return v; if (v == null) return 0; if (typeof v === "boolean") return +v; const s = String(v).trim(); return /^-?\d+(,\d+)?$/.test(s) ? +s.replace(",", ".") : F("#WERT!"); };
  const text = (v) => v == null ? "" : typeof v === "number" ? String(+v.toPrecision(15)).replace(".", ",") : typeof v === "boolean" ? (v ? "WAHR" : "FALSCH") : v;
  const rang = (v) => typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2;
  function vergl(a, b) { if (a == null) a = typeof b === "string" ? "" : typeof b === "boolean" ? false : 0; if (b == null) b = typeof a === "string" ? "" : typeof a === "boolean" ? false : 0;
    if (rang(a) !== rang(b)) return rang(a) - rang(b); if (typeof a === "string") { a = a.toLowerCase(); b = b.toLowerCase(); return a === b ? 0 : a.localeCompare(b, "de") || (a < b ? -1 : 1); } return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a)) ? 0 : a - b; }
  const OP = { "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => b === 0 ? F("#DIV/0!") : a / b, "^": (a, b) => { const x = a ** b; return Number.isFinite(x) ? x : F("#ZAHL!"); } };
  const VG = { "=": (c) => c === 0, "<>": (c) => c !== 0, "<": (c) => c < 0, ">": (c) => c > 0, "<=": (c) => c <= 0, ">=": (c) => c >= 0 };
  const runde = (x, n, art) => { const f = 10 ** Math.trunc(n), y = Math.abs(x) * f, k = +y.toPrecision(14); return Math.sign(x) * (art > 0 ? Math.ceil(k) : art < 0 ? Math.floor(k) : Math.floor(k + 0.5)) / f; };
  const flach = (a) => a.flatMap((x) => Array.isArray(x) ? x.flat().map((v) => ({ v, b: true })) : [{ v: x }]);
  const zahlen = (a) => { const aus = []; for (const { v, b } of flach(a)) { if (istF(v)) return v; if (b) { if (typeof v === "number") aus.push(v); } else { const z = zahl(v); if (istF(z)) return z; aus.push(z); } } return aus; };
  const mitZ = (f) => (...a) => { const z = zahlen(a); return istF(z) ? z : f(z); }, mitN = (f) => (...a) => { const z = a.map((x) => zahl(Array.isArray(x) ? F("#WERT!") : x)), e = z.find(istF); return e || f(...z); };
  function passt(krit) { let o = "=", w = krit; if (typeof krit === "string") { const m = /^(<=|>=|<>|=|<|>)?(.*)$/s.exec(krit); o = m[1] || "="; w = /^-?\d+(,\d+)?$/.test(m[2].trim()) ? +m[2].replace(",", ".") : m[2]; }
    if (typeof w === "string" && /[*?]/.test(w) && "=<>".includes(o)) { const r = new RegExp("^" + w.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i"); return (v) => typeof v === "string" && r.test(v) === (o !== "<>"); }
    return (v) => o === "<>" ? vergl(v, w) !== 0 : v != null && !istF(v) && rang(v) === rang(w) && VG[o](vergl(v, w)); }
  const wennB = (b, k, s, fertig) => { if (!Array.isArray(b)) return F("#WERT!"); const p = passt(k), q = (s || b).flat(), l = b.flat().map((v, i) => p(v) ? q[i] : null).filter((v) => typeof v === "number"); return fertig(l); };
  const ser = (iso) => Math.round(Date.parse(iso + "T00:00:00Z") / 864e5) + 25569, ausSer = (n) => new Date((Math.floor(n) - 25569) * 864e5);
  const FN = {
    SUMME: mitZ((z) => z.reduce((a, b) => a + b, 0)), PRODUKT: mitZ((z) => z.reduce((a, b) => a * b, 1)), MITTELWERT: mitZ((z) => z.length ? z.reduce((a, b) => a + b, 0) / z.length : F("#DIV/0!")), MIN: mitZ((z) => z.length ? Math.min(...z) : 0), MAX: mitZ((z) => z.length ? Math.max(...z) : 0),
    ANZAHL: (...a) => flach(a).filter((x) => typeof x.v === "number").length, ANZAHL2: (...a) => flach(a).filter((x) => x.v != null).length, ANZAHLLEEREZELLEN: (b) => flach([b]).filter((x) => x.v == null || x.v === "").length,
    RUNDEN: mitN((x, n) => runde(x, n, 0)), AUFRUNDEN: mitN((x, n) => runde(x, n, 1)), ABRUNDEN: mitN((x, n) => runde(x, n, -1)), GANZZAHL: mitN((x) => Math.floor(+x.toPrecision(14))), REST: mitN((a, b) => b ? +(a - b * Math.floor(+(a / b).toPrecision(14))).toPrecision(12) : F("#DIV/0!")), ABS: mitN(Math.abs),
    UND: (...a) => { const l = flach(a).map((x) => x.v), e = l.find(istF); return e || (l.some((v) => typeof v === "string") ? F("#WERT!") : l.every(Boolean)); }, ODER: (...a) => { const l = flach(a).map((x) => x.v), e = l.find(istF); return e || (l.some((v) => typeof v === "string") ? F("#WERT!") : l.some(Boolean)); }, NICHT: (a) => istF(a) ? a : !a,
    ZÄHLENWENN: (b, k) => { if (!Array.isArray(b)) return F("#WERT!"); const p = passt(k); return b.flat().filter(p).length; }, SUMMEWENN: (b, k, s) => wennB(b, k, s, (l) => l.reduce((a, c) => a + c, 0)), MITTELWERTWENN: (b, k, s) => wennB(b, k, s, (l) => l.length ? l.reduce((a, c) => a + c, 0) / l.length : F("#DIV/0!")),
    SVERWEIS: (s, m, n, un = true) => { if (istF(s)) return s; if (!Array.isArray(m)) return F("#WERT!"); n = zahl(n); if (istF(n) || n < 1) return F("#WERT!"); if (n > m[0].length) return F("#BEZUG!");
      let z; if (un === false || un === 0 || un == null) z = m.find((r) => r[0] != null && vergl(r[0], s) === 0); else for (const r of m) { if (r[0] == null || rang(r[0]) !== rang(s)) continue; if (vergl(r[0], s) <= 0) z = r; else break; } return z ? z[n - 1] ?? 0 : F("#NV"); },
    XVERWEIS: (s, b, e, sonst) => { if (istF(s)) return s; if (!Array.isArray(b) || !Array.isArray(e)) return F("#WERT!"); const i = b.flat().findIndex((v) => v != null && vergl(v, s) === 0); return i < 0 ? sonst === undefined ? F("#NV") : sonst : e.flat()[i] ?? 0; },
    LINKS: (s, n = 1) => istF(s) ? s : text(s).slice(0, zahl(n)), RECHTS: (s, n = 1) => istF(s) ? s : zahl(n) ? text(s).slice(-zahl(n)) : "", LÄNGE: (s) => istF(s) ? s : text(s).length, GLÄTTEN: (s) => istF(s) ? s : text(s).trim().replace(/ +/g, " "), GROSS: (s) => istF(s) ? s : text(s).toUpperCase(), KLEIN: (s) => istF(s) ? s : text(s).toLowerCase(),
    VERKETTEN: (...a) => a.find(istF) || a.map(text).join(""), TEXTKETTE: (...a) => { const l = flach(a).map((x) => x.v); return l.find(istF) || l.map(text).join(""); }, HEUTE: () => ser(R.iso(new Date())), DATUM: mitN((j, m, t) => Math.round(Date.UTC(j, m - 1, t) / 864e5) + 25569),
    JAHR: mitN((n) => ausSer(n).getUTCFullYear()), MONAT: mitN((n) => ausSer(n).getUTCMonth() + 1), TAG: mitN((n) => ausSer(n).getUTCDate()), TAGE: mitN((a, b) => Math.floor(a) - Math.floor(b)),
  };
  const ANZ = { SVERWEIS: [3, 4], XVERWEIS: [3, 4], WENN: [2, 3], WENNFEHLER: [2, 2], RUNDEN: [2, 2], AUFRUNDEN: [2, 2], ABRUNDEN: [2, 2], GANZZAHL: [1, 1], REST: [2, 2], ZÄHLENWENN: [2, 2], SUMMEWENN: [2, 3], MITTELWERTWENN: [2, 3], LINKS: [1, 2], RECHTS: [1, 2], HEUTE: [0, 0], DATUM: [3, 3], TAGE: [2, 2], NICHT: [1, 1], ABS: [1, 1], LÄNGE: [1, 1], JAHR: [1, 1], MONAT: [1, 1], TAG: [1, 1], GROSS: [1, 1], KLEIN: [1, 1], GLÄTTEN: [1, 1], ANZAHLLEEREZELLEN: [1, 1] };
  // hol(spalte, zeile) liefert den Zellwert; dz verschiebt relative Bezüge wie beim Herunterziehen
  function rechne(b, hol, dz = 0) {
    const w = (n) => rechne(n, hol, dz), zl = (z) => z[3] ? z[1] : z[1] + dz;
    if ("w" in b) return b.w; if (b.leer) return null; if (b.fehler) return F(b.fehler);
    if (b.zelle) return hol(b.zelle[0], zl(b.zelle));
    if (b.bereich) { const [p, q] = b.bereich, s = [p[0], q[0]].sort((x, y) => x - y), z = [zl(p), zl(q)].sort((x, y) => x - y), aus = []; for (let j = z[0]; j <= z[1]; j++) { const r = []; for (let i = s[0]; i <= s[1]; i++) r.push(hol(i, j)); aus.push(r); } return aus; }
    if (b.neg || b.proz) { const x = zahl(eins(w(b.neg || b.proz))); return istF(x) ? x : b.neg ? -x : x / 100; }
    if (b.o) { const l = eins(w(b.l)), r = eins(w(b.r)); if (istF(l)) return l; if (istF(r)) return r; if (b.o === "&") return text(l) + text(r); if (VG[b.o]) return VG[b.o](vergl(l, r)); const x = zahl(l), y = zahl(r); return istF(x) ? x : istF(y) ? y : OP[b.o](x, y); }
    const n = b.args.length, a = ANZ[b.fn] || [1, 255]; if (!FN[b.fn] && !["WENN", "WENNFEHLER"].includes(b.fn)) return F("#NAME?");
    if (n < a[0]) throw new Tipp(`Bei ${b.fn} fehlt noch etwas in der Klammer.`); if (n > a[1]) throw new Tipp(`Bei ${b.fn} steht zu viel in der Klammer.`);
    if (b.fn === "WENN") { const p = eins(w(b.args[0])); if (istF(p)) return p; if (typeof p === "string") return F("#WERT!"); return p ? w(b.args[1]) ?? 0 : n > 2 ? w(b.args[2]) ?? 0 : false; }
    if (b.fn === "WENNFEHLER") { const p = eins(w(b.args[0])); return istF(p) ? w(b.args[1]) ?? "" : p; }
    return FN[b.fn](...b.args.map(w));
  }
  const eins = (v) => Array.isArray(v) ? v.length === 1 && v[0].length === 1 ? v[0][0] : F("#WERT!") : v;
  const namen = (b, aus = []) => { if (b.fn) { aus.push(b.fn); b.args.forEach((x) => namen(x, aus)); } if (b.name) aus.push(b.name); for (const k of ["l", "r", "neg", "proz"]) if (b[k] && typeof b[k] === "object") namen(b[k], aus); return aus; };

  const adr = (s) => { const m = /^([A-Z]+)(\d+)$/.exec(s); return [spalte(m[1]), +m[2]]; };
  const zellen = (a) => { const z = {}; a.daten.forEach((r, j) => r.forEach((v, i) => { if (v !== "" && v != null) z[buchst(i + 1) + (j + 1)] = v; })); return z; };
  const ziele = (a) => { const [s, z] = adr(a.ziel), e = a.bis ? adr(a.bis)[1] : z; return Array.from({ length: e - z + 1 }, (_, i) => [buchst(s) + (z + i), i]); };
  function werte(b, z, a) { const zl = ziele(a), sperre = new Set(zl.map((x) => x[0])); return zl.map(([, dz]) => { let kreis = false; const v = eins(rechne(b, (s, r) => { const k = buchst(s) + r; if (sperre.has(k)) kreis = true; return z[k] ?? null; }, dz)); if (kreis) throw new Tipp("Die Formel benutzt die Zelle, in der sie selbst steht. Das nennt Excel Zirkelbezug."); return v == null ? 0 : v; }); }
  const gleich = (x, y) => istF(x) || istF(y) ? istF(x) && istF(y) && x.e === y.e : typeof x === "number" && typeof y === "number" ? Math.abs(x - y) <= 1e-7 * Math.max(1, Math.abs(y)) : typeof x === "string" && typeof y === "string" ? x.trim().toLowerCase() === y.trim().toLowerCase() : x === y;
  // Gleiche Aufgabe mit anderen Zahlen und vertauschten Texten: so fällt auf, wer Zahlen abtippt statt Zellen zu nehmen
  function varianten(a) {
    let s = 7; const zuf = () => (s = s * 16807 % 2147483647) / 2147483647, z = zellen(a), aus = (a.var || []).map((v) => ({ ...z, ...v }));
    for (let n = 0; n < 6; n++) { const y = { ...z }, sp = {}; for (const k in z) { const [i, j] = adr(k); if (typeof z[k] === "number") { const st = (String(z[k]).split(".")[1] || "").length; y[k] = +(z[k] * (0.4 + zuf() * 1.3) + (st ? 0 : 1)).toFixed(st); } else if (j > 1) (sp[i] = sp[i] || []).push(k); }
      for (const l of Object.values(sp)) { const w = l.map((k) => z[k]); for (let i = w.length - 1; i > 0; i--) { const j = Math.floor(zuf() * (i + 1)); [w[i], w[j]] = [w[j], w[i]]; } l.forEach((k, i) => y[k] = w[i]); } aus.push({ ...y, ...(a.fest || []).reduce((o, k) => ({ ...o, [k]: z[k] }), {}) }); }
    return aus;
  }
  const WARUM = { "#NAME?": "Excel kennt diesen Namen nicht. Meist ist es ein Tippfehler, oder um einen Text fehlen die Anführungszeichen.", "#DIV/0!": "Hier wird durch null oder durch eine leere Zelle geteilt.", "#WERT!": "Hier wird mit einem Text gerechnet, wo eine Zahl stehen müsste.", "#NV": "Der gesuchte Wert wurde in der ersten Spalte des Bereichs nicht gefunden.", "#BEZUG!": "Die Spalte, die du holen willst, liegt außerhalb des Bereichs.", "#ZAHL!": "Diese Zahl kann Excel nicht ausrechnen." };
  // → { ok, werte, tipp }
  function pruefe(a, formel) {
    formel = String(formel || "").trim(); if (!formel) return { ok: null, tipp: "Bitte zuerst eine Formel eingeben." };
    if (!formel.startsWith("=")) return { ok: null, tipp: "Eine Formel beginnt immer mit dem Zeichen =" };
    try {
      const b = baue(formel), l = baue(a.loesung), z = zellen(a), w = werte(b, z, a), soll = werte(l, z, a), f = w.find(istF);
      if (f && !gleich(w[0], soll[0])) { const e = namen(b).find((n) => ENGL[n]); return { ok: false, werte: w, tipp: f.e === "#NAME?" && e ? `Im deutschen Excel heißt ${e} ${ENGL[e]}.` : WARUM[f.e] }; }
      if (!w.every((v, i) => gleich(v, soll[i]))) return { ok: false, werte: w, tipp: gleich(w[0], soll[0]) ? "In der ersten Zeile stimmt es, aber nicht nach dem Herunterziehen. Achte auf die $-Zeichen." : typeof w[0] !== typeof soll[0] ? (typeof soll[0] === "string" ? "Hier soll ein Text herauskommen." : "Hier soll eine Zahl herauskommen.") : "Das Ergebnis stimmt noch nicht." };
      if (!varianten(a).every((v) => { try { const x = werte(b, v, a), y = werte(l, v, a); return x.every((c, i) => gleich(c, y[i])); } catch { return false; } })) return { ok: false, werte: w, tipp: a.genau || "Mit diesen Zahlen stimmt es, mit anderen aber nicht. Nimm die Zellen und nicht die Zahlen, und schau noch einmal genau in die Aufgabe." };
      return { ok: true, werte: w };
    } catch (e) { if (e instanceof Tipp) return { ok: null, tipp: e.message }; throw e; }
  }
  const zeige = (v, art) => { if (v == null || v === "") return ""; if (istF(v)) return v.e; if (typeof v === "boolean") return v ? "WAHR" : "FALSCH"; if (typeof v !== "number") return v;
    const n = (x, a, b) => x.toLocaleString("de-DE", { minimumFractionDigits: a, maximumFractionDigits: b }); return art === "€" ? n(v, 2, 2) + " €" : art === "%" ? n(v * 100, 0, 1) + " %" : art === "d" ? ausSer(v).toISOString().slice(0, 10).split("-").reverse().join(".") : n(v, 0, 4); };
  return { pruefe, zeige, zellen, ziele, buchst, adr, ser, varianten, rechne: (f, z = {}) => { const v = eins(rechne(baue(f), (s, r) => z[buchst(s) + r] ?? null)); return istF(v) ? v.e : v; } };
})();
