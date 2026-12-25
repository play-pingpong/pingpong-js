#!/bin/bash
# Makes the Mac app for the App Store, as an Xcode project in builds/safari, from the zip file for the other stores
set -euo pipefail
cd "$(dirname "$0")/.."

ID=space.zeroxlabs.pingpong
# Of the Apple developer account. Everyone can read it in a signed app.
TEAM=BZ2JB93F6F
OUT=builds/safari
rm -rf "$OUT"
mkdir -p "$OUT/extension"
unzip -q builds/pingpong-extension.zip -d "$OUT/extension"
xcrun safari-web-extension-packager "$OUT/extension" --project-location "$OUT" --app-name PingPong --bundle-identifier "$ID" --macos-only --copy-resources --no-open --no-prompt --force

# Apple's tool makes the ID of the app from its name, and then Xcode refuses the extension in it.
# It also asks for the newest macOS. Without a team for both parts, Xcode signs them differently and refuses them.
sed -E -i '' \
  -e "s/space\.zeroxlabs\.PingPong/$ID/" \
  -e 's/(MACOSX_DEPLOYMENT_TARGET"?(: "| = ))[0-9.]+/\115.0/' \
  -e "s/\"CODE_SIGN_STYLE\": \"Automatic\",/& \"DEVELOPMENT_TEAM\": \"$TEAM\",/" \
  -e "s/CODE_SIGN_STYLE = Automatic;/& DEVELOPMENT_TEAM = $TEAM;/" \
  "$OUT"/PingPong/PingPong.xcodeproj/project.*proj
# The App Store doesn't take an app without a category
plutil -insert LSApplicationCategoryType -string public.app-category.developer-tools "$OUT/PingPong/PingPong/Info.plist"

echo "Open $OUT/PingPong/PingPong.xcodeproj in Xcode"
