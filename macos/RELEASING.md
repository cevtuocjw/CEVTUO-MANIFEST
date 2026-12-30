# macOS 发布与公证说明

1. 准备 Apple Developer ID Application 证书并导入本机钥匙串。
2. 建立公证 profile：
   `xcrun notarytool store-credentials "cevtuo-notary" --apple-id <apple-id> --team-id <TEAMID> --password <app-specific-password>`
3. 构建并公证：
   `CODESIGN_IDENTITY="Developer ID Application: <Name> (<TEAMID>)" NOTARY_PROFILE="cevtuo-notary" bash macos/build_app.sh`
   脚本自动 hardened runtime + entitlements 签名、notarytool 提交、staple、spctl 检查并生成 dmg。
4. 验证：`spctl --assess --type open --context context:primary-signature -v build/CEVTUOManifest.dmg`。
5. 自动更新：当前版本不内置更新器（本地优先、离线可用）；分发时将 dmg 挂到企业签名下载页，更新用版本号对比手动替换即可。若后续接入 Sparkle，只需把 appcast.xml 指向该下载页并在 Info.plist 增加 SUFeedURL / SUPublicEDKey。
