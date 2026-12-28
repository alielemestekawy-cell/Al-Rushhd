import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Rushd — static, offline-friendly build.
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
    // Asset manifest lists every chunk (including lazy data/language
    // chunks) so the service worker and the offline core pack can
    // precache them all — code splitting must not break offline use.
    manifest: 'asset-manifest.json',
    rollupOptions: {
      output: {
        // React changes far less often than the app: its own chunk
        // stays cached across deploys.
        manualChunks: { react: ['react', 'react-dom'] },
      },
    },
  },
});
