import { defineConfig } from 'vite';

export default defineConfig({
  root: 'public',
  server: {
    port: 5000,
    host: true,
    allowedHosts: true
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true
  }
});
