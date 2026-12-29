// Builds ONLY the Dirttt Nap News newsroom page (newsroom/index.html) into dist-newsroom/.
// Used to deploy the newsroom to gh-pages without rebuilding the 3D hall.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
export default defineConfig({
  root,
  base: './',
  plugins: [react()],
  build: {
    outDir: resolve(root, 'dist-newsroom'),
    emptyOutDir: true,
    assetsDir: 'assets',
    target: 'es2022',
    modulePreload: { polyfill: false },
    rollupOptions: { input: { newsroom: resolve(root, 'newsroom/index.html') } }
  }
});
