import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const mediaOrigin = process.env.GH_MEDIA_ORIGIN;   // set by build:hybrid and build:slim
const slimStream = process.env.SLIM_STREAM === '1'; // set only by build:slim

// Heavy media the Slim edition streams at runtime instead of sealing in the package.
// Matching is on the emitted asset basename; source file names survive Vite hashing.
export function streamsInSlim(filename) {
  const base = filename.split('/').pop();
  if (/\.glb$/i.test(base)) return true;                                        // Hangar vehicle garage (57 GLBs)
  if (/^organ-(19|2\d|3[0-3])-/i.test(base) && !/-still-/i.test(base)) return true; // Organ Loft animated loops
  if (/^hyperspace-/i.test(base)) return true;                                  // arrival intro video
  return false;
}

export default defineConfig({
  experimental: mediaOrigin ? {
    // Hybrid: every media file resolves against the origin. Slim: only the streamed set does;
    // the core media stays relative and sealed in the package.
    renderBuiltUrl(filename) {
      const media = /\.(webp|glb|mp4|webm|jpg|hdr)$/i.test(filename);
      if (media && (!slimStream || streamsInSlim(filename))) return new URL(filename, mediaOrigin).href;
      return { relative: true };
    }
  } : undefined,
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        newsroom: resolve(import.meta.dirname, 'newsroom/index.html'),
        alley: resolve(import.meta.dirname, 'studio-alley/index.html'),
        menfinity: resolve(import.meta.dirname, 'menfinity/book/index.html'),
        // the plain, no-WebGL edition served at /fallback/ (linked from the hall's boot guard)
        fallback: resolve(import.meta.dirname, 'fallback/index.html')
      }
    }
  }
});
