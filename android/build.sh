#!/usr/bin/env bash
# Сборка APK на Render (статический сайт): скачивает JDK, Android SDK и Gradle,
# собирает приложение и кладёт файл в out/.
set -euo pipefail
cd "$(dirname "$0")"
: "${KEYSTORE_B64:?нет KEYSTORE_B64}" "${KEYSTORE_PASS:?нет KEYSTORE_PASS}"

printf '%s' "$KEYSTORE_B64" | base64 -d > release.p12
echo "$KEYSTORE_SHA256  release.p12" | sha256sum -c -

T="$PWD/.tools"
mkdir -p "$T/jdk" "$T/sdk/cmdline-tools"
curl -fsSL -o "$T/jdk.tgz" "https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse"
tar -xzf "$T/jdk.tgz" -C "$T/jdk" --strip-components=1
export JAVA_HOME="$T/jdk" PATH="$T/jdk/bin:$PATH"

curl -fsSL -o "$T/cmd.zip" "https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
rm -rf "$T/sdk/cmdline-tools/latest"
unzip -q "$T/cmd.zip" -d "$T/sdk/cmdline-tools"
mv "$T/sdk/cmdline-tools/cmdline-tools" "$T/sdk/cmdline-tools/latest"
export ANDROID_HOME="$T/sdk"
SM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
(yes || true) | "$SM" --licenses >/dev/null
"$SM" "platforms;android-36" "build-tools;35.0.0" >/dev/null

curl -fsSL -o "$T/gradle.zip" "https://services.gradle.org/distributions/gradle-8.11.1-bin.zip"
unzip -qo "$T/gradle.zip" -d "$T"

# значки берём из логотипа мессенджера
mkdir -p app/src/main/res/drawable-nodpi app/src/main/res/mipmap-xxxhdpi
cp ../public/icon-512.png app/src/main/res/drawable-nodpi/logo.png
cp ../public/icon-192.png app/src/main/res/mipmap-xxxhdpi/ic_launcher.png

"$T/gradle-8.11.1/bin/gradle" --no-daemon -q assembleRelease
APK=app/build/outputs/apk/release/app-release.apk
"$ANDROID_HOME/build-tools/35.0.0/apksigner" verify --print-certs "$APK"

rm -rf out && mkdir out
cp "$APK" out/GMessenger.apk
cp download.html out/index.html
rm -f release.p12
echo "APK готов: $(du -h out/GMessenger.apk | cut -f1)"
