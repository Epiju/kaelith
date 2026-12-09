import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// the game works offline once loaded: a service worker keeps every file (not for the art board or the one-file preview)
const offline = !process.env.LAB && process.env.BASE !== './';

// GitHub Pages serves the site under /<repo>/. BASE can override it (e.g. "./" for a relative build).
// LAB=1 builds the art direction board (lab.html) instead of the game.
// The card shown when the link is sent in a message (Messages, WhatsApp…): its picture needs a full address.
// SITE_URL is where the book is published; the picture is public/og-card.jpg.
const SITE_URL = process.env.SITE_URL ?? 'https://epiju.github.io/kaelith/';
const linkCard = (): Plugin => ({
  name: 'link-card',
  transformIndexHtml: () => {
    const meta = (property: string, content: string) => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' as const });
    return [
      meta('og:type', 'website'),
      meta('og:locale', 'fr_FR'),
      meta('og:title', 'Chapitre 11'),
      meta('og:description', 'Les Aventures des Kawaii Wizards : le vingt-cinquième jour des douze lunes.'),
      meta('og:url', SITE_URL),
      meta('og:image', new URL('og-card.jpg', SITE_URL).href),
      meta('og:image:width', '1200'),
      meta('og:image:height', '630'),
      meta('og:image:alt', 'Le titre brodé des Kawaii Wizards, et la taverne au coin du feu.'),
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' as const },
    ];
  },
});

export default defineConfig({
  base: process.env.BASE ?? '/kaelith/',
  plugins: [
    linkCard(),
    preact(),
    VitePWA({
      disable: !offline,
      // a new version waits, and is put in place on the title or the map, never in the middle of a grid
      registerType: 'prompt',
      injectRegister: false,
      manifest: false,
      workbox: {
        // French only needs the Latin subsets of the fonts
        // the heroes' recorded lines too (about 4.6 MB), so the voices work on a plane
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}', '**/*-latin-[0-9]*.woff2', 'voix/*.mp3'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [{ urlPattern: /\.woff2$/, handler: 'CacheFirst', options: { cacheName: 'fonts' } }],
      },
    }),
  ],
  build: { target: 'es2020', assetsInlineLimit: 0, ...(process.env.LAB ? { rollupOptions: { input: 'lab.html' } } : {}) },
  test: { include: ['tests/**/*.test.ts'] },
});
