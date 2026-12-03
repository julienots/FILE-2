#!/usr/bin/env bash
# Construit l'APK de Gloupi sans Gradle (aapt, javac, dx, zipalign, apksigner).
# Outils (Ubuntu/Debian) : apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 default-jdk
set -euo pipefail
ICI="$(cd "$(dirname "$0")" && pwd)"
JEU="$ICI/../jeu"
SORTIE="$ICI/build"
ANDROID_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
CLE="${CLE:-$ICI/cle/gloupi.keystore}"
MDP="${MDP_CLE:-gloupi-test}"
VERSION="$(grep -o 'versionName="[^"]*"' "$ICI/AndroidManifest.xml" | cut -d'"' -f2)"
APK="$SORTIE/Gloupi-$VERSION.apk"

rm -rf "$SORTIE"
mkdir -p "$SORTIE/classes" "$SORTIE/assets/www" "$SORTIE/dex"

echo "1/6 Copie du jeu dans l'APK"
for f in index.html confidentialite.html manifest.webmanifest css js fonts icons assets; do
  cp -r "$JEU/$f" "$SORTIE/assets/www/"
done


echo "2/6 Compilation Java"
javac -nowarn --release 8 -cp "$ANDROID_JAR" -d "$SORTIE/classes" $(find "$ICI/src" -name '*.java') 2>&1 | grep -v "^warning\|^Note\|bootstrap" || true

echo "3/6 Conversion en bytecode Android (dex)"
dalvik-exchange --dex --min-sdk-version=24 --output="$SORTIE/dex/classes.dex" "$SORTIE/classes"

echo "4/6 Assemblage des ressources"
aapt package -f -M "$ICI/AndroidManifest.xml" -S "$ICI/res" -A "$SORTIE/assets" -I "$ANDROID_JAR" -F "$SORTIE/brut.apk"
(cd "$SORTIE/dex" && aapt add "$SORTIE/brut.apk" classes.dex > /dev/null)

echo "5/6 Alignement"
zipalign -p -f 4 "$SORTIE/brut.apk" "$SORTIE/aligne.apk"

echo "6/6 Signature"
if [ ! -f "$CLE" ]; then
  mkdir -p "$(dirname "$CLE")"
  keytool -genkeypair -keystore "$CLE" -alias gloupi -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$MDP" -keypass "$MDP" -dname "CN=Super Essence Studio, O=Super Essence Studio" 2>/dev/null
fi
apksigner sign --ks "$CLE" --ks-key-alias gloupi --ks-pass "pass:$MDP" --key-pass "pass:$MDP" --out "$APK" "$SORTIE/aligne.apk"
apksigner verify "$APK"
rm -f "$SORTIE/brut.apk" "$SORTIE/aligne.apk" "$APK.idsig"
echo "APK prêt : $APK ($(du -h "$APK" | cut -f1))"
