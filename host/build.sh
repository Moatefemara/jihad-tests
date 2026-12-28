#!/usr/bin/env bash
# Builds the widget test host with the runner's Android SDK (no Gradle).
set -euo pipefail
cd "$(dirname "$0")"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
PLAT=$(ls -d "$ANDROID_HOME"/platforms/android-* | sort -V | tail -1)/android.jar
rm -rf out && mkdir -p out/classes
"$BT/aapt2" link -o out/base.apk --manifest AndroidManifest.xml -I "$PLAT"
javac -source 8 -target 8 -nowarn -bootclasspath "$PLAT" -d out/classes $(find src -name '*.java')
"$BT/d8" --min-api 26 --output out $(find out/classes -name '*.class')
cp out/base.apk out/unsigned.apk
(cd out && zip -q unsigned.apk classes.dex)
"$BT/zipalign" -f 4 out/unsigned.apk out/aligned.apk
keytool -genkeypair -keystore out/dbg.jks -storepass android -keypass android -alias d -dname CN=test -keyalg RSA -validity 3650 >/dev/null 2>&1
"$BT/apksigner" sign --ks out/dbg.jks --ks-pass pass:android --out out/host.apk out/aligned.apk
echo built out/host.apk
