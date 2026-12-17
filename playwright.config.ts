import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5179/kaelith/';

export default defineConfig({
  testDir: './tests/browser',
  snapshotPathTemplate: '{testDir}/snapshots/{testFilePath}/{arg}-{platform}{ext}',
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  webServer: {
    command: 'vite build && vite preview --host 127.0.0.1 --port 5179 --strictPort',
    url: baseURL,
  },
});
