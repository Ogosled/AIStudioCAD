import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@cad/shared-schemas': path.resolve(__dirname, 'packages/shared-schemas/src/index.ts'),
      '@cad/simulation-engine': path.resolve(__dirname, 'packages/simulation-engine/src/index.ts'),
      '@cad/database-catalog': path.resolve(__dirname, 'packages/database-catalog/src/index.ts'),
      '@cad/symbol-assets': path.resolve(__dirname, 'packages/symbol-assets/src/index.ts'),
    },
  },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
    environment: 'node',
    setupFiles: ['./tests/ui/setupUiMocks.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['packages/*/src/**/*.{ts,tsx}'],
      exclude: ['**/*.d.ts', '**/index.ts', '**/index.tsx'],
    },
  },
});
