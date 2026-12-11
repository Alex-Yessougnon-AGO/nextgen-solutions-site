import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  server: { host: '0.0.0.0', port: 3001 },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        legal: resolve(__dirname, 'mentions-legales.html'),
        privacy: resolve(__dirname, 'confidentialite.html'),
      },
    },
  },
});
