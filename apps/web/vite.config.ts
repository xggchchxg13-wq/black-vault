import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `--mode pages` builds the static look-around copy served by GitHub Pages from /site.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  ...(mode === 'pages' && { base: './', build: { outDir: '../../site', emptyOutDir: true } }),
  server: {
    port: 5173,
    proxy: {
      '/socket.io': { target: 'http://localhost:4000', ws: true },
      '/scenario-proposals/prototype': 'http://localhost:4000',
    },
  },
}));
