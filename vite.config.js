import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Al-Rushd — static, offline-friendly build.
// base './' lets the built app be served from any sub-path
// (GitHub Pages, a folder on shared hosting, or a WebView wrapper).
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
  preview: { port: 4173 },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
  },
});
