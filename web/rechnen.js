// Rechenteil von SpediLotse – ohne Oberfläche, damit er sich einzeln testen lässt.
var R = (function () {
  "use strict";
  const EPS = 1e-9;
  const rund = (x, n = 2) => Math.round((x + Math.sign(x) * EPS) * 10 ** n) / 10 ** n;
  const aufHalbe = (x) => Math.ceil(x * 2 - EPS) / 2;
  const de = (x, n = 2) => { const [a, b] = Math.abs(rund(x, n)).toFixed(n).split(".");
    return (rund(x, n) < 0 ? "-" : "") + a.replace(/\B(?=(\d{3})+$)/g, ".") + (b ? "," + b : ""); };
  const kurz = (x, n = 2) => { const s = de(x, n); return s.includes(",") ? s.replace(/0+$/, "").replace(/,$/, "") : s; };
  // „1.234,5“, „1234,5“ und „1234.5“ verstehen
  function zahl(s) {
    s = String(s ?? "").trim().replace(/[€%\s]|kg|LDM/gi, "");
    if (!s) return NaN;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN;
  }

  // ---------- Spedition ----------
  const lademeter = (l, b, anzahl = 1, stapel = 1) => l * b / 2.4 * anzahl / stapel;
  function frachtLkw(l, b, h, anzahl, kg, p = {}) {
    const f = { cbm: p.cbm || 333, ldm: p.ldm || 1650 };
    const v = l * b * h * anzahl, m = lademeter(l, b, anzahl, p.stapel || 1);
    const k = { tatsaechlich: kg, volumen: v * f.cbm, lademeter: m * f.ldm };
    return { ...k, cbm: v, ldm: m, pflichtig: Math.max(kg, k.volumen, k.lademeter) };
  }
  function frachtLuft(lcm, bcm, hcm, anzahl, kg, teiler = 6000) {
    const vol = lcm * bcm * hcm * anzahl / teiler;
    return { volumen: vol, pflichtig: aufHalbe(Math.max(vol, kg)) };
  }
  const frachtSee = (cbm, tonnen, rate) => { const wm = Math.max(cbm, tonnen); return { wm, fracht: rund(wm * rate) }; };
  // Eine Tagesfahrt: nach spätestens 4,5 h Lenkzeit 45 min Pause
  const pausen = (lenkMin) => Math.max(0, Math.ceil(lenkMin / 270) - 1) * 45;
  const uhr = (min) => { min = ((Math.round(min) % 1440) + 1440) % 1440; return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0"); };
  const uhrMin = (s) => { const m = /^\s*(\d{1,2})[:.](\d{2})\s*(Uhr)?\s*$/i.exec(s || ""); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : NaN; };

  // ---------- Übungsaufgaben ----------
  const TYPEN = { ldm: "Lademeter", lkw: "Frachtpflichtiges Gewicht (LKW)", luft: "Volumengewicht Luftfracht", see: "Seefracht W/M", maut: "Maut", lenk: "Lenk- und Ruhezeiten", kalk: "Angebot kalkulieren", prozent: "Prozentrechnung", dreisatz: "Dreisatz", skonto: "Skonto" };
  function aufgabe(typ, rnd = Math.random) {
    const w = (a) => a[Math.floor(rnd() * a.length)], z = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    if (typ === "ldm") {
      const p = w([["Europaletten", 1.2, 0.8], ["Industriepaletten", 1.2, 1.0], ["Kisten", w([1.4, 1.6, 2.0]), w([0.9, 1.1, 1.2])]]);
      const st = w([1, 1, 2]), n = z(2, 12) * st, r = lademeter(p[1], p[2], n, st);
      return { typ, einheit: "LDM", loesung: rund(r), tol: 0.011,
        text: `${n} ${p[0]} (${kurz(p[1])} m × ${kurz(p[2])} m) werden geladen, ${st === 2 ? "zweifach gestapelt" : "nicht stapelbar"}. Wie viele Lademeter sind das? (auf 2 Stellen)`,
        weg: ["Lademeter = Länge × Breite ÷ 2,40 m × Anzahl" + (st > 1 ? " ÷ Stapelfaktor" : ""), `${kurz(p[1])} × ${kurz(p[2])} ÷ 2,40 × ${n}${st > 1 ? " ÷ 2" : ""} = ${de(r)} LDM`] };
    }
    if (typ === "lkw") {
      const l = w([0.8, 1.2, 1.4]), b = w([0.8, 1.0, 1.2]), h = w([0.9, 1.1, 1.5, 1.8, 2.2]), n = z(2, 8), kg = n * z(8, 90) * 10, ldm = w([1650, 1750, 1850]);
      const f = frachtLkw(l, b, h, n, kg, { ldm });
      return { typ, einheit: "kg", loesung: rund(f.pflichtig, 0), tol: 1.01,
        text: `${n} Packstücke, je ${kurz(l)} m × ${kurz(b)} m × ${kurz(h)} m, nicht stapelbar, zusammen ${kurz(kg)} kg. Es gilt: 1 m³ = 333 kg, 1 LDM = ${kurz(ldm)} kg. Wie hoch ist das frachtpflichtige Gewicht? (volle kg)`,
        weg: [`Tatsächlich: ${kurz(kg)} kg`, `Volumen: ${kurz(f.cbm, 3)} m³ × 333 = ${de(f.volumen)} kg`, `Lademeter: ${kurz(f.ldm, 4)} LDM × ${kurz(ldm)} = ${de(f.lademeter)} kg`, `Der höchste Wert zählt: ${de(f.pflichtig, 0)} kg`] };
    }
    if (typ === "luft") {
      const l = z(4, 12) * 10, b = z(3, 8) * 10, h = z(3, 10) * 10, n = z(1, 9), kg = n * z(6, 60), f = frachtLuft(l, b, h, n, kg);
      return { typ, einheit: "kg", loesung: f.pflichtig, tol: 0.01,
        text: `${n} Karton${n > 1 ? "s" : ""}, je ${l} × ${b} × ${h} cm, zusammen ${kurz(kg)} kg, gehen per Luftfracht. Volumenverhältnis 1 : 6 (÷ 6000). Wie hoch ist das frachtpflichtige Gewicht? (auf die nächsten 0,5 kg aufrunden)`,
        weg: [`Volumengewicht: ${l} × ${b} × ${h} × ${n} ÷ 6000 = ${de(f.volumen)} kg`, `Tatsächliches Gewicht: ${kurz(kg)} kg`, `Höherer Wert, auf 0,5 kg aufgerundet: ${de(f.pflichtig, 1)} kg`] };
    }
    if (typ === "see") {
      const cbm = z(20, 180) / 10, t = z(10, 200) / 10, rate = z(8, 30) * 5, f = frachtSee(cbm, t, rate);
      return { typ, einheit: "USD", loesung: f.fracht, tol: 0.011,
        text: `Stückgut per Seeschiff: ${kurz(cbm)} m³ und ${kurz(t)} t. Die Rate beträgt ${rate} USD W/M. Wie hoch ist die Grundfracht?`,
        weg: ["W/M: Es zählt m³ oder t, je nachdem, was höher ist.", `Höherer Wert: ${kurz(f.wm)}`, `${kurz(f.wm)} × ${rate} = ${de(f.fracht)} USD`] };
    }
    if (typ === "maut") {
      const km = z(60, 780), ct = z(180, 360) / 10, leer = w([0, 0, z(10, 60)]), e = rund(km * ct / 100);
      return { typ, einheit: "€", loesung: e, tol: 0.011,
        text: `Ein LKW fährt ${km + leer} km, davon ${km} km auf mautpflichtigen Straßen. Der Mautsatz in dieser Aufgabe beträgt ${de(ct, 1)} Cent je km. Wie viel Maut fällt an?`,
        weg: ["Nur die mautpflichtigen Kilometer zählen.", `${km} km × ${de(ct / 100, 3)} € = ${de(e)} €`] };
    }
    if (typ === "lenk") {
      const v = w([60, 64, 68, 72, 76, 80]), viertel = z(8, 36), km = v * viertel / 4, min = viertel * 15, ab = z(20, 36) * 15, p = pausen(min), an = ab + min + p;
      return { typ, zeit: true, einheit: "Uhr", loesung: an % 1440,
        text: `Ein Fahrer startet ausgeruht um ${uhr(ab)} Uhr. Er fährt ${kurz(km)} km mit durchschnittlich ${v} km/h und macht nur die vorgeschriebene Fahrtunterbrechung (am Stück). Wann kommt er an? (hh:mm)`,
        weg: [`Lenkzeit: ${kurz(km)} ÷ ${v} = ${kurz(min / 60)} h (${Math.floor(min / 60)} h ${min % 60} min)`, p ? "Mehr als 4,5 h Lenkzeit: einmal 45 min Pause" : "Höchstens 4,5 h Lenkzeit: keine Pause vorgeschrieben", `Ankunft: ${uhr(an)} Uhr`] };
    }
    if (typ === "kalk") {
      const km = z(12, 90) * 10, satz = z(90, 150) / 100, h = z(4, 14), lohn = z(26, 38), maut = z(5, 25) * 10, gk = w([10, 12, 15, 20]), gw = w([5, 8, 10]);
      const einzel = rund(km * satz + h * lohn + maut), selbst = rund(einzel * (1 + gk / 100)), preis = rund(selbst * (1 + gw / 100));
      return { typ, einheit: "€", loesung: preis, tol: 0.03,
        text: `Für einen Transport über ${km} km rechnest du ${de(satz)} € je km, ${h} Fahrerstunden zu ${lohn} € und ${maut} € Maut. Dazu kommen ${gk} % Gemeinkosten und auf die Selbstkosten ${gw} % Gewinn. Wie hoch ist der Angebotspreis netto?`,
        weg: [`Einzelkosten: ${km} × ${de(satz)} € + ${h} × ${lohn} € + ${maut} € = ${de(einzel)} €`, `Selbstkosten: ${de(einzel)} € × ${de(1 + gk / 100)} = ${de(selbst)} €`, `Angebotspreis: ${de(selbst)} € × ${de(1 + gw / 100)} = ${de(preis)} €`] };
    }
    if (typ === "prozent") {
      const p = z(2, 40), g = z(4, 90) * 50, art = z(0, 2), wert = rund(g * p / 100);
      if (art === 0) return { typ, einheit: "€", loesung: wert, tol: 0.011, text: `Ein Kunde bekommt ${p} % Rabatt auf ${kurz(g)} €. Wie viel Euro Rabatt sind das?`, weg: ["Prozentwert = Grundwert × Prozentsatz ÷ 100", `${kurz(g)} × ${p} ÷ 100 = ${de(wert)} €`] };
      if (art === 1) return { typ, einheit: "%", loesung: p, tol: 0.011, text: `Von ${kurz(g)} € Umsatz sind ${de(wert)} € Dieselkosten. Wie viel Prozent sind das?`, weg: ["Prozentsatz = Prozentwert ÷ Grundwert × 100", `${de(wert)} ÷ ${kurz(g)} × 100 = ${p} %`] };
      const neu = rund(g * (1 + p / 100));
      return { typ, einheit: "€", loesung: g, tol: 0.03, text: `Nach einer Erhöhung um ${p} % kostet ein Transport ${de(neu)} €. Wie hoch war der Preis vorher?`, weg: [`Der neue Preis sind ${100 + p} %.`, `${de(neu)} ÷ ${100 + p} × 100 = ${de(g)} €`] };
    }
    if (typ === "dreisatz") {
      if (rnd() < 0.5) { const v = z(22, 34), a = z(1, 5) * 100, b = z(12, 95) * 10, l1 = rund(v * a / 100), l2 = rund(v * b / 100);
        return { typ, einheit: "Liter", loesung: l2, tol: 0.011, text: `Ein LKW verbraucht auf ${a} km ${kurz(l1)} Liter Diesel. Wie viel verbraucht er auf ${b} km?`, weg: ["Mehr Kilometer, mehr Diesel (gerades Verhältnis)", `1 km: ${kurz(l1)} ÷ ${a} = ${kurz(v / 100, 4)} Liter`, `${b} km: ${kurz(v / 100, 4)} × ${b} = ${de(l2)} Liter`] }; }
      const m = z(2, 6), n = w([2, 3, 4, 5, 6, 8].filter((x) => x !== m)), h = z(2, 10), l = rund(m * h / n);
      return { typ, einheit: "Stunden", loesung: l, tol: 0.011, text: `${m} Lagerarbeiter brauchen für das Entladen ${h} Stunden. Wie lange brauchen ${n} Lagerarbeiter bei gleichem Tempo? (Stunden als Dezimalzahl, 2 Stellen)`, weg: ["Mehr Leute, weniger Zeit (umgekehrtes Verhältnis)", `1 Person: ${m} × ${h} = ${m * h} Stunden`, `${n} Personen: ${m * h} ÷ ${n} = ${de(l)} Stunden`] };
    }
    if (typ === "skonto") {
      const b = z(30, 900) * 10, s = w([2, 3]), ab = rund(b * s / 100), za = rund(b - ab);
      return { typ, einheit: "€", loesung: za, tol: 0.011, text: `Eine Rechnung lautet auf ${de(b)} €. Zahlungsbedingung: 10 Tage ${s} % Skonto, 30 Tage netto. Du zahlst nach ${z(3, 10)} Tagen. Wie viel überweist du?`, weg: [`Skonto: ${de(b)} € × ${s} ÷ 100 = ${de(ab)} €`, `Überweisung: ${de(b)} € − ${de(ab)} € = ${de(za)} €`] };
    }
    throw new Error("Unbekannter Aufgabentyp: " + typ);
  }
  function pruefe(a, eingabe) {
    const x = a.zeit ? uhrMin(eingabe) : zahl(eingabe);
    if (Number.isNaN(x)) return null;
    return a.zeit ? x === a.loesung : Math.abs(x - a.loesung) <= a.tol;
  }

  // ---------- Laderaum (Maße in cm, Draufsicht) ----------
  const FAHRZEUGE = {
    sattel: { name: "Sattelauflieger 13,60 m", l: 1360, b: 245, h: 270, kg: 24000 },
    zwoelf: { name: "Motorwagen 7,20 m", l: 720, b: 245, h: 240, kg: 5500 },
    c20: { name: "20-Fuß-Container", l: 590, b: 235, h: 239, kg: 28000 },
    c40: { name: "40-Fuß-Container", l: 1203, b: 235, h: 239, kg: 26500 },
    c40hc: { name: "40-Fuß-High-Cube", l: 1203, b: 235, h: 269, kg: 26500 },
  };
  function lege(stapel, F, prefQuer, nachStart) {
    const da = [], rest = [];
    for (const s of stapel) {
      const lagen = [[s.l, s.b], [s.b, s.l]].sort((p, q) => prefQuer ? p[0] - q[0] : q[0] - p[0]);
      let best = null;
      const ys = [...new Set([0, ...da.map((d) => d.y + d.b)])];
      lagen.forEach(([l, b], rang) => ys.forEach((y) => {
        if (y + b > F.b + EPS) return;
        let x = 0;
        for (const d of da) if (y < d.y + d.b - EPS && d.y < y + b - EPS) x = Math.max(x, d.x + d.l);
        if (x + l > F.l + EPS) return;
        const wert = nachStart ? [x, y, rang] : [x + l, y, rang];
        if (!best || wert[0] < best.wert[0] - EPS || (Math.abs(wert[0] - best.wert[0]) < EPS && (wert[1] < best.wert[1] - EPS || (Math.abs(wert[1] - best.wert[1]) < EPS && wert[2] < best.wert[2]))))
          best = { wert, x, y, l, b };
      }));
      if (best) da.push({ x: best.x, y: best.y, l: best.l, b: best.b, art: s.art, lagen: s.lagen }); else rest.push(s);
    }
    return { da, rest };
  }
  function planen(posten, F) {
    const stapel = [], warn = [];
    let kg = 0, stueck = 0;
    posten.forEach((p, art) => {
      kg += p.kg * p.anzahl; stueck += p.anzahl;
      if (p.h > F.h) { warn.push(`„${p.name}“ ist höher als der Laderaum.`); stapel.push(...Array.from({ length: p.anzahl }, () => ({ ...p, art, lagen: 1, zuHoch: true }))); return; }
      const je = p.stapelbar ? Math.min(2, Math.floor(F.h / p.h)) : 1;
      for (let n = p.anzahl; n > 0; n -= je) stapel.push({ l: p.l, b: p.b, art, lagen: Math.min(je, n) });
    });
    const gut = stapel.filter((s) => !s.zuHoch), hoch = stapel.filter((s) => s.zuHoch);
    const folgen = [gut, [...gut].sort((a, b) => b.l * b.b - a.l * a.b), [...gut].sort((a, b) => Math.max(b.l, b.b) - Math.max(a.l, a.b))];
    let best = null;
    for (const f of folgen) for (const q of [true, false]) for (const s of [true, false]) {
      const e = lege(f, F, q, s), drin = e.da.reduce((a, d) => a + d.lagen, 0), ende = Math.max(0, ...e.da.map((d) => d.x + d.l));
      if (!best || drin > best.drin || (drin === best.drin && ende < best.ende)) best = { ...e, drin, ende };
    }
    if (kg > F.kg) warn.push(`Zu schwer: ${de(kg, 0)} kg bei höchstens ${de(F.kg, 0)} kg Nutzlast.`);
    const fehlt = best.rest.reduce((a, r) => a + r.lagen, 0) + hoch.length;
    if (fehlt) warn.push(`${fehlt} von ${stueck} Packstücken passen nicht hinein.`);
    const flaeche = best.da.reduce((a, d) => a + d.l * d.b, 0);
    return { plaetze: best.da, geladen: best.drin, fehlt, kg, stueck, laenge: best.ende, frei: F.l - best.ende, auslastung: flaeche / (F.l * F.b) * 100,
      ldm: gut.reduce((a, s) => a + lademeter(s.l / 100, s.b / 100), 0), warn };
  }

  // ---------- Daten, Fristen, Karteikarten ----------
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const tag = (s) => { const [j, m, t] = s.split("-").map(Number); return new Date(j, m - 1, t, 12); };
  const plusTage = (s, n) => { const d = tag(s); d.setDate(d.getDate() + n); return iso(d); };
  const tageBis = (s, heute) => Math.round((tag(s) - tag(heute)) / 864e5);
  function minusMonate(s, n) { const [j, m, t] = s.split("-").map(Number), d = new Date(j, m - 1 - n, 1, 12), letzter = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(t, letzter)); return iso(d); }
  const kuendigenBis = (ende, zahl_, einheit) => !ende ? "" : einheit === "Monate" ? minusMonate(ende, zahl_) : plusTage(ende, -zahl_ * (einheit === "Wochen" ? 7 : 1));
  const FAECHER = [0, 1, 3, 7, 14, 30];
  const karteWeiter = (st, gewusst, heute) => { const fach = gewusst ? Math.min(5, (st?.fach || 0) + 1) : 0; return { fach, faellig: plusTage(heute, FAECHER[fach]) }; };
  // Englische Antwort vergleichen: Groß/klein, Satzzeichen, Artikel, "to" und amerikanische Schreibweise sind egal
  const US = { meter: "metre", center: "centre", program: "programme", check: "cheque", organizing: "organising", apologize: "apologise", inquiry: "enquiry", im: "i am", ill: "i will", didnt: "did not" };
  const enForm = (s) => String(s ?? "").toLowerCase().replace(/[’'`´]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").map((w) => US[w] || w).join(" ").replace(/^(to|the|an|a) (?=.)/, "");
  const enPruefe = (soll, eingabe) => { const x = enForm(eingabe); return !!x && (soll.split(" / ").some((s) => enForm(s) === x) || enForm(soll) === x); };
  const enSatz = (en) => !en.includes(" / ") && en.split(" ").length >= 5;
  function mische(a, rnd = Math.random) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // Übungsrunde: zuerst fällige Wiederholungen, dann Neues, zuletzt der Rest
  function enRunde(liste, stand, heute, n = 10, rnd = Math.random) {
    const rang = (w) => { const s = stand[w[0]]; return !s ? 1 : s.faellig <= heute ? 0 : 2; };
    return mische(liste, rnd).sort((a, b) => rang(a) - rang(b)).slice(0, n);
  }
  const enAuswahl = (w, thema, alle, i, rnd = Math.random) => { const da = new Set([w[i]]); for (const x of [...mische(thema, rnd), ...mische(alle, rnd)]) if (da.size < 4) da.add(x[i]); return mische([...da], rnd); };
  const note = (p) => p >= 92 ? 1 : p >= 81 ? 2 : p >= 67 ? 3 : p >= 50 ? 4 : p >= 30 ? 5 : 6;
  // Lernserie: Tage in Folge mit erreichtem Ziel; heute darf noch offen sein
  function serie(tage, h) { let d = tage[h]?.ok ? h : plusTage(h, -1), n = 0; while (tage[d]?.ok) { n++; d = plusTage(d, -1); } return n; }

  // ---------- Lebenslauf ----------
  const STATIONEN = ["Berufserfahrung", "Umschulung und Ausbildung", "Praktikum", "Weiterbildung", "Schule"];
  // "9/2019", "09.2019", "2019-09" oder nur "2019"; null = nicht lesbar
  function monatJahr(s) { s = String(s || "").trim(); let m = /^(\d{1,2})\s*[\/.\-]\s*(\d{4})$/.exec(s), j; if (m) j = [m[2], m[1]]; else if ((m = /^(\d{4})-(\d{1,2})$/.exec(s))) j = [m[1], m[2]]; else if (/^\d{4}$/.test(s)) j = [s]; else return null;
    return +j[0] < 1940 || +j[0] > 2100 || (j[1] && (+j[1] < 1 || +j[1] > 12)) ? null : j[1] ? j[1].padStart(2, "0") + "/" + j[0] : j[0]; }
  const mjWert = (s, ende) => { const [a, b] = s.split("/"); return b ? +b * 12 + +a : +a * 12 + (ende ? 12 : 1); };
  const zeitraum = (s) => !s.bis ? "seit " + s.von : s.bis === s.von ? s.von : `${s.von} – ${s.bis}`;
  const stationen = (l) => [...l].sort((a, b) => (b.bis ? mjWert(b.bis, true) : 1e9) - (a.bis ? mjWert(a.bis, true) : 1e9) || mjWert(b.von) - mjWert(a.von));
  function lebenslauf(p, l, st, h) {
    const z = (s) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean), dt = (s) => s.split("-").reverse().join("."), teile = [];
    const dazu = (titel, zeilen) => { zeilen = zeilen.filter((x) => x[1] || x[2]); if (zeilen.length) teile.push({ titel, zeilen }); };
    dazu("Persönliche Daten", [["Geboren", "", [l.geb && dt(l.geb), l.gebort && "in " + l.gebort].filter(Boolean).join(" ")], ["Staatsangehörigkeit", "", l.staat || ""], ["Familienstand", "", l.familie || ""]]);
    for (const art of STATIONEN) dazu(art, stationen(st.filter((s) => s.art === art)).map((s) => [zeitraum(s), s.was, [s.wo, ...z(s.details).map((x) => "– " + x.replace(/^[-–•]\s*/, ""))].filter(Boolean).join("\n")]));
    dazu("Kenntnisse", [["Sprachen", "", z(l.sprachen).join("\n")], ["Computer", "", z(l.edv).join("\n")], ["Führerschein", "", l.fs || ""]]);
    dazu("Interessen", [["", "", z(l.hobbys).join(", ")]]);
    return { name: p.name, kontakt: [p.strasse, p.ort, p.tel, p.mail].filter(Boolean).join("  |  "), teile, schluss: `${(p.ort || "").replace(/^\d{4,5}\s+/, "")}, ${dt(h)}` };
  }
  const proMonat = (cent, takt) => Math.round(cent / ({ monatlich: 1, vierteljährlich: 3, halbjährlich: 6, jährlich: 12 }[takt] || 1));

  // ---------- Dokumente erkennen ----------
  const MON = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
  const DATUM = "(\\d{1,2})\\.\\s?(?:(\\d{1,2})\\.\\s?(\\d{4}|\\d{2})(?!\\d)|(" + MON.join("|") + ")\\s+(\\d{4}))";
  function alsDatum(m, o = 1) {
    const t = +m[o], mo = m[o + 1] ? +m[o + 1] : MON.indexOf((m[o + 3] || "").toLowerCase()) + 1; let j = +(m[o + 2] || m[o + 4]); if (j < 100) j += 2000;
    const d = new Date(j, mo - 1, t, 12); return d.getMonth() === mo - 1 && d.getDate() === t && j > 1990 && j < 2100 ? iso(d) : "";
  }
  const ARTEN = [["Mahnung", /\bmahnung|zahlungserinnerung/i], ["Rechnung", /\brechnung(s|\b)|rechnungsnummer|invoice/i], ["Vertrag", /\bvertrag(s|\b)|versicherungsschein/i], ["Bescheid", /\bbescheid\b/i],
    ["Lohn", /entgeltabrechnung|lohnabrechnung|gehaltsabrechnung/i], ["Kontoauszug", /kontoauszug/i], ["Bescheinigung", /bescheinigung|zeugnis|zertifikat/i]];
  function erkenne(text, heute) {
    const t = String(text || "").replace(/\u00a0/g, " "), zeilen = t.split(/\n/).map((x) => x.trim()).filter(Boolean);
    const art = (ARTEN.find(([, r]) => r.test(t)) || ["Brief"])[0];
    const firma = zeilen.slice(0, 40).find((z) => /\b(GmbH|AG|SE|KG|e\.\s?V\.|UG|OHG|mbH|Bank|Sparkasse|Krankenkasse|Versicherung|Jobcenter|Agentur für Arbeit|Finanzamt|Stadt|Gemeinde|Stadtwerke)\b/i.test(z) && z.length < 90);
    const kern = /^.*?\b(?:GmbH|AG|SE|KG|UG|OHG|e\.\s?V\.)(?=\s|$|[,·|])/.exec(firma || "");
    const absender = (kern ? kern[0] : firma || "").split(/\s[·•|,–]\s|,\s/)[0].trim().slice(0, 50);
    const mitWort = new RegExp("(?:rechnungsdatum|datum|vom|den)\\s*:?\\s*" + DATUM, "i").exec(t), erstes = new RegExp(DATUM, "i").exec(t);
    const datum = (mitWort && alsDatum(mitWort)) || (erstes && alsDatum(erstes)) || heute;
    const fr = new RegExp("(?:zahlbar bis|fällig (?:am|bis)|bis (?:spätestens )?(?:zum |am )?|spätestens (?:am |bis )?(?:zum )?)\\s*:?\\s*" + DATUM, "i").exec(t);
    let frist = fr ? alsDatum(fr) : "";
    if (!frist) { const n = /(?:innerhalb|binnen)\s+(?:von\s+)?(\d{1,3})\s+Tagen/i.exec(t); if (n) frist = plusTage(datum, +n[1]); }
    const b = /(?:gesamtbetrag|rechnungsbetrag|endbetrag|zahlbetrag|zu zahlen(?:der betrag)?|gesamtsumme|bruttobetrag)[^\d\n]{0,40}\n?[^\d\n]{0,10}(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})/i.exec(t);
    return { art, absender, datum, frist, betrag: b ? zahl(b[1]) : null };
  }
  const dateiname = (d) => [d.datum, d.absender || "Unbekannt", d.art].join(" ").replace(/[\/\\:*?"<>|\x00-\x1f]/g, "-").replace(/\s+/g, " ").replace(/^\.+/, "").trim().slice(0, 120) + ".pdf";

  // Zeit von a bis b in ganzen Kalendermonaten und restlichen Tagen: "3 Monaten und 19 Tagen"
  function dauer(a, b) {
    const [j, m, t] = a.split("-").map(Number), plus = (n) => { const l = new Date(j, m + n, 0).getDate(); return iso(new Date(j, m - 1 + n, Math.min(t, l))); };
    let n = 0; while (plus(n + 1) <= b) n++;
    const r = tageBis(b, plus(n)), w = (z, e, v) => z ? `${z} ${z === 1 ? e : v}` : "";
    return [w(n, "Monat", "Monaten"), w(r, "Tag", "Tagen")].filter(Boolean).join(" und ") || "0 Tagen";
  }

  // Offene Raten: vom Tag der letzten Rate in Zahlungsschritten zurück bis heute (heute fällige zählt noch als offen)
  function raten(ende, takt, h) {
    if (!ende) return 0;
    const [j, m, t] = ende.split("-").map(Number), s = { monatlich: 1, vierteljährlich: 3, halbjährlich: 6, jährlich: 12 }[takt] || 1;
    let n = 0; while (iso(new Date(j, m - 1 - n * s, Math.min(t, new Date(j, m - n * s, 0).getDate()))) >= h) n++;
    return n;
  }

  // Mit Beginn: n-te Rate ab der ersten; Gesamtzahl aus Beginn und Ende
  const SCHRITT = { monatlich: 1, vierteljährlich: 3, halbjährlich: 6, jährlich: 12 };
  function rateAm(beginn, takt, n) { const [j, m, t] = beginn.split("-").map(Number), k = m - 1 + (n - 1) * (SCHRITT[takt] || 1); return iso(new Date(j, k, Math.min(t, new Date(j, k + 1, 0).getDate()))); }
  function tilgung(beginn, ende, takt, h) {
    if (!beginn) return { gesamt: null, bezahlt: null, offen: raten(ende, takt, h) };
    const [a, b] = beginn.split("-").map(Number), [c, d] = ende.split("-").map(Number), gesamt = Math.floor(((c - a) * 12 + d - b) / (SCHRITT[takt] || 1)) + 1;
    let bezahlt = 0; for (let n = 1; n <= gesamt; n++) { const t = rateAm(beginn, takt, n); if ((t < ende ? t : ende) < h) bezahlt++; }
    return { gesamt, bezahlt, offen: gesamt - bezahlt };
  }

  // ---------- Anschreiben ----------
  const lang = (s) => { const [j, m, t] = s.split("-").map(Number); return `${t}. ${MON[m - 1][0].toUpperCase() + MON[m - 1].slice(1)} ${j}`; };
  const satz = (s) => { s = String(s || "").trim(); return s && !/[.!?]$/.test(s) ? s + "." : s; };
  const SCHULE = "der WBS TRAINING";   // Vorgabe, in „Meine Daten“ änderbar
  // Nur Angaben aus dem Profil; leere Felder fallen weg, es wird nichts dazuerfunden.
  function anschreiben(p, b) {
    const nach = (b.person || "").trim().replace(/^(Frau|Herrn?)\s+/i, ""), form = b.anrede === "Frau" || b.anrede === "Herr" ? b.anrede : "";
    const anrede = nach && form ? `${form === "Frau" ? "Sehr geehrte Frau" : "Sehr geehrter Herr"} ${nach.split(/\s+/).pop()},` : nach ? `Guten Tag ${nach},` : "Sehr geehrte Damen und Herren,";
    const zeit = p.von && p.bis ? `vom ${lang(p.von)} bis zum ${lang(p.bis)}` : "";
    return { betreff: "Bewerbung um einen Praktikumsplatz" + (zeit ? " " + zeit : ""), text: [anrede,
      `ich mache gerade eine Umschulung ${/^Kaufmann\/-frau/.test(p.beruf) ? "zum/zur" : /^Kauffrau/.test(p.beruf) ? "zur" : "zum"} ${p.beruf}${(p.schule ?? SCHULE) ? " bei " + (p.schule ?? SCHULE) : ""}. Dazu gehört ein längeres Praktikum im Betrieb, und dafür bewerbe ich mich bei ${b.firma}.`,
      satz(b.grund), satz(p.vorher),
      "Bis zum Praktikum habe ich im Unterricht unter anderem Güterkraftverkehr, Sammelgut, Luftfracht, Lager und Zoll durchgenommen. Im Betrieb möchte ich mitarbeiten und lernen, wie das im Alltag läuft: wie ein Auftrag hereinkommt, wie eine Tour geplant wird und was man tut, wenn etwas nicht nach Plan geht.",
      satz(p.staerke),
      (zeit ? `Das Praktikum geht ${zeit}. ` : "") + "Wenn das für Sie passt, freue ich mich über ein Gespräch. Rufen Sie mich gern an oder schreiben Sie mir."].filter(Boolean).join("\n\n") };
  }

  return { rateAm, tilgung, raten, dauer, lang, SCHULE, anschreiben, rund, de, kurz, zahl, lademeter, frachtLkw, frachtLuft, frachtSee, pausen, uhr, uhrMin, TYPEN, aufgabe, pruefe, FAHRZEUGE, planen,
    iso, tag, plusTage, tageBis, kuendigenBis, karteWeiter, enForm, enPruefe, enSatz, enRunde, enAuswahl, mische, note, serie, STATIONEN, monatJahr, mjWert, zeitraum, stationen, lebenslauf, proMonat, erkenne, dateiname };
})();
