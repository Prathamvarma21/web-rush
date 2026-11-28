/**
 * Verifies that all 41 primary PNG assets, 2 bitmap fonts and 12 audio files
 * are present inside Capacitor Android's synced web bundle, and optionally inside
 * a built APK archive (--apk <path>).
 */
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { ASSET_MANIFEST, AUDIO_MANIFEST } from '../src/game/config/assetManifest';

const ROOT = resolve(import.meta.dirname, '..');
const ANDROID_PUBLIC = resolve(ROOT, 'android/app/src/main/assets/public');

const expectedRelPaths = [
  ...ASSET_MANIFEST.map((a) => a.path),
  ...AUDIO_MANIFEST.map((a) => a.path),
  'assets/ui/font.png',
  'assets/ui/font.xml',
  'assets/ui/font_big.png',
  'assets/ui/font_big.xml',
];

const missingLocal: string[] = [];
for (const rel of expectedRelPaths) {
  if (!existsSync(resolve(ANDROID_PUBLIC, rel))) {
    missingLocal.push(rel);
  }
}

if (missingLocal.length > 0) {
  console.error(`Missing ${missingLocal.length} assets in ${ANDROID_PUBLIC}:\n` + missingLocal.join('\n'));
  process.exit(1);
}
console.log(
  `Verified ${ASSET_MANIFEST.length} primary PNG assets, 2 bitmap fonts, and ${AUDIO_MANIFEST.length} audio assets in android/app/src/main/assets/public.`,
);

const apkFlagIdx = process.argv.indexOf('--apk');
if (apkFlagIdx !== -1 && process.argv[apkFlagIdx + 1]) {
  const apkPath = resolve(ROOT, process.argv[apkFlagIdx + 1]);
  if (!existsSync(apkPath)) {
    console.error(`APK not found: ${apkPath}`);
    process.exit(1);
  }
  const listing = execFileSync('unzip', ['-Z1', apkPath], { encoding: 'utf8' });
  const entries = new Set(listing.split(/\r?\n/));
  const missingApk = expectedRelPaths.filter((rel) => !entries.has(`assets/public/${rel}`));
  if (missingApk.length > 0) {
    console.error(`Missing ${missingApk.length} assets inside ${apkPath}:\n` + missingApk.join('\n'));
    process.exit(1);
  }
  console.log(`Verified all ${expectedRelPaths.length} asset files are packaged inside ${apkPath}.`);
}
