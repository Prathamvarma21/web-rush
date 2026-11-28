/**
 * Generates PWA web icons and Android Capacitor launcher icons + splash screens
 * directly from public/assets/icons/app_icon.png and splash_screen.png using
 * nearest-neighbour pixel resampling.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { PixelCanvas, hex } from './lib/pixel';

const ROOT = resolve(import.meta.dirname, '..');
const ICON_SRC = resolve(ROOT, 'public/assets/icons/app_icon.png');
const SPLASH_SRC = resolve(ROOT, 'public/assets/icons/splash_screen.png');

const appIcon = PixelCanvas.load(ICON_SRC);
const splash = PixelCanvas.load(SPLASH_SRC);

// 1. PWA icons inside public/assets/icons/
appIcon.resize(192, 192).save(resolve(ROOT, 'public/assets/icons/pwa-192.png'));
appIcon.resize(512, 512).save(resolve(ROOT, 'public/assets/icons/pwa-512.png'));

// Maskable icon: inset inside 80% safe zone over full-bleed sky backdrop
const maskable = new PixelCanvas(512, 512, hex('#82ced6'));
maskable.blit(appIcon.resize(416, 416), 48, 48);
maskable.save(resolve(ROOT, 'public/assets/icons/pwa-maskable-512.png'));

// 2. Android mipmaps + splash drawables if android/ project exists
const androidResDir = resolve(ROOT, 'android/app/src/main/res');
if (existsSync(androidResDir)) {
  const mipmaps: Array<[string, number]> = [
    ['mipmap-mdpi', 48],
    ['mipmap-hdpi', 72],
    ['mipmap-xhdpi', 96],
    ['mipmap-xxhdpi', 144],
    ['mipmap-xxxhdpi', 192],
  ];

  for (const [folder, size] of mipmaps) {
    const dir = resolve(androidResDir, folder);
    appIcon.resize(size, size).save(resolve(dir, 'ic_launcher.png'));
    appIcon.resize(size, size).save(resolve(dir, 'ic_launcher_round.png'));

    // Foreground for adaptive icons (108dp canvas with icon in center 72dp)
    const fgSize = Math.round(size * 2.25);
    const inner = Math.round(fgSize * 0.68);
    const off = Math.floor((fgSize - inner) / 2);
    const fg = new PixelCanvas(fgSize, fgSize);
    fg.blit(appIcon.resize(inner, inner), off, off);
    fg.save(resolve(dir, 'ic_launcher_foreground.png'));
  }

  // Adaptive icon background colour matching sky top
  const valuesDir = resolve(androidResDir, 'values');
  mkdirSync(valuesDir, { recursive: true });
  writeFileSync(
    resolve(valuesDir, 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#82CED6</color>\n</resources>\n`,
  );

  // Native Android splash screens (portrait densities)
  const splashes: Array<[string, number, number]> = [
    ['drawable', 540, 960],
    ['drawable-port-mdpi', 320, 480],
    ['drawable-port-hdpi', 480, 800],
    ['drawable-port-xhdpi', 720, 1280],
    ['drawable-port-xxhdpi', 1080, 1920],
    ['drawable-port-xxxhdpi', 1440, 2560],
  ];
  for (const [folder, w, h] of splashes) {
    const target = resolve(androidResDir, folder, 'splash.png');
    mkdirSync(dirname(target), { recursive: true });
    splash.resize(w, h).save(target);
  }
  // Replace default Capacitor landscape splashes with sky-padded splash so no stock branding remains
  const landSplashes: Array<[string, number, number]> = [
    ['drawable-land-mdpi', 480, 320],
    ['drawable-land-hdpi', 800, 480],
    ['drawable-land-xhdpi', 1280, 720],
    ['drawable-land-xxhdpi', 1920, 1080],
    ['drawable-land-xxxhdpi', 2560, 1440],
  ];
  for (const [folder, w, h] of landSplashes) {
    const target = resolve(androidResDir, folder, 'splash.png');
    mkdirSync(dirname(target), { recursive: true });
    const bg = new PixelCanvas(w, h, hex('#96dbdc'));
    const fittedW = Math.round((h * 9) / 16);
    bg.blit(splash.resize(fittedW, h), Math.floor((w - fittedW) / 2), 0);
    bg.save(target);
  }
  console.log('Generated PWA icons and Android Capacitor mipmap/splash resources.');
} else {
  console.log('Generated PWA icons. Run `npx cap add android` first, then re-run `npm run android:res`.');
}
