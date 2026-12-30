import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Arena preview proxies the dev server on a *.e2b.app host; accept it (and LAN IPs) so the live preview loads.
    allowedHosts: ['.e2b.app', 'localhost', '.localhost'],
  },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: ['.e2b.app'] },
  build: { target: 'es2022', sourcemap: false, chunkSizeWarningLimit: 1500 },
  test: {
    environment: 'node',
    testTimeout: 240000,
    include: ['src/tests/**/*.test.ts'],
  },
});
