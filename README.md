# SpediLotse

*Hieß bis Version 1.4 „Kompass“. Deine Eingaben werden beim ersten Start automatisch übernommen, die alte App kannst du danach löschen.*

Ein Programm für Mac und Windows für die Umschulung in Spedition und Logistik. Alles läuft auf deinem eigenen Computer: ohne Konto, ohne Werbung. Zum Lernen brauchst du kein Internet.

## Was drin ist

- **Prüfungstrainer** mit eigenen Übungsfragen und Erklärungen (keine echten IHK-Aufgaben)
- **Rechnen**: Lademeter, frachtpflichtiges Gewicht, Lenkzeiten und Touren, mit Aufgaben zum Üben
- **Lernkarten**, Länder und Häfen
- **Englisch** für die Spedition: Wörter, Sätze, Gespräche, Grammatik und eigene Wörter
- **Excel**: Formeln in einer Übungstabelle selbst eintippen, von der Summe bis zum SVERWEIS, dazu Fragen und ein Spickzettel
- **Bewerbungen**: Anschreiben und Lebenslauf als Word oder PDF, Übungsfragen fürs Vorstellungsgespräch
- **Dokumente** ablegen und Fristen im Blick behalten

Gesetze können sich ändern. Im Zweifel gilt, was du im Unterricht lernst.

## Installieren auf Windows

Du brauchst Windows 10 oder 11.

1. Rechts unter **Releases** die Datei `SpediLotse.exe` laden, zum Beispiel auf den Desktop, und doppelklicken. Eine Installation ist nicht nötig.
2. Beim ersten Mal kann Windows warnen („Der Computer wurde durch Windows geschützt“), weil das Programm nicht signiert ist. Wenn du der Person vertraust, von der du es hast: **Weitere Informationen → Trotzdem ausführen**.
3. Unter **Bewerbungen → Meine Daten** deine eigenen Angaben eintragen.

Zwei Dinge sind anders als auf dem Mac: Fristen übernimmst du als Kalenderdatei in Outlook oder deinen Kalender, und bei eingescannten PDFs trägst du die Angaben selbst ein, weil dort keine Texterkennung läuft.

## Installieren auf dem Mac

Du brauchst einen Mac mit macOS 14 oder neuer (Apple-Chip oder Intel).

1. Rechts unter **Releases** die Datei `SpediLotse.zip` laden und doppelklicken.
2. `SpediLotse` in den Ordner **Programme** ziehen und öffnen.
3. Beim ersten Mal meldet macOS, dass es den Entwickler nicht kennt, weil das Programm nicht bei Apple angemeldet ist. Wenn du der Person vertraust, von der du es hast: **Systemeinstellungen → Datenschutz & Sicherheit**, nach unten scrollen und **Dennoch öffnen** wählen.
4. Unter **Bewerbungen → Meine Daten** deine eigenen Angaben eintragen.

## Wo deine Daten liegen

- Eingaben: auf dem Mac `~/Library/Application Support/SpediLotse`, auf Windows `%APPDATA%\SpediLotse`
- Abgelegte Dokumente: `Dokumente/SpediLotse-Ablage`

Nichts davon steht in diesem Projekt oder wird verschickt. Beim Start fragt SpediLotse nur auf dieser Seite nach, ob es eine neue Version gibt. Das kannst du unter **Einstellungen** ausschalten.

## Selbst bauen

Die Windows-Fassung baut und prüft GitHub automatisch (`.github/workflows/windows.yml`).

Auf dem Mac einmal `xcode-select --install` ausführen, danach im Projektordner:

```bash
bash bauen.sh
```

Das Skript prüft die Rechenwege und Inhalte und legt `SpediLotse.app` in `build/`. Daneben entsteht `Haushaltsbuch.app`, ein kleines Haushaltsbuch aus demselben Code.
