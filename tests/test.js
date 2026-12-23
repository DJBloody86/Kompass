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
{ // Kontoauszug: nachgebaute Dateien im Format verschiedener Banken, je REWE −45,90 und Lohn +2.100,00
  const B = {
    Sparkasse: `"Auftragskonto";"Buchungstag";"Valutadatum";"Buchungstext";"Verwendungszweck";"Glaeubiger ID";"Beguenstigter/Zahlungspflichtiger";"Kontonummer/IBAN";"Betrag";"Waehrung";"Info"\n"DE1";"03.12.26";"03.12.26";"KARTENZAHLUNG";"2026-12-02T18:01 Debitk.";"";"REWE SAGT DANKE. 4711//Aschau/DE";"DE2";"-45,90";"EUR";"Umsatz gebucht"\n"DE1";"01.12.26";"01.12.26";"LOHN";"Lohn 11; 2026";"";"Muster GmbH";"DE3";"2.100,00";"EUR";"Umsatz gebucht"\n"DE1";"04.12.26";"";"X";"";"";"Y";"";"-9,00";"EUR";"Umsatz vorgemerkt"`,
    Volksbank: `Bezeichnung Auftragskonto;IBAN Auftragskonto;Buchungstag;Valutadatum;Name Zahlungsbeteiligter;IBAN Zahlungsbeteiligter;Buchungstext;Verwendungszweck;Betrag;Waehrung;Saldo nach Buchung\r\nGiro;DE1;03.12.2026;03.12.2026;REWE;DE2;Kartenzahlung;Einkauf;-45,90;EUR;10,00\r\nGiro;DE1;01.12.2026;01.12.2026;Muster GmbH;DE3;Gehalt;Lohn;2100,00;EUR;55,90\r\n`,
    VolksbankAlt: `Volksbank\n\nBuchungstag;Valuta;Empfänger/Zahlungspflichtiger;Vorgang/Verwendungszweck;Währung;Umsatz; \n03.12.2026;03.12.2026;REWE;"Karte\nEinkauf";EUR;45,90;S\n01.12.2026;01.12.2026;Muster GmbH;Lohn;EUR;2.100,00;H`,
    DKB: `"Girokonto";"DE1"\n""\n"Kontostand vom 05.12.2026:";"100,00 €"\n""\n"Buchungsdatum";"Wertstellung";"Status";"Zahlungspflichtige*r";"Zahlungsempfänger*in";"Verwendungszweck";"Umsatztyp";"IBAN";"Betrag (€)"\n"03.12.26";"03.12.26";"Gebucht";"ISSUER";"REWE Markt";"Einkauf";"Ausgang";"DE2";"-45,9"\n"01.12.26";"01.12.26";"Gebucht";"Muster GmbH";"Ich";"Lohn";"Eingang";"DE3";"2.100"`,
    ING: `Umsatzanzeige;Datei erstellt am: 05.12.2026\n\nIBAN;DE1\n\nBuchung;Wertstellungsdatum;Auftraggeber/Empfänger;Buchungstext;Verwendungszweck;Saldo;Währung;Betrag;Währung\n03.12.2026;03.12.2026;REWE;Lastschrift;Einkauf;10,00;EUR;-45,90;EUR\n01.12.2026;01.12.2026;Muster GmbH;Gehalt;Lohn;55,90;EUR;2.100,00;EUR`,
    comdirect: `;\n"Umsätze Girokonto";"Zeitraum: 30 Tage";\n"Buchungstag";"Wertstellung (Valuta)";"Vorgang";"Buchungstext";"Umsatz in EUR";\n"offen";"--";"Karte";"Buchungstext: X";"-1,00";\n"03.12.2026";"03.12.2026";"Lastschrift";" Auftraggeber: REWE Buchungstext: Einkauf Ref. 1/2";"-45,90";\n"01.12.2026";"01.12.2026";"Übertrag / Überweisung";"Auftraggeber: Muster GmbH Kto/IBAN: DE3 BLZ/BIC: X Buchungstext: Lohn";"2.100,00";\n"Alter Kontostand";"55,90 EUR";`,
    DeutscheBank: `Umsätze;Zeitraum\nBuchungstag;Wert;Umsatzart;Begünstigter / Auftraggeber;Verwendungszweck;IBAN;Soll;Haben;Währung\n03.12.2026;03.12.2026;Karte;REWE;Einkauf;DE2;-45,90;;EUR\n1.12.2026;1.12.2026;Gehalt;Muster GmbH;Lohn;DE3;;2.100,00;EUR\nKontostand;05.12.2026;;;100,00;EUR`,
    N26: `"Booking Date","Value Date","Partner Name","Partner Iban",Type,"Payment Reference","Account Name","Amount (EUR)","Original Amount"\n2026-12-03,2026-12-03,REWE,,Presentment,"",Main,-45.9,45.9\n2026-12-01,2026-12-01,"Muster GmbH",DE3,"Credit Transfer","Lohn, November",Main,2100.00,`,
    Revolut: `Type,Product,Started Date,Completed Date,Description,Amount,Fee,Currency,State,Balance\nCARD_PAYMENT,Current,2026-12-02 10:00:00,2026-12-03 10:00:00,REWE,-45.90,0.00,EUR,COMPLETED,10\nTOPUP,Current,2026-12-01 10:00:00,2026-12-01 10:00:00,Muster GmbH,2100.00,0.00,EUR,COMPLETED,9\nCARD_PAYMENT,Current,2026-12-02 10:00:00,,Shop,-5.00,0.00,EUR,PENDING,\nCARD_PAYMENT,Current,2026-12-02 10:00:00,2026-12-02 10:00:00,Shop,-5.00,0.00,CHF,COMPLETED,1`,
  };
  for (const [n, t] of Object.entries(B)) { let l; try { l = KONTO.lesen(t).liste; } catch (e) { l = []; fehler.push(n + ": " + e.message); }
    gleich("Bank " + n, l.map((u) => [u.datum, u.art, u.betrag, u.name.startsWith(u.art === "Ausgabe" ? "REWE" : "Muster GmbH")]), [["2026-12-03", "Ausgabe", 4590, true], ["2026-12-01", "Einnahme", 210000, true]]);
    gleich("Kategorie " + n, l[0] && KONTO.kategorie(l[0]), "Lebensmittel"); }
  gleich("Weggelassen", [KONTO.lesen(B.Sparkasse).weg, KONTO.lesen(B.Revolut).weg, KONTO.lesen(B.comdirect).weg], [{ offen: 1, fremd: 0, unlesbar: 0 }, { offen: 1, fremd: 1, unlesbar: 0 }, { offen: 1, fremd: 0, unlesbar: 0 }]);
  gleich("Cent", ["-1.234,56", "1,234.56", "12,5", "1.650", "-0,99", "5,00-", "+7", "−3,20 €", "abc", ""].map(KONTO.cent), [-123456, 123456, 1250, 165000, -99, -500, 700, -320, null, null]);
  let f = ""; try { KONTO.lesen("Hallo;Welt\n1;2"); } catch (e) { f = e.message; } gleich("Falsche Datei", f.startsWith("In dieser Datei habe ich keine"), true);
  const kopfz = "Buchungstag;Empfänger/Auftraggeber;Verwendungszweck;Betrag\n", dat1 = kopfz + "01.12.2026;Vermieter Huber;Miete Dezember;-800,00\n02.12.2026;Bäckerei Zoll;Brot;-3,50\n02.12.2026;Bäckerei Zoll;Brot;-3,50\n05.12.2026;ADAC;Beitrag;-54,00\n06.12.2026;Kiosk;x;-12,00\n07.12.2026;Fa. Unbekannt;Darlehen 77;-149,37\n08.12.2026;Lidl;y;-20,00\n09.12.2026;Ich;Umbuchung Sparen;-100,00";
  const D0 = { buch: [{ id: "h", datum: "2026-12-05", art: "Ausgabe", betrag: 1200, text: "Kiosk" }], vertraege: [{ id: "a", name: "Miete", art: "Ausgabe", betrag: 80000, takt: "monatlich" }, { id: "b", name: "Fernseher", art: "Ausgabe", betrag: 14937, takt: "monatlich" }, { id: "c", name: "Sparplan", art: "Ausgabe", betrag: 2000, takt: "monatlich" }, { id: "d", name: "ADAC", art: "Ausgabe", betrag: 5400, takt: "jährlich", ende: "2026-01-31" }], konto: { regeln: { kiosk: "Freizeit" } } };
  const e = KONTO.einordnen(KONTO.lesen(dat1).liste, D0), zeig2 = (l) => l.map((u) => [u.name, u.gruppe, u.an]);
  gleich("Einordnen", zeig2(e), [["Ich", "neu", false], ["Lidl", "neu", true], ["Fa. Unbekannt", "fest", false], ["Kiosk", "drin", false], ["ADAC", "neu", true], ["Bäckerei Zoll", "neu", true], ["Bäckerei Zoll", "neu", true], ["Vermieter Huber", "fest", false]]);
  gleich("Gemerkt", e.map((u) => u.kat), ["Sonstiges", "Lebensmittel", "Sonstiges", "Freizeit", "Auto und Fahrten", "Lebensmittel", "Lebensmittel", "Wohnen"]);
  D0.buch.push(...e.filter((u) => u.an).map((u) => ({ id: u.key, umsatz: u.key, datum: u.datum, art: u.art, betrag: u.betrag }))); D0.konto.gesehen = Object.fromEntries(e.map((u) => [u.key, "1"]));
  gleich("PayPal je Händler", ["Ihr Einkauf bei Laden A", "Ihr Einkauf bei Laden B"].map((zweck) => KONTO.kategorie({ name: "PayPal Europe", zweck }, { "paypal ihr einkauf bei laden a": "Kleidung" })), ["Kleidung", "Sonstiges"]);
  gleich("Zweites Einlesen", KONTO.einordnen(KONTO.lesen(dat1 + "\n10.12.2026;Bäckerei Zoll;Brot;-3,50").liste, D0).filter((u) => u.gruppe === "neu").map((u) => u.datum), ["2026-12-10"]); }
{ // Excel: Rechenwerk, alle Musterlösungen und typische Fehler
  const z = { A1: 10, A2: 4, A3: 2.5, B1: "Köln", B2: "Ulm", B3: "köln", C1: 0 };
  for (const [f, soll] of [["=2+3*4", 14], ["=(2+3)*4", 20], ["=-2^2", 4], ["=2^3", 8], ["=10-3-2", 5], ["=100*5%", 5], ["=A1/A2", 2.5], ["=A1/C1", "#DIV/0!"], ["=A1/D9", "#DIV/0!"], ["=A1+B1", "#WERT!"], ["=sum(A1:A3)", "#NAME?"], ["=summe(a1:a3)", 16.5], ["=SUMME(A:A)", 16.5], ["=SUMME(A1:B3)", 16.5], ["=SUMME($A$1;A3)", 12.5], ["=MITTELWERT(A1:A3)", 5.5], ["=MITTELWERT(B1:B3)", "#DIV/0!"], ["=ANZAHL(A1:B3)", 5 - 2], ["=ANZAHL2(A1:B4)", 6],
    ["=RUNDEN(2,5;0)", 3], ["=RUNDEN(1,005;2)", 1.01], ["=RUNDEN(-2,5;0)", -3], ["=RUNDEN(1234;-2)", 1200], ["=AUFRUNDEN(2,01;0)", 3], ["=AUFRUNDEN(3;0)", 3], ["=AUFRUNDEN(0,1*3*10;0)", 3], ["=ABRUNDEN(2,99;0)", 2], ["=GANZZAHL(-1,5)", -2], ["=REST(150;33)", 18],
    ['=WENN(A1>=10;"ja";"nein")', "ja"], ["=WENN(A1<5;1)", false], ['=WENN(B1="KÖLN";1;2)', 1], ["=WENN(FALSCH;A1/0;7)", 7], ["=UND(A1>5;A2>5)", false], ["=ODER(A1>5;A2>5)", true], ['=ZÄHLENWENN(B1:B3;"köln")', 2], ['=ZÄHLENWENN(B1:B3;"<>Ulm")', 2], ['=ZÄHLENWENN(B1:B3;"K*")', 2], ['=ZÄHLENWENN(A1:A3;">=4")', 2], ['=SUMMEWENN(B1:B3;"Köln";A1:A3)', 12.5], ['=SUMMEWENN(A1:A3;">3")', 14],
    ['=WENNFEHLER(A1/0;"x")', "x"], ['=B1&" "&A3', "Köln 2,5"], ["=LINKS(B1;2)", "Kö"], ["=RECHTS(B1;2)", "ln"], ["=LÄNGE(B2)", 3], ["=JAHR(DATUM(2026;12;31)+1)", 2027], ["=DATUM(2026;12;23)", 46379], ["=1<>2", true], ['="a"="A"', true]]) gleich("Excel " + f, X.rechne(f, z), soll);
  const v = { A1: 1, B1: "eins", A2: 5, B2: "fünf", A3: 9, B3: "neun" }; gleich("SVERWEIS", ["=SVERWEIS(5;A1:B3;2;FALSCH)", "=SVERWEIS(6;A1:B3;2;FALSCH)", "=SVERWEIS(6;A1:B3;2)", "=SVERWEIS(0;A1:B3;2;WAHR)", "=SVERWEIS(5;A1:B3;3;0)", '=XVERWEIS("neun";B1:B3;A1:A3)'].map((f) => X.rechne(f, v)), ["fünf", "#NV", "fünf", "#NV", "#BEZUG!", 9]);
  const alle = Object.values(EXCEL).flatMap((t) => t.a), auf = Object.fromEntries(alle.map((a) => [a.k, a])), p = (k, f) => X.pruefe(auf[k], f).ok;
  gleich("Musterlösungen", alle.filter((a) => { const r = X.pruefe(a, a.loesung); return !r.ok || r.werte.some((w) => /^#/.test(X.zeige(w))); }).map((a) => a.k), []);
  gleich("Kennungen", [new Set(alle.map((a) => a.k)).size, alle.every((a) => a.text && a.tipp && a.erkl && a.daten.every((r) => r.length <= a.daten[0].length + 1))], [alle.length, true]);
  gleich("Abgetippte Ergebnisse", alle.filter((a) => { const w = X.pruefe(a, a.loesung).werte[0]; return X.pruefe(a, "=" + (typeof w === "number" ? String(w).replace(".", ",") : `"${w}"`)).ok !== false; }).map((a) => a.k), []);
  gleich("Andere richtige Wege", [p("g1", "= c2 * b2"), p("f1", "=B2+B3+B4+B5"), p("f1", "=SUMME(B2;B3;B4;B5)"), p("f6", "=B2+B5"), p("g6", "=B2*1,19+C2*1,19"), p("g6", "=(B2+C2)*119%"), p("r3", "=GANZZAHL(A2/B2)"), p("r4", "=WENN(A2>B2*333;A2;B2*333)"), p("w1", '=WENN(B2<=1000;"normal";"schwer")'), p("w5", "=WENN(A2>500;120;WENN(A2>100;60;25))"), p("z2", "=B$1*B4"), p("s1", "=XVERWEIS(D2;A2:A5;B2:B5)"), p("s2", "=E2*SVERWEIS(D2;A$2:B$4;2;0)"), p("d1", "=TAGE(C2;B2)"), p("d3", '=VERKETTEN(A2;" ";B2)')].map(String).join(), Array(15).fill("true").join());
  gleich("Typische Fehler", [p("g1", "=B2*450"), p("g6", "=B2+C2*1,19"), p("z2", "=B4*B1"), p("z3", "=B2/B6"), p("w1", '=WENN(B2>=1000;"schwer";"normal")'), p("w2", "=WENN(B2>500;B2*5%;0)"), p("s1", "=SVERWEIS(D2;A2:B5;2)"), p("s2", "=SVERWEIS(D2;A2:B4;2;FALSCH)*E2"), p("s5", '=ZÄHLENWENN(B2:B6;">=500")'), p("s6", '="nicht gefunden"'), p("r2", "=RUNDEN(A2/B2;0)"), p("f5", "=ANZAHL(A2:A6)")], Array(12).fill(false));
  gleich("Hinweise", ["B2*C2", "", "=B2*", "=(B2*C2", "=SUMME(B2,C2)", "=B2*1.5", "=B2*1.000", "=B2 C2", "=D2+1", "=B2×C2", "=SUMME B2"].map((f) => X.pruefe(auf.g1, f)).map((r) => r.ok === null && r.tipp.length > 15), Array(11).fill(true));
  gleich("Englischer Name", X.pruefe(auf.f1, "=SUM(B2:B5)").tipp, "Im deutschen Excel heißt SUM SUMME.");
  gleich("Hinweis $", X.pruefe(auf.z2, "=B4*B1").tipp.includes("$"), true);
  const q = Object.values(EXCEL_FRAGEN).flatMap((t) => t.f); gleich("Excel-Fragen", [q.filter((f) => f.length !== 6 || new Set(f.slice(1, 5)).size !== 4 || f.some((x) => !x || x !== x.trim())).map((f) => f[0]), new Set(q.map((f) => f[0])).size === q.length], [[], true]);
  gleich("Spickzettel", EXCEL_SPICK.flatMap(([f]) => f.split("  ")).filter((f) => f.startsWith("=") && !f.includes("…")).filter((f) => { try { return X.rechne(f, { A2: "x", B2: 1, D2: "x" }) === "#NAME?"; } catch { return true; } }), []); }
(typeof print === "function" ? print : console.log)(`${ok} ok, ${fehler.length} Fehler\n` + fehler.join("\n"));
