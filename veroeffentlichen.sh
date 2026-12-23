#!/bin/bash
# Veröffentlicht die Version aus der Datei VERSION. Danach melden alle SpediLotse-Programme ab 1.7 das Update.
# Aufruf: bash veroeffentlichen.sh "Was ist neu (kurz, für Nutzer)"
set -euo pipefail
cd "$(dirname "$0")"
GH=${GH:-gh}; R=DJBloody86/SpediLotse; V=$(cat VERSION); NEU=${1:?Bitte kurz angeben, was neu ist}; H=$(git rev-parse HEAD)
[ -z "$(git status --porcelain)" ] || { echo "Es gibt Änderungen, die noch nicht gespeichert sind."; exit 1; }
git fetch -q; [ "$H" = "$(git rev-parse origin/main)" ] || { echo "Bitte zuerst nach main hochladen."; exit 1; }
if $GH release view "v$V" -R $R >/dev/null 2>&1; then echo "Version $V gibt es schon."; exit 1; fi
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
bash bauen.sh > "$T/bau.txt" 2>&1 || { cat "$T/bau.txt"; exit 1; }
[ "$(plutil -extract CFBundleShortVersionString raw build/SpediLotse.app/Contents/Info.plist)" = "$V" ]
ditto -c -k --keepParent build/SpediLotse.app "$T/SpediLotse.zip"
I=$($GH run list -R $R --commit "$H" --branch main --json databaseId -q '.[0].databaseId'); [ -n "$I" ] || { echo "Kein Windows-Bau gefunden."; exit 1; }
echo "Warte auf Bau und Test für Windows …"; $GH run watch "$I" -R $R --exit-status --interval 10 >/dev/null || { echo "Der Windows-Test ist fehlgeschlagen."; exit 1; }
$GH run download "$I" -R $R -n SpediLotse-Windows -D "$T/w"
python3 -I - "$T" "$V" "$NEU" <<'P'
import hashlib, json, sys
t, v, neu = sys.argv[1:]
summe = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest()
json.dump({"version": v, "notizen": neu, "mac": summe(t + "/SpediLotse.zip"), "windows": summe(t + "/w/dist/SpediLotse.exe")}, open(t + "/version.json", "w", encoding="utf-8"), ensure_ascii=False)
open(t + "/notiz.md", "w", encoding="utf-8").write(neu + """

**Windows (10 oder 11):** `SpediLotse.exe` laden und doppelklicken. Wenn Windows warnt: Weitere Informationen → Trotzdem ausführen.

**Mac (ab macOS 14):** `SpediLotse.zip` laden, entpacken und in „Programme“ ziehen. Beim ersten Start: Systemeinstellungen → Datenschutz & Sicherheit → Dennoch öffnen.

Ab Version 1.7 meldet SpediLotse neue Versionen selbst.
""")
P
$GH release create "v$V" "$T/SpediLotse.zip" "$T/w/dist/SpediLotse.exe" "$T/version.json" -R $R --target "$H" --title "SpediLotse $V für Mac und Windows" --notes-file "$T/notiz.md" --draft >/dev/null
$GH release edit "v$V" -R $R --draft=false --latest >/dev/null   # erst sichtbar, wenn alle Dateien da sind
for f in version.json SpediLotse.zip SpediLotse.exe; do curl -sfL -o "$T/pruef" "https://github.com/$R/releases/latest/download/$f"; q="$T/$f"; [ -f "$q" ] || q="$T/w/dist/$f"; cmp "$T/pruef" "$q" && echo "$f ist online"; done
echo "Fertig: https://github.com/$R/releases/tag/v$V"
