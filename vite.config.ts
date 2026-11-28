import { defineConfig, type Plugin } from 'vite';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

function collectDistUrls(dir: string, root: string): string[] {
  const urls: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      urls.push(...collectDistUrls(full, root));
    } else {
      const rel = relative(root, full).replace(/\\/g, '/');
      if (rel === 'sw.js') continue;
      urls.push(`./${rel}`);
    }
  }
  return urls;
}

function pwaPrecachePlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'pwa-precache-manifest',
    configResolved(cfg) {
      outDir = resolve(cfg.root, cfg.build.outDir);
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js');
      try {
        const urls = ['./', ...collectDistUrls(outDir, outDir)];
        const raw = readFileSync(swPath, 'utf8');
        writeFileSync(swPath, raw.replace('__PRECACHE_MANIFEST__', JSON.stringify(urls)));
      } catch {
        // Ignore if sw.js is absent during non-build runs
      }
    },
  };
}

export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
  },
  plugins: [pwaPrecachePlugin()],
});
