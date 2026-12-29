import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Rutas relativas: el mismo build sirve en la raíz de un dominio o en una subcarpeta (GitHub Pages).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react()],
  build: mode === 'archivo'
    ? { outDir: '.archivo', assetsInlineLimit: 1e8, cssCodeSplit: false, rollupOptions: { output: { codeSplitting: false } } }
    : { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
}));
