#!/bin/bash
# 构建 CEVTUO MANIFEST.app 与 dmg。用法：
#   bash macos/build_app.sh                         # 本地 ad-hoc 签名（默认）
#   CODESIGN_IDENTITY="Developer ID Application: ... (TEAMID)" \
#   NOTARY_PROFILE="cevtuo-notary" bash macos/build_app.sh
#   # 提供 NOTARY_PROFILE（xcrun notarytool store-credentials 建立）时自动提交公证并 staple。
# 说明：真正的 Developer ID 签名与 Apple 公证需要用户自己的 Apple Developer 证书与凭据；本脚本已接好流水线。
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MAC="$ROOT/macos"
BUILD="$ROOT/build"
APP="$BUILD/CEVTUOManifest.app"
ENT="$MAC/Resources/CEVTUOManifest.entitlements"
IDENTITY="${CODESIGN_IDENTITY:--}"
mkdir -p "$BUILD" "$APP/Contents/MacOS" "$APP/Contents/Resources"
swiftc -O "$MAC/Sources/CEVTUOManifest/main.swift" \
  -o "$APP/Contents/MacOS/CEVTUOManifest" \
  -framework AppKit -framework WebKit -framework Security -framework UniformTypeIdentifiers
cp "$MAC/Resources/Info.plist" "$APP/Contents/Info.plist"
cp "$MAC/Resources/AppIcon.icns" "$APP/Contents/Resources/AppIcon.icns"
rm -rf "$APP/Contents/Resources/web" "$APP/Contents/Resources/core"
mkdir -p "$APP/Contents/Resources/web"
cp -R "$ROOT/web/." "$APP/Contents/Resources/web/"
# 打包内 web/core 供 app.js 的 ../core/*.js 在 cevtuo://app/ 根下解析
cp -R "$ROOT/core" "$APP/Contents/Resources/web/core/"
plutil -lint "$APP/Contents/Info.plist" >/dev/null
plutil -lint "$ENT" >/dev/null
if [ "$IDENTITY" = "-" ]; then
  codesign --force --deep --options runtime --entitlements "$ENT" --sign - "$APP"
else
  codesign --force --deep --options runtime --entitlements "$ENT" --sign "$IDENTITY" --timestamp "$APP"
fi
if command -v hdiutil >/dev/null 2>&1; then
  rm -f "$BUILD/CEVTUOManifest.dmg"
  hdiutil create -volname "CEVTUO MANIFEST" -srcfolder "$APP" -ov -format UDZO "$BUILD/CEVTUOManifest.dmg" >/dev/null
fi
if [ "$IDENTITY" != "-" ] && [ -n "${NOTARY_PROFILE:-}" ]; then
  echo "Submitting to Apple notarization (profile: $NOTARY_PROFILE)…"
  xcrun notarytool submit "$BUILD/CEVTUOManifest.dmg" --keychain-profile "$NOTARY_PROFILE" --wait
  xcrun stapler staple "$APP"
  xcrun stapler staple "$BUILD/CEVTUOManifest.dmg"
  spctl --assess --type execute --verbose "$APP" || true
fi
echo "Built: $APP"
[ -f "$BUILD/CEVTUOManifest.dmg" ] && echo "DMG: $BUILD/CEVTUOManifest.dmg"
echo "Signing: $IDENTITY ｜ Hardened runtime + sandbox entitlements ｜ Notarized: $([ "$IDENTITY" != "-" ] && [ -n "${NOTARY_PROFILE:-}" ] && echo yes || echo "no (需 Apple Developer 凭据)")"
