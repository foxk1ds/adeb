import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
// @ts-ignore — сервер JS-та жазылған
import { createApp } from '../server/app.js';

// npm run dev: Vite клиентті береді, ал /api сұрауларын сол Express-қосымша өңдейді (бір порт).
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [
    react(),
    {
      name: 'express-api',
      configureServer(server) {
        server.middlewares.use(createApp());
      },
    },
  ],
  server: { port: 5173 },
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1600 },
});
