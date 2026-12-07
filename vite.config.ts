import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

// GitHub Pages serves the site under /<repo>/. BASE can override it (e.g. "./" for a relative build).
// LAB=1 builds the art direction board (lab.html) instead of the game.
export default defineConfig({
  base: process.env.BASE ?? '/kaelith/',
  plugins: [preact()],
  build: { target: 'es2020', assetsInlineLimit: 0, ...(process.env.LAB ? { rollupOptions: { input: 'lab.html' } } : {}) },
  test: { include: ['tests/**/*.test.ts'] },
});
