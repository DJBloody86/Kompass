let ok = 0, fehler = [];
const gleich = (name, a, b) => { JSON.stringify(a) === JSON.stringify(b) ? ok++ : fehler.push(`${name}: ${JSON.stringify(a)} statt ${JSON.stringify(b)}`); };
gleich("Europalette", R.rund(R.lademeter(1.2, 0.8)), 0.4);
gleich("Industriepalette", R.rund(R.lademeter(1.2, 1.0)), 0.5);
gleich("LKW Lademeter zählt", R.rund(R.frachtLkw(1.2, 0.8, 1, 2, 300).pflichtig), 1320);
gleich("LKW Gewicht zählt", R.frachtLkw(1.2, 0.8, 1, 2, 5000).pflichtig, 5000);
gleich("Luft", R.frachtLuft(100, 60, 50, 1, 20).pflichtig, 50);
gleich("Luft aufrunden", R.frachtLuft(10, 10, 10, 1, 20.1).pflichtig, 20.5);
gleich("See", R.frachtSee(5, 3, 100).fracht, 500);
gleich("Pause 4,5 h", R.pausen(270), 0); gleich("Pause 4,75 h", R.pausen(285), 45); gleich("Pause 9 h", R.pausen(540), 45);
gleich("Zahl", ["1.234,5", "1234.5", "1.650", "12,5 kg", "abc", ""].map(R.zahl).map(String), ["1234.5", "1234.5", "1650", "12.5", "NaN", "NaN"]);
gleich("de", [R.de(1234567.891), R.kurz(12.5), R.kurz(100), R.de(-3.5)], ["1.234.567,89", "12,5", "100", "-3,50"]);
let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
for (const t in R.TYPEN) for (let i = 0; i < 500; i++) { const a = R.aufgabe(t, rnd), e = a.zeit ? R.uhr(a.loesung) : R.de(a.loesung);
  if (R.pruefe(a, e) !== true || R.pruefe(a, a.zeit ? R.uhr(a.loesung + 45) : R.de(a.loesung + 3)) !== false || /NaN|undefined/.test(a.text + a.weg.join())) { fehler.push(t + ": " + a.text); break; } ok++; }
const euro = (n, x) => [{ name: "Euro", l: 120, b: 80, h: 150, kg: 100, anzahl: n, ...x }];
const pass = (n, f, x) => R.planen(euro(n, x), R.FAHRZEUGE[f]).geladen;
gleich("34 Euro im Sattel", pass(40, "sattel"), 34); gleich("11 Euro im 20 Fuß", pass(15, "c20"), 11);
gleich("40 Fuß", pass(30, "c40") >= 24, true); gleich("gestapelt", pass(68, "sattel", { h: 120, stapelbar: true }), 68);
for (const f in R.FAHRZEUGE) { const F = R.FAHRZEUGE[f], p = R.planen([...euro(9), { name: "K", l: 200, b: 110, h: 100, kg: 50, anzahl: 4 }, { name: "M", l: 60, b: 40, h: 40, kg: 5, anzahl: 11 }], F).plaetze;
  gleich("überlappungsfrei " + f, p.some((a, i) => a.x < 0 || a.y < 0 || a.x + a.l > F.l + 1e-6 || a.y + a.b > F.b + 1e-6 || p.some((b, j) => j > i && a.x < b.x + b.l - 1e-6 && b.x < a.x + a.l - 1e-6 && a.y < b.y + b.b - 1e-6 && b.y < a.y + a.b - 1e-6)), false); }
gleich("zu hoch", R.planen(euro(1, { h: 400 }), R.FAHRZEUGE.c20).fehlt, 1);
gleich("Kündigung", [R.kuendigenBis("2027-05-31", 3, "Monate"), R.kuendigenBis("2027-01-31", 2, "Wochen"), R.kuendigenBis("2027-02-28", 12, "Monate")], ["2027-02-28", "2027-01-17", "2026-02-28"]);
gleich("Sommerzeit", R.tageBis("2027-04-01", "2027-03-01"), 31);
gleich("Karte", [R.karteWeiter(null, true, "2026-12-31"), R.karteWeiter({ fach: 4 }, false, "2026-12-31")], [{ fach: 1, faellig: "2027-01-01" }, { fach: 0, faellig: "2026-12-31" }]);
gleich("Monatskosten", R.proMonat(12000, "jährlich"), 1000);
const d = R.erkenne("Stadtwerke Beispiel GmbH · Musterweg 1\nHerr Muster\nRechnungsdatum: 03.12.2026\nRechnungsnummer 55\nGesamtbetrag: 1.084,50 EUR\nBitte innerhalb von 14 Tagen zahlen.", "2026-12-22");
gleich("Rechnung", d, { art: "Rechnung", absender: "Stadtwerke Beispiel GmbH", datum: "2026-12-03", frist: "2026-12-17", betrag: 1084.5 });
gleich("Frist im Text", R.erkenne("Jobcenter Musterstadt\nMusterstadt, den 1. Dezember 2026\nBitte reichen Sie die Unterlagen bis zum 15. Januar 2027 ein.", "2026-12-22").frist, "2027-01-15");
gleich("Dateiname", R.dateiname({ datum: "2026-12-03", absender: "A/B: Test", art: "Rechnung" }), "2026-12-03 A-B- Test Rechnung.pdf");
gleich("Absender ohne Adresse", R.erkenne("Stadtwerke Beispiel GmbH Musterweg 1, 12345 Ort", "2026-12-22").absender, "Stadtwerke Beispiel GmbH");
{ const P = { beruf: "Kaufmann für Spedition und Logistikdienstleistung (IHK)", von: "2028-03-13", bis: "2028-10-13" }, a = R.anschreiben(P, { firma: "Muster Spedition" });
  gleich("Betreff", a.betreff, "Bewerbung um einen Praktikumsplatz vom 13. März 2028 bis zum 13. Oktober 2028");
  gleich("Brief ohne Lücken", /undefined|null|NaN|\n\n\n| {2}|\.\./.test(a.text) || !a.text.includes("bei Muster Spedition."), false);
  gleich("Anreden", [["Frau", "Anna Beispiel"], ["Herr", "Herrn Muster"], ["", "Kim Test"], ["Frau", ""]].map(([anrede, person]) => R.anschreiben(P, { firma: "X", anrede, person }).text.split("\n")[0]),
    ["Sehr geehrte Frau Beispiel,", "Sehr geehrter Herr Muster,", "Guten Tag Kim Test,", "Sehr geehrte Damen und Herren,"]);
  gleich("Eigene Sätze", R.anschreiben({ ...P, vorher: "Ich habe im Lager gearbeitet" }, { firma: "X" }).text.includes("\n\nIch habe im Lager gearbeitet.\n\n"), true); }
gleich("Dauer", [["2026-12-22", "2027-04-10"], ["2026-12-22", "2027-01-22"], ["2026-12-22", "2027-01-23"], ["2026-12-22", "2027-01-21"], ["2027-01-31", "2027-02-28"], ["2027-01-31", "2027-03-30"], ["2026-12-22", "2028-12-22"], ["2026-12-22", "2026-12-23"]].map(([a, b]) => R.dauer(a, b)),
  ["3 Monaten und 19 Tagen", "1 Monat", "1 Monat und 1 Tag", "30 Tagen", "1 Monat", "1 Monat und 30 Tagen", "24 Monaten", "1 Tag"]);
gleich("Raten", [["2028-10-01", "monatlich"], ["2026-12-22", "monatlich"], ["2026-12-21", "monatlich"], ["2027-01-22", "monatlich"], ["2027-01-21", "monatlich"], ["2027-12-01", "vierteljährlich"], ["2028-12-01", "jährlich"], ["2027-03-31", "monatlich"], ["", "monatlich"]].map(([e, t]) => R.raten(e, t, "2026-12-22")), [22, 1, 0, 2, 1, 4, 2, 4, 0]);
gleich("Tilgung", [["2026-06-01", "2028-10-01", "monatlich"], ["2026-12-22", "2027-02-22", "monatlich"], ["2027-03-01", "2027-05-01", "monatlich"], ["2026-01-01", "2026-06-01", "monatlich"], ["2026-03-15", "2026-12-01", "vierteljährlich"], ["2026-10-31", "2027-02-28", "monatlich"], ["", "2028-10-01", "monatlich"]].map(([a, b, t]) => { const x = R.tilgung(a, b, t, "2026-12-22"); return [x.gesamt, x.bezahlt, x.offen]; }),
  [[29, 7, 22], [3, 0, 3], [3, 0, 3], [6, 6, 0], [4, 4, 0], [5, 2, 3], [null, null, 22]]);
gleich("Letzte Rate", [["2026-06-01", "monatlich", 29], ["2026-10-31", "monatlich", 5], ["2026-03-15", "vierteljährlich", 4], ["2026-05-05", "monatlich", 1]].map((x) => R.rateAm(...x)), ["2028-10-01", "2027-02-28", "2026-12-15", "2026-05-05"]);
{ let f = 0; for (const t of ["monatlich", "vierteljährlich", "halbjährlich", "jährlich"]) for (let n = 1; n <= 60; n++) for (const b of ["2025-01-31", "2026-02-28", "2024-02-29", "2026-08-15"]) { const x = R.tilgung(b, R.rateAm(b, t, n), t, "2026-12-22"); if (x.gesamt !== n || x.bezahlt + x.offen !== n) f++; } gleich("Anzahl hin und zurück", f, 0); }
gleich("leer", R.erkenne("", "2026-12-22").datum, "2026-12-22");
gleich("Englisch vergleichen", [["lorry / truck", "Truck"], ["lorry / truck", "the lorry"], ["to deliver", "deliver"], ["cost-effective", "cost effective"], ["I will put you through.", "I'll put you through"], ["CV", "cv"], ["to collect / to pick up", "pick up"], ["invoice", "voice"], ["invoice", ""], ["invoice", "the"]].map((x) => R.enPruefe(...x)), [true, true, true, true, true, true, true, false, false, false]);
{ const alle = Object.values(ENGLISCH).flatMap((t) => t.w), en = alle.map((w) => w[0]), dt = alle.map((w) => w[1]);
  gleich("Wortschatz eindeutig", [new Set(en).size, new Set(dt).size], [alle.length, alle.length]);
  gleich("Wortschatz vollständig", alle.filter((w) => ![2, 4].includes(w.length) || w.some((x) => !x || x !== x.trim())), []);
  gleich("Jedes Wort lösbar", alle.filter((w) => !w[0].split(" / ").every((s) => R.enPruefe(w[0], s))), []);
  for (const t of Object.values(ENGLISCH)) for (const w of t.w) for (const i of [0, 1]) { const a = R.enAuswahl(w, t.w, alle, i, rnd); if (a.length !== 4 || new Set(a).size !== 4 || !a.includes(w[i])) { fehler.push("Auswahl " + w[0]); } else ok++; }
  const st = { [en[0]]: { fach: 1, faellig: "2026-12-20" }, [en[1]]: { fach: 3, faellig: "2027-05-01" } }, ru = R.enRunde(ENGLISCH.bewerbung.w, st, "2026-12-23", 10, rnd).map((w) => w[0]);
  gleich("Runde", [ru.length, ru[0], ru.includes(en[1])], [10, en[0], false]); }
{ const alle = Object.values(PRUEFUNG).flatMap((t) => t.f), schlecht = (l, n) => l.filter((f) => f.length !== n || f.some((x) => !x || x !== x.trim()) || new Set(f.slice(1, n - 1)).size !== n - 2).map((f) => f[0]);
  gleich("Prüfungsfragen", [schlecht(alle, 6), new Set(alle.map((f) => f[0])).size === alle.length, alle.length >= 70], [[], true, true]);
  const gr = Object.values(GRAMMATIK).flatMap((t) => t.f); gleich("Grammatik", [schlecht(gr, 5), new Set(gr.map((f) => f[0])).size === gr.length, gr.filter((f) => f[0].split("___").length - 1 !== f[1].split(" … ").length)], [[], true, []]);
  gleich("Gespräche", Object.values(GESPRAECHE).flatMap((g) => g.s).filter((s) => s.a.length !== 3 || new Set(s.a).size !== 3 || !s.en || !s.de || !s.w), []);
  gleich("Geo", Object.values(GEO).flatMap((t) => [new Set(t.w.map((w) => w[0])).size === t.w.length, !t.rueck || new Set(t.w.map((w) => w[1])).size === t.w.length]).every(Boolean), true); }
gleich("Note", [100, 92, 91.9, 81, 67, 50, 49.9, 29].map(R.note), [1, 1, 2, 2, 3, 4, 5, 6]);
gleich("Serie", [{}, { "2026-12-22": { ok: true }, "2026-12-21": { ok: true } }, { "2026-12-23": { ok: true }, "2026-12-22": { ok: true }, "2026-12-20": { ok: true } }, { "2026-12-21": { ok: true } }].map((t) => R.serie(t, "2026-12-23")), [0, 2, 2, 0]);
gleich("Monat/Jahr", ["9/2019", "09.2019", "2019-09", "2019", "13/2019", "abc", ""].map(R.monatJahr), ["09/2019", "09/2019", "09/2019", "2019", null, null, null]);
{ const b = (p) => R.anschreiben({ beruf: "Kauffrau X", ...p }, { firma: "Muster" }).text;
  gleich("Bildungsträger", [b({}).includes("Kauffrau X bei der WBS TRAINING. Dazu"), b({ schule: "dem Bildungswerk" }).includes("X bei dem Bildungswerk. Dazu"), b({ schule: "" }).includes("Kauffrau X. Dazu")], [true, true, true]); }
{ const l = R.lebenslauf({ name: "Max Muster", strasse: "Testallee 5", ort: "12345 Musterstadt" }, { geb: "1990-02-01", sprachen: "Deutsch\nEnglisch" }, [{ art: "Berufserfahrung", was: "Alt", von: "2001", bis: "2005" }, { art: "Berufserfahrung", was: "Neu", wo: "X GmbH", von: "06/2010", bis: "", details: "- Lager\nBüro" }, { art: "Schule", was: "Abschluss", von: "1996", bis: "2001" }], "2026-12-23");
  gleich("Lebenslauf", [l.teile.map((t) => t.titel), l.teile[1].zeilen, l.schluss], [["Persönliche Daten", "Berufserfahrung", "Schule", "Kenntnisse"], [["seit 06/2010", "Neu", "X GmbH\n– Lager\n– Büro"], ["2001 – 2005", "Alt", ""]], "Musterstadt, 23.12.2026"]); }
(typeof print === "function" ? print : console.log)(`${ok} ok, ${fehler.length} Fehler\n` + fehler.join("\n"));
