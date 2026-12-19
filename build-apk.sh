#!/usr/bin/env bash
set -euo pipefail

echo "Building Stronghold Crusader web bundle..."
npm install
npm run build

echo "Installing Capacitor Android..."
npm install @capacitor/core @capacitor/cli @capacitor/android

if [ ! -d "android" ]; then
  npx cap add android
fi
npx cap sync android

echo "Compiling Android APK via Gradle..."
cd android
chmod +x gradlew
./gradlew assembleDebug

echo ""
echo "APK built successfully:"
echo "  android/app/build/outputs/apk/debug/app-debug.apk"
