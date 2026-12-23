import { defineConfig } from 'astro/config';
import notas from './notas-plugin.mjs';

export default defineConfig({
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'never' }, // la CSP no permite estilos en línea
  vite: {
    build: { chunkSizeWarningLimit: 800 }, // three.js
    plugins: [notas], // notas de corrección, solo en desarrollo
    server: { watch: { ignored: ['**/notas/**'] } },
  },
});
