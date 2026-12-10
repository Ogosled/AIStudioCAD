import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Configuración de Despliegue Netlify vs Vite', () => {
  it('netlify.toml en la raíz coincide con el outDir de packages/app-client/vite.config.ts', () => {
    const rootDir = resolve(__dirname, '..');
    const netlifyTomlPath = resolve(rootDir, 'netlify.toml');
    const viteConfigPath = resolve(rootDir, 'packages', 'app-client', 'vite.config.ts');

    expect(existsSync(netlifyTomlPath)).toBe(true);
    const netlifyRaw = readFileSync(netlifyTomlPath, 'utf-8');
    const viteRaw = readFileSync(viteConfigPath, 'utf-8');

    expect(netlifyRaw.startsWith('"$schema" = "https://open-api.netlify.com/netlify.schema.json"')).toBe(true);
    expect(netlifyRaw).toContain('command = "npm run build"');
    expect(netlifyRaw).toContain('publish = "web-deploy"');
    expect(netlifyRaw).toContain('NODE_VERSION = "22"');
    expect(netlifyRaw).toContain('from = "/*"');
    expect(netlifyRaw).toContain('to = "/index.html"');
    expect(netlifyRaw).toContain('status = 200');

    // El publish directory de Netlify debe apuntar exactamente al mismo destino resuelto por vite.config.ts
    const outDirMatch = viteRaw.match(/outDir:\s*'([^']+)'/);
    expect(outDirMatch).not.toBeNull();
    const resolvedViteOut = resolve(rootDir, 'packages', 'app-client', outDirMatch![1]);
    const resolvedNetlifyPublish = resolve(rootDir, 'web-deploy');
    expect(resolvedViteOut).toBe(resolvedNetlifyPublish);
  });

  it('PWA manifest, service worker, tarjetas WebP y limpieza de código muerto verificados', () => {
    const rootDir = resolve(__dirname, '..');
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'manifest.webmanifest'))).toBe(true);
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'sw.js'))).toBe(true);
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'icon.svg'))).toBe(true);

    const cardsDir = resolve(rootDir, 'packages', 'app-client', 'src', 'assets', 'cards');
    expect(existsSync(resolve(cardsDir, 'card-automation.webp'))).toBe(true);
    expect(existsSync(resolve(cardsDir, 'card-lighting.webp'))).toBe(true);
    expect(existsSync(resolve(cardsDir, 'card-sizing.webp'))).toBe(true);
    expect(existsSync(resolve(cardsDir, 'card-automation.png'))).toBe(false);
    expect(existsSync(resolve(cardsDir, 'card-lighting.png'))).toBe(false);
    expect(existsSync(resolve(cardsDir, 'card-sizing.png'))).toBe(false);

    const deadFiles = [
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'LightingModulePreview.tsx'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'PanelDeviceSvg.tsx'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'PanelDoorField.tsx'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'ProjectWebActions.tsx'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'SimulatorView.tsx'),
      resolve(rootDir, 'packages', 'simulation-engine', 'src', 'panel-layout.ts'),
      resolve(rootDir, 'packages', 'simulation-engine', 'src', 'solver.ts'),
      resolve(rootDir, 'packages', 'app-client', 'public', 'netlify.toml'),
    ];
    for (const df of deadFiles) {
      expect(existsSync(df), `Archivo muerto aún existe: ${df}`).toBe(false);
    }
  });

  it('cabeceras HTTP de Netlify, renovación de caché PWA y exclusiones de higiene configuradas', () => {
    const rootDir = resolve(__dirname, '..');
    const netlifyRaw = readFileSync(resolve(rootDir, 'netlify.toml'), 'utf-8');
    const swRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'public', 'sw.js'), 'utf-8');
    const entryRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'index.tsx'), 'utf-8');
    const gitignoreRaw = readFileSync(resolve(rootDir, '.gitignore'), 'utf-8');

    expect(netlifyRaw).toContain('for = "/sw.js"');
    expect(netlifyRaw).toContain('Cache-Control = "no-cache, no-store, must-revalidate"');
    expect(netlifyRaw).toContain('for = "/index.html"');
    expect(netlifyRaw).toContain('Cache-Control = "no-cache, must-revalidate"');
    expect(netlifyRaw).toContain('for = "/assets/*"');
    expect(netlifyRaw).toContain('Cache-Control = "public, max-age=31536000, immutable"');

    expect(swRaw).not.toContain("CACHE_NAME = 'electrocad-offline-v1'");
    expect(swRaw).toMatch(/CACHE_NAME\s*=\s*'electrocad-offline-v\d+'/);
    expect(entryRaw).toContain("updateViaCache: 'none'");

    expect(gitignoreRaw).toContain('.playwright-cli/');
    expect(existsSync(resolve(rootDir, '.playwright-cli'))).toBe(false);
  });
});

