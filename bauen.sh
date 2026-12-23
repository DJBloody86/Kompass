#!/bin/bash
# Baut SpediLotse.app und Haushaltsbuch.app in build/. Aufruf: bash bauen.sh
set -euo pipefail
cd "$(dirname "$0")"
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc web/rechnen.js web/englisch.js web/englisch-mehr.js web/pruefung.js web/geo.js web/konto.js web/excel.js web/excel-aufgaben.js tests/test.js | tee /dev/stderr | grep -q " 0 Fehler"
mkdir -p build; rm -f build/programm*
for a in arm64 x86_64; do swiftc -O -swift-version 5 -target "$a-apple-macosx14.0" main.swift -o "build/programm-$a" & done; wait   # Apple-Chip und Intel
lipo -create build/programm-arm64 build/programm-x86_64 -output build/programm
baue() {   # Name, Kennung, Version
A="build/$1.app"; rm -rf "$A"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
cp build/programm "$A/Contents/MacOS/$1"; cp -R web "$A/Contents/Resources/"
echo "var PROGRAMM = \"$1\";" > "$A/Contents/Resources/web/programm.js"
if [ ! -f symbol-$1.icns ]; then
  T=$(mktemp -d); cat > "$T/s.swift" <<'S'
import AppKit
let o = CommandLine.arguments[1]
for (n, g) in [("16x16",16),("16x16@2x",32),("32x32",32),("32x32@2x",64),("128x128",128),("128x128@2x",256),("256x256",256),("256x256@2x",512),("512x512",512),("512x512@2x",1024)] {
  let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: g, pixelsHigh: g, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: r); let s = CGFloat(g)
  (CommandLine.arguments[2] == "Haushaltsbuch" ? NSColor(red: 0.16, green: 0.33, blue: 0.62, alpha: 1) : NSColor(red: 0.06, green: 0.46, blue: 0.43, alpha: 1)).setFill(); NSBezierPath(roundedRect: NSRect(x: s*0.09, y: s*0.09, width: s*0.82, height: s*0.82), xRadius: s*0.19, yRadius: s*0.19).fill()
  if CommandLine.arguments[2] == "Haushaltsbuch" {
    let a: [NSAttributedString.Key: Any] = [.font: NSFont.systemFont(ofSize: s*0.56, weight: .bold), .foregroundColor: NSColor.white], t = "€" as NSString, m = t.size(withAttributes: a)
    t.draw(at: NSPoint(x: (s - m.width)/2, y: (s - m.height)/2), withAttributes: a)
  } else {
  NSColor.white.setStroke(); let k = NSBezierPath(ovalIn: NSRect(x: s*0.24, y: s*0.24, width: s*0.52, height: s*0.52)); k.lineWidth = s*0.045; k.stroke()
  func d(_ a: [(CGFloat, CGFloat)], _ c: NSColor) { let p = NSBezierPath(); p.move(to: NSPoint(x: a[0].0*s, y: a[0].1*s)); a.dropFirst().forEach { p.line(to: NSPoint(x: $0.0*s, y: $0.1*s)) }; p.close(); c.setFill(); p.fill() }
  d([(0.64,0.64),(0.455,0.545),(0.545,0.455)], .white); d([(0.36,0.36),(0.455,0.545),(0.545,0.455)], NSColor(red: 0.96, green: 0.7, blue: 0.3, alpha: 1))
  }
  try! r.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(o)/icon_\(n).png"))
}
S
  mkdir "$T/k.iconset"; swiftc "$T/s.swift" -o "$T/s"; "$T/s" "$T/k.iconset" "$1"; iconutil -c icns "$T/k.iconset" -o "symbol-$1.icns"
fi
cp "symbol-$1.icns" "$A/Contents/Resources/symbol.icns"
cat > "$A/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleName</key><string>$1</string><key>CFBundleIdentifier</key><string>$2</string><key>CFBundleExecutable</key><string>$1</string>
<key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>$3</string><key>CFBundleVersion</key><string>1</string><key>CFBundleIconFile</key><string>symbol</string>
<key>CFBundleDevelopmentRegion</key><string>de</string><key>LSMinimumSystemVersion</key><string>14.0</string><key>NSHighResolutionCapable</key><true/><key>NSDocumentsFolderUsageDescription</key><string>SpediLotse legt deine Dokumente im Ordner „SpediLotse-Ablage“ ab.</string></dict></plist>
P
codesign --force --sign - "$A"; codesign --verify "$A" && echo "Fertig: $A"
}
baue SpediLotse local.kompass.app "$(cat VERSION)"
baue Haushaltsbuch local.haushaltsbuch.app 1.6
