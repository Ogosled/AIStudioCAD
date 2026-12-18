import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: '/artelectrics/',
  plugins: [react()],
  resolve: {
    alias: {
      '@cad/shared-schemas': path.resolve(__dirname, '../shared-schemas/src/index.ts'),
      '@cad/simulation-engine': path.resolve(__dirname, '../simulation-engine/src/index.ts'),
      '@cad/database-catalog': path.resolve(__dirname, '../database-catalog/src/index.ts'),
      '@cad/symbol-assets': path.resolve(__dirname, '../symbol-assets/src/index.ts'),
    },
  },
  server: { port: 3000, host: true },
  build: {
    outDir: '../../web-deploy/artelectrics',
    emptyOutDir: true,
    target: 'es2020',
    minify: 'esbuild',
    cssMinify: true,
    reportCompressedSize: true,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'vendor-react';
          if (id.includes('@xyflow') || id.includes('node_modules/d3-') || id.includes('node_modules/zustand')) return 'vendor-xyflow';
          if (/packages\/(simulation-engine|shared-schemas|database-catalog|symbol-assets)/.test(id.replace(/\\/g, '/')) || id.includes('node_modules/zod')) return 'cad-engine';
        },
      },
    },
  },
});
