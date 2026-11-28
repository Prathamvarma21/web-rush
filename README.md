# WEB RUSH — City Swing

Retro 16-bit portrait mobile web-swinging superhero platformer built with **Phaser 3**, **TypeScript**, **Matter.js**, **Vite**, **PWA**, and **Capacitor Android**.

## Project Structure

```
web-rush/
  public/assets/
    characters/    # 10 hero 64x64 sprite sheets + 3 enemy 64x64 sheets
    buildings/     # 6 standalone buildings + 5 seamless tile sheets + rooftop_props sheet
    backgrounds/   # 5 parallax skyline/cloud layers + 3 portrait menu backgrounds
    ui/            # collectibles, movement/arcade VFX, HUD/control sheets, logo, bitmap fonts
    icons/         # 1024x1024 app icon, 1080x1920 splash screen, PWA icons
    audio/         # 11 chiptune WAV sound effects + looping city BGM
  src/
    game/
      animations/  # Hero frame metrics & animation registry
      config/      # Asset manifest, game/physics config, themes, unlockable skins
      controls/    # Multi-touch & one-touch mobile controls + keyboard bindings
      entities/    # Hero state machine & pooled enemies
      generators/  # Procedural city chunks, buildings, collectibles & reachability math
      physics/     # Matter.js constraint web swinger & anchor selection math
      scenes/      # Boot, Splash, Menu, LevelSelect, Skins, HighScores, Settings, Game
      systems/     # AssetLoader (nearest-neighbour + runtime palette swaps) & AudioManager
      ui/          # ParallaxBackdrop, HudOverlay, MenuHelpers
    platform/      # Capacitor lifecycle/haptics/back-button bridge & PWA registration
    storage/       # LocalStorage progression, high scores, skins & settings
  tools/           # Deterministic pixel-art asset generators, verifiers & Android resource slicer
  scripts/         # Android APK / AAB build script
  tests/           # Vitest unit tests & Playwright E2E smoke test
```

## Quick Start (Browser & Development)

```bash
cd web-rush
npm install
npm run assets        # Regenerate all 41 PNGs, fonts, WAVs, and assetManifest.ts
npm run dev           # Start Vite dev server
```

### Verification Commands

```bash
npm run typecheck     # Strict TypeScript check
npm test              # Vitest unit tests
npm run build         # Production bundle + offline PWA precache injection into dist/sw.js
```

### Controls

- **Desktop**: `A`/`D` or `Left`/`Right` to move, `Space` to jump / double-jump / wall-jump, `E` or `Shift` (hold) to shoot & swing webs, `W` or `Up` to climb walls / reel web, `Esc` to pause.
- **Mobile**: Multi-touch directional + Jump + Web Swing buttons (or switch to **One-Touch** mode in Settings).

## Progressive Web App (PWA) & Vercel Deployment

1. Run `npm run build` to produce `dist/` (including `manifest.webmanifest`, PWA icons, and precached `sw.js`).
2. Deploy to **Vercel**:
   - Connect your GitHub repository to Vercel.
   - Set **Root Directory** to `web-rush`.
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Open on Android Chrome or Safari and tap **Add to Home Screen** / **Install App**. After initial load, all assets are cached for full offline gameplay.

## Capacitor Android Setup & Local APK / AAB Builds

> **Requirements**: Node.js 22+, JDK 21, and Android SDK (`ANDROID_HOME`) / Android Studio.

1. Initialize and sync Android project:
   ```bash
   npx cap add android          # First-time setup (already created if android/ exists)
   npm run android:res          # Generate mipmap launcher icons & portrait splash drawables
   npm run cap:sync             # Build web assets & sync into android/
   ```
2. **Debug APK**:
   ```bash
   npm run android:debug
   # Output: android/app/build/outputs/apk/debug/app-debug.apk
   ```
3. **Open in Android Studio**:
   ```bash
   npm run android:open
   ```
   Build via **Build -> Build Bundle(s) / APK(s) -> Build APK(s)** or run directly on a USB device / emulator.

## Signed Release APK & Google Play Bundle (.aab)

Never commit signing keys or passwords to Git (`*.jks`, `*.keystore`, and `android/keystore.properties` are gitignored).

1. Generate an upload keystore:
   ```bash
   keytool -genkey -v -keystore web-rush-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias webrush
   ```
2. Create `android/keystore.properties`:
   ```properties
   storeFile=../web-rush-release.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=webrush
   keyPassword=YOUR_KEY_PASSWORD
   ```
3. Configure `signingConfigs.release` in `android/app/build.gradle` to read `keystore.properties` when present, then run:
   ```bash
   npm run android:release   # Signed APK: android/app/build/outputs/apk/release/app-release.apk
   npm run android:bundle    # Play Store AAB: android/app/build/outputs/bundle/release/app-release.aab
   ```

## GitHub Actions Automated Debug APK

The workflow [`.github/workflows/android-debug.yml`](.github/workflows/android-debug.yml) automatically typechecks, tests, builds, syncs Capacitor, compiles `assembleDebug` on Ubuntu with JDK 21 + Android SDK, and publishes `web-rush-debug-apk` as a downloadable artifact on every push or pull request.

## Google Play Store Publishing Checklist

1. Create an app in **Google Play Console** (`com.webrush.game`).
2. Upload the signed `.aab` (`android/app/build/outputs/bundle/release/app-release.aab`).
3. Upload `public/assets/icons/app_icon.png` (or 512×512 store icon), feature graphic, and portrait gameplay screenshots.
4. Complete Content Rating, Data Safety (no external analytics/servers; local save only), and Target Audience declarations.
5. Roll out to Internal Testing -> Closed/Open Testing -> Production.
