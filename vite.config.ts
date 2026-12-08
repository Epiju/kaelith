import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// the game works offline once loaded: a service worker keeps every file (not for the art board or the one-file preview)
const offline = !process.env.LAB && process.env.BASE !== './';

// GitHub Pages serves the site under /<repo>/. BASE can override it (e.g. "./" for a relative build).
// LAB=1 builds the art direction board (lab.html) instead of the game.
export default defineConfig({
  base: process.env.BASE ?? '/kaelith/',
  plugins: [
    preact(),
    VitePWA({
      disable: !offline,
      // a new version waits, and is put in place on the title or the map, never in the middle of a grid
      registerType: 'prompt',
      injectRegister: false,
      manifest: false,
      workbox: {
        // French only needs the Latin subsets of the fonts
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}', '**/*-latin-[0-9]*.woff2'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [{ urlPattern: /\.woff2$/, handler: 'CacheFirst', options: { cacheName: 'fonts' } }],
      },
    }),
  ],
  build: { target: 'es2020', assetsInlineLimit: 0, ...(process.env.LAB ? { rollupOptions: { input: 'lab.html' } } : {}) },
  test: { include: ['tests/**/*.test.ts'] },
});
