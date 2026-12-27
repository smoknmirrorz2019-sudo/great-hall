import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const mediaOrigin = process.env.GH_MEDIA_ORIGIN;
export default defineConfig({
  experimental: mediaOrigin ? {
    renderBuiltUrl(filename) {
      return /\.(webp|glb|mp4|webm|jpg|hdr)$/i.test(filename)
        ? new URL(filename, mediaOrigin).href : { relative: true };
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
        // the plain, no-WebGL edition served at /fallback/ (linked from the hall's boot guard)
        fallback: resolve(import.meta.dirname, 'fallback/index.html')
      }
    }
  }
});
