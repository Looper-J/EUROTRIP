#!/usr/bin/env bash
# Arma RutaEuropa.apk con las herramientas del SDK de Android (sin Gradle).
# Uso: ANDROID_HOME=/ruta/al/sdk bash android/build.sh   (desde la raíz del repositorio)
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
BT="$SDK/build-tools/$(ls "$SDK/build-tools" | sort -V | tail -1)"
AJ="$SDK/platforms/android-34/android.jar"
B=build; rm -rf $B; mkdir -p $B/flat $B/gen $B/classes $B/assets
cp -r web $B/assets/www
"$BT/aapt2" compile --dir android/res -o $B/flat/
"$BT/aapt2" link -I "$AJ" --manifest android/AndroidManifest.xml -A $B/assets \
  --min-sdk-version 24 --target-sdk-version 34 --java $B/gen -o $B/base.apk $B/flat/*.flat \
  -0 png -0 jpg -0 mp3 -0 woff2 \
  --version-code "${VERSION_CODE:-1}" --version-name "${VERSION_NAME:-1.0}" --replace-version
javac -source 8 -target 8 -nowarn -cp "$AJ" -d $B/classes \
  $B/gen/pe/jona/rutaeuropa/R.java android/src/pe/jona/rutaeuropa/MainActivity.java
"$BT/d8" --min-api 24 --lib "$AJ" --output $B/ $(find $B/classes -name '*.class')
cp $B/base.apk $B/unsigned.apk && (cd $B && zip -q -j unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 $B/unsigned.apk $B/aligned.apk
"$BT/apksigner" sign --ks android/debug.keystore --ks-pass pass:android --key-pass pass:android \
  --out RutaEuropa.apk $B/aligned.apk
"$BT/apksigner" verify RutaEuropa.apk && echo "Listo: RutaEuropa.apk"
