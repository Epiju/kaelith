import { test } from '@playwright/test';
import { preview, type PreviewServer } from 'vite';

// WebKit's simulated offline mode also blocks cached navigations and blob downloads.
// Give each test its own origin so it can shut off the actual site.
export const offlineTest = test.extend<{ site: PreviewServer }>({
  site: async ({}, use) => {
    const server = await preview({
      configFile: false,
      base: '/kaelith/',
      preview: { host: '127.0.0.1', port: 0 },
    });
    try {
      await use(server);
    } finally {
      if (server.httpServer.listening) await server.close();
    }
  },
  baseURL: async ({ site }, use) => {
    const address = site.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('No preview port');
    await use(`http://127.0.0.1:${address.port}/kaelith/`);
  },
});
