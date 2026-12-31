#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
DEST="${1:-dist/mac}"
APP="$DEST/日落之前.app"
mkdir -p "$DEST"
if [[ -e "$APP" ]]; then
  echo "This output already exists. Choose a new destination with npm run package:mac -- /path/to/folder." >&2
  exit 1
fi
TEMP="$(mktemp -d "$DEST/.abq.XXXXXXXX")"
trap 'rm -rf -- "$TEMP"' EXIT
C="$TEMP/日落之前.app/Contents"
mkdir -p "$C/MacOS" "$C/Resources"
node scripts/crossroads/bundle.mjs "$C/Resources"
cp scripts/crossroads/Info.plist "$C/"
plutil -lint "$C/Info.plist"
xcrun swift scripts/crossroads/Icon.swift "$TEMP/ABQ.iconset"
iconutil -c icns "$TEMP/ABQ.iconset" -o "$C/Resources/ABQ.icns"
for ARCH in arm64 x86_64; do
  xcrun swiftc -O -parse-as-library -swift-version 5 -target "$ARCH-apple-macosx13.0" scripts/crossroads/BeforeDark.swift -o "$TEMP/$ARCH"
done
xcrun lipo -create "$TEMP/arm64" "$TEMP/x86_64" -output "$C/MacOS/BeforeDark"
codesign --force --sign - --timestamp=none "$TEMP/日落之前.app"
codesign --verify --strict --verbose=2 "$TEMP/日落之前.app"
xcrun swiftc -parse-as-library -swift-version 5 -D ABQ_QA scripts/crossroads/BeforeDark.swift scripts/crossroads/TestMac.swift -o "$TEMP/Verify"
"$TEMP/Verify" "$(cd "$C/Resources" && pwd)/index.html"
mv "$TEMP/日落之前.app" "$APP"
echo "$APP"
