import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Rutas relativas: el mismo build sirve en la raíz de un dominio o en una subcarpeta (GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
});
