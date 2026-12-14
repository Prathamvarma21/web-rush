/**
 * Generates mission-specific pixel-art PNG assets under public/assets/missions/.
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildMission02Assets } from './art/mission02';
import { buildMission03Assets } from './art/mission03';
import { buildMission04Assets } from './art/mission04';
import { buildMission05Assets } from './art/mission05';
import { buildMission06Assets } from './art/mission06';
import { buildMission07Assets } from './art/mission07';
import { buildMission08Assets } from './art/mission08';
import { buildMission09Assets } from './art/mission09';
import { buildMission10Assets } from './art/mission10';

const ROOT = resolve(import.meta.dirname, '..');

function writeMission(dirName: string, assets: Record<string, { w: number; h: number; save: (p: string) => void }>): void {
  const outDir = resolve(ROOT, 'public/assets/missions', dirName);
  mkdirSync(outDir, { recursive: true });
  for (const [name, canvas] of Object.entries(assets)) {
    const dest = resolve(outDir, `${name}.png`);
    canvas.save(dest);
    console.log(`Generated ${dirName}/${name}.png (${canvas.w}x${canvas.h})`);
  }
}

writeMission('m02', buildMission02Assets());
writeMission('m03', buildMission03Assets());
writeMission('m04', buildMission04Assets());
writeMission('m05', buildMission05Assets());
writeMission('m06', buildMission06Assets());
writeMission('m07', buildMission07Assets());
writeMission('m08', buildMission08Assets());
writeMission('m09', buildMission09Assets());
writeMission('m10', buildMission10Assets());
