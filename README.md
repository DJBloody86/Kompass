# Kompass

Ein Mac-Programm für die Umschulung in Spedition und Logistik. Alles läuft auf deinem eigenen Mac: ohne Internet, ohne Konto, ohne Werbung.

## Was drin ist

- **Prüfungstrainer** mit eigenen Übungsfragen und Erklärungen (keine echten IHK-Aufgaben)
- **Rechnen**: Lademeter, frachtpflichtiges Gewicht, Lenkzeiten und Touren, mit Aufgaben zum Üben
- **Lernkarten**, Länder und Häfen
- **Englisch** für die Spedition: Wörter, Sätze, Gespräche, Grammatik und eigene Wörter
- **Bewerbungen**: Anschreiben und Lebenslauf als Word oder PDF, Übungsfragen fürs Vorstellungsgespräch
- **Dokumente** ablegen und Fristen im Blick behalten

Gesetze können sich ändern. Im Zweifel gilt, was du im Unterricht lernst.

## Installieren

Du brauchst einen Mac mit macOS 14 oder neuer (Apple-Chip oder Intel).

1. Rechts unter **Releases** die Datei `Kompass.zip` laden und doppelklicken.
2. `Kompass` in den Ordner **Programme** ziehen und öffnen.
3. Beim ersten Mal meldet macOS, dass es den Entwickler nicht kennt, weil das Programm nicht bei Apple angemeldet ist. Wenn du der Person vertraust, von der du es hast: **Systemeinstellungen → Datenschutz & Sicherheit**, nach unten scrollen und **Dennoch öffnen** wählen.
4. Unter **Bewerbungen → Meine Daten** deine eigenen Angaben eintragen.

## Wo deine Daten liegen

- Eingaben: `~/Library/Application Support/Kompass`
- Abgelegte Dokumente: `Dokumente/Kompass-Ablage`

Nichts davon steht in diesem Projekt oder wird verschickt.

## Selbst bauen

Einmal `xcode-select --install` ausführen, danach im Projektordner:

```bash
bash bauen.sh
```

Das Skript prüft die Rechenwege und Inhalte und legt `Kompass.app` in `build/`. Daneben entsteht `Haushaltsbuch.app`, ein kleines Haushaltsbuch aus demselben Code.
