import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Configuración de Despliegue Netlify vs Vite (ArtemiStudio)', () => {
  it('netlify.toml en la raíz coincide con los outDir y bases de Portal, ArtElectrics y ArtPhysics', () => {
    const rootDir = resolve(__dirname, '..');
    const netlifyTomlPath = resolve(rootDir, 'netlify.toml');
    const portalVitePath = resolve(rootDir, 'apps', 'portal', 'vite.config.ts');
    const electricsVitePath = resolve(rootDir, 'packages', 'app-client', 'vite.config.ts');
    const physicsVitePath = resolve(rootDir, 'apps', 'artphysics', 'vite.config.ts');

    expect(existsSync(netlifyTomlPath)).toBe(true);
    const netlifyRaw = readFileSync(netlifyTomlPath, 'utf-8');
    const portalViteRaw = readFileSync(portalVitePath, 'utf-8');
    const electricsViteRaw = readFileSync(electricsVitePath, 'utf-8');
    const physicsViteRaw = readFileSync(physicsVitePath, 'utf-8');

    expect(netlifyRaw.startsWith('"$schema" = "https://open-api.netlify.com/netlify.schema.json"')).toBe(true);
    expect(netlifyRaw).toContain('command = "npm run build"');
    expect(netlifyRaw).toContain('publish = "web-deploy"');
    expect(netlifyRaw).toContain('NODE_VERSION = "22"');
    expect(netlifyRaw).toContain('from = "/artelectrics/*"');
    expect(netlifyRaw).toContain('to = "/artelectrics/index.html"');
    expect(netlifyRaw).toContain('from = "/artphysics/*"');
    expect(netlifyRaw).toContain('to = "/artphysics/index.html"');
    expect(netlifyRaw).toContain('from = "/*"');
    expect(netlifyRaw).toContain('to = "/index.html"');
    expect(netlifyRaw).toContain('status = 200');

    // Portal compila directamente en web-deploy/
    const portalOutMatch = portalViteRaw.match(/outDir:\s*'([^']+)'/);
    expect(portalOutMatch).not.toBeNull();
    expect(resolve(rootDir, 'apps', 'portal', portalOutMatch![1])).toBe(resolve(rootDir, 'web-deploy'));

    // ArtElectrics compila en web-deploy/artelectrics con base '/artelectrics/'
    const electricsOutMatch = electricsViteRaw.match(/outDir:\s*'([^']+)'/);
    expect(electricsOutMatch).not.toBeNull();
    expect(resolve(rootDir, 'packages', 'app-client', electricsOutMatch![1])).toBe(
      resolve(rootDir, 'web-deploy', 'artelectrics')
    );
    expect(electricsViteRaw).toContain("base: '/artelectrics/'");

    // ArtPhysics compila con base y scope '/artphysics/'
    expect(physicsViteRaw).toContain("base: '/artphysics/'");
    expect(physicsViteRaw).toContain("scope: '/artphysics/'");
  });

  it('PWA manifest, service worker con alcance /artelectrics/, tarjetas WebP y limpieza de código muerto verificados', () => {
    const rootDir = resolve(__dirname, '..');
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'manifest.webmanifest'))).toBe(true);
    const swPath = resolve(rootDir, 'packages', 'app-client', 'public', 'sw.js');
    expect(existsSync(swPath)).toBe(true);
    expect(readFileSync(swPath, 'utf-8')).toContain("const BASE = '/artelectrics/'");
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'favicon.png'))).toBe(true);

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
});
