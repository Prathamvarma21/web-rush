#!/usr/bin/env bash
set -euo pipefail

MODE="${1:-debug}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

echo "[1/3] Building production bundle and syncing Capacitor Android..."
npm run build
npx cap sync android

if [[ ! -d "android" ]]; then
  echo "ERROR: android/ directory not found. Run 'npx cap add android' first." >&2
  exit 1
fi

cd android

case "$MODE" in
  debug)
    echo "[2/3] Assembling debug APK..."
    ./gradlew assembleDebug
    echo "[3/3] Debug APK ready at: android/app/build/outputs/apk/debug/app-debug.apk"
    ;;
  release)
    if [[ ! -f "keystore.properties" ]]; then
      echo "ERROR: android/keystore.properties is required for signed release APKs." >&2
      echo "Create android/keystore.properties with storeFile, storePassword, keyAlias, keyPassword (gitignored)." >&2
      exit 1
    fi
    echo "[2/3] Assembling signed release APK..."
    ./gradlew assembleRelease
    echo "[3/3] Signed release APK ready at: android/app/build/outputs/apk/release/app-release.apk"
    ;;
  bundle)
    if [[ ! -f "keystore.properties" ]]; then
      echo "ERROR: android/keystore.properties is required for signed AAB bundles." >&2
      exit 1
    fi
    echo "[2/3] Building signed Android App Bundle (.aab)..."
    ./gradlew bundleRelease
    echo "[3/3] Signed AAB ready at: android/app/build/outputs/bundle/release/app-release.aab"
    ;;
  *)
    echo "Usage: $0 [debug|release|bundle]" >&2
    exit 1
    ;;
esac
