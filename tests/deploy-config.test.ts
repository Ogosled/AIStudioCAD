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
    expect(swRaw).not.toContain("CACHE_NAME = 'electrocad-offline-v2'");
    expect(swRaw).toMatch(/CACHE_NAME\s*=\s*'artemis-studio-offline-v\d+'/);
    expect(entryRaw).toContain("updateViaCache: 'none'");

    expect(gitignoreRaw).toContain('.playwright-cli/');
    expect(existsSync(resolve(rootDir, '.playwright-cli'))).toBe(false);
  });

  it('identidad integral Artemis Studio y logotipo minimalista sin rastros de marcas anteriores', () => {
    const rootDir = resolve(__dirname, '..');
    const filesToAudit = [
      resolve(rootDir, 'packages', 'app-client', 'index.html'),
      resolve(rootDir, 'packages', 'app-client', 'public', 'manifest.webmanifest'),
      resolve(rootDir, 'packages', 'app-client', 'public', 'sw.js'),
      resolve(rootDir, 'packages', 'app-client', 'public', 'icon.svg'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'HomeLandingView.tsx'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'TopBar.tsx'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'CadeSheetFrame.tsx'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'blueprint', 'IramSheetFrameA3.tsx'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'blueprint', 'pdfGenerator.ts'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'blueprint', 'iramBlueprintData.ts'),
      resolve(rootDir, 'packages', 'app-client', 'src', 'lighting', 'IramLightingPlanSvg.tsx'),
      resolve(rootDir, 'packages', 'database-catalog', 'src', 'project-storage.ts'),
    ];

    for (const filePath of filesToAudit) {
      const content = readFileSync(filePath, 'utf-8');
      expect(content, `Rastro heredado de ElectroCAD en ${filePath}`).not.toMatch(/electrocad/i);
      expect(content, `Rastro heredado de CAD Eléctrico Industrial en ${filePath}`).not.toMatch(/cad el[eé]ctrico industrial/i);
    }

    const htmlRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'index.html'), 'utf-8');
    const manifestRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'public', 'manifest.webmanifest'), 'utf-8');
    const iconRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'public', 'icon.svg'), 'utf-8');
    const logoCompRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'ArtemisLogo.tsx'), 'utf-8');
    const iramA3Raw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'blueprint', 'IramSheetFrameA3.tsx'), 'utf-8');
    const iramLightRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'lighting', 'IramLightingPlanSvg.tsx'), 'utf-8');
    const pdfRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'blueprint', 'pdfGenerator.ts'), 'utf-8');

    expect(htmlRaw).toContain('Artemis Studio');
    expect(htmlRaw).toContain('apple-mobile-web-app-capable');
    expect(htmlRaw).toContain('href="/apple-touch-icon.png"');
    expect(manifestRaw).toContain('"id": "/"');
    expect(manifestRaw).toContain('"short_name": "Artemis"');
    expect(manifestRaw).toContain('/pwa-192x192.png');
    expect(manifestRaw).toContain('/pwa-512x512.png');
    expect(manifestRaw).toContain('/pwa-maskable-512x512.png');
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'apple-touch-icon.png'))).toBe(true);
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'pwa-192x192.png'))).toBe(true);
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'pwa-512x512.png'))).toBe(true);
    expect(existsSync(resolve(rootDir, 'packages', 'app-client', 'public', 'pwa-maskable-512x512.png'))).toBe(true);

    // Nuevo logotipo oficial Artemis ("A" geométrica con rayo interior sobre negro)
    expect(iconRaw).toContain('#000000');
    expect(iconRaw).toContain('#F5F3EC');
    expect(iconRaw).toContain('M 44 10 H 56 L 92 90');
    expect(iconRaw).toContain('M 53.5 36.5 L 37.5 62.5');
    expect(logoCompRaw).toContain('export const ArtemisLogo');
    expect(logoCompRaw).toContain('export const ArtemisIramSeal');
    expect(logoCompRaw).toContain('ARTEMIS_BOLT_PATH');
    expect(iramA3Raw).toContain('ARTEMIS STUDIO — INGENIERÍA ELÉCTRICA');
    expect(iramLightRaw).toContain('ARTEMIS STUDIO — LUMINOTECNIA 3D');
    expect(pdfRaw).toContain('/Creator (Artemis Studio)');

    const homeRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'HomeLandingView.tsx'), 'utf-8');
    const registryRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'modules', 'suiteRegistry.ts'), 'utf-8');
    const bannerRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'OfflineInstallBanner.tsx'), 'utf-8');
    const pwaHookRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'hooks', 'usePWAInstall.ts'), 'utf-8');

    expect(registryRaw).toContain("name: 'Automatismo'");
    expect(registryRaw).toContain("name: 'Luminotecnia'");
    expect(registryRaw).toContain("name: 'Cálculo Eléctrico'");
    expect(homeRaw).toContain('OfflineInstallBanner');
    expect(bannerRaw).toContain('Instalala como programa para usarla sin conexión');
    expect(pwaHookRaw).toContain('beforeinstallprompt');
    expect(pwaHookRaw).toContain('(display-mode: standalone)');
  });

  it('ergonomía móvil: bottom sheets, barra táctil en zona del pulgar, steppers decimales y tarjetas responsivas', () => {
    const rootDir = resolve(__dirname, '..');
    const sheetPath = resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'MobileBottomSheet.tsx');
    const stepperPath = resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'NumericStepperInput.tsx');
    const schematicRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'SchematicView.tsx'), 'utf-8');
    const toolbarRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'CadeToolbar.tsx'), 'utf-8');
    const inspectorRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'InspectorPanel.tsx'), 'utf-8');
    const lightingRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'LightingModuleView.tsx'), 'utf-8');
    const calcRaw = readFileSync(resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'ElectricalCalcAeaView.tsx'), 'utf-8');

    expect(existsSync(sheetPath)).toBe(true);
    expect(existsSync(stepperPath)).toBe(true);

    const stepperRaw = readFileSync(stepperPath, 'utf-8');
    expect(stepperRaw).toContain('inputMode="decimal"');
    expect(stepperRaw).toContain('Disminuir');
    expect(stepperRaw).toContain('Aumentar');

    // Bottom sheets en paleta, inspector de propiedades y parámetros de luminotecnia
    expect(toolbarRaw).toContain('MobileBottomSheet');
    expect(inspectorRaw).toContain('MobileBottomSheet');
    expect(inspectorRaw).toContain('inputMode="decimal"');
    expect(lightingRaw).toContain('MobileBottomSheet');

    // Modo táctil Navegar vs Editar + barra en zona del pulgar ≥ 44px
    expect(schematicRaw).toContain('mobileTouchMode');
    expect(schematicRaw).toContain('Controles táctiles de esquema');
    expect(schematicRaw).toContain('min-h-[44px]');
    expect(lightingRaw).toContain('Controles táctiles de luminotecnia');
    expect(lightingRaw).toContain('min-h-[44px]');

    // Steppers numéricos y tarjetas móviles en Cálculo Eléctrico y Luminotecnia
    expect(lightingRaw).toContain('NumericStepperInput');
    expect(calcRaw).toContain('NumericStepperInput');
    expect(calcRaw).toContain('Tarjeta móvil compacta');
    expect(calcRaw).toContain('Vista móvil limpia en tarjetas');
  });

  it('unifilar CAD de luminotecnia sigue estándar IEC/argentino y la UI depura textos redundantes', () => {
    const rootDir = resolve(__dirname, '..');
    const unifilarRaw = readFileSync(
      resolve(rootDir, 'packages', 'app-client', 'src', 'lighting', 'LightingPanelUnifilarSvg.tsx'),
      'utf-8'
    );
    const panelViewRaw = readFileSync(
      resolve(rootDir, 'packages', 'app-client', 'src', 'lighting', 'LightingPanelView.tsx'),
      'utf-8'
    );
    const calcViewRaw = readFileSync(
      resolve(rootDir, 'packages', 'app-client', 'src', 'components', 'ElectricalCalcAeaView.tsx'),
      'utf-8'
    );

    // Elementos gráficos CAD del unifilar IEC 60617 según referencia profesional
    expect(unifilarRaw).toContain('DE TABLERO PRINCIPAL');
    expect(unifilarRaw).toContain('ITM DE CABECERA');
    expect(unifilarRaw).toContain('ΔI');
    expect(unifilarRaw).toContain('renderConductorSlashes');
    expect(unifilarRaw).toContain('renderIecItmSymbol');
    expect(unifilarRaw).toContain('renderIecRcdSymbol');
    expect(unifilarRaw).toContain('CIRCUITO');
    expect(unifilarRaw).toContain('FASE');
    expect(unifilarRaw).toContain('SECCIÓN');
    expect(unifilarRaw).toContain('DESTINO');
    expect(unifilarRaw).toContain('#16A34A');

    // Depuración de textos redundantes en Tablero de Iluminación y Cálculo Eléctrico
    expect(panelViewRaw).not.toContain('Frente Modular 1:1');
    expect(panelViewRaw).not.toContain('Riel DIN 35 mm');
    expect(panelViewRaw).not.toContain('Sincronizado en tiempo real con Escena 3D');
    expect(panelViewRaw).not.toContain('Clic en Q0, ID1 o circuitos para simular corte');
    expect(panelViewRaw).not.toContain('(clic para operar)');
    expect(calcViewRaw).not.toContain('Verificación Eléctrica Normativa AEA 90364');
    expect(calcViewRaw).not.toContain('Protección térmica y magnética');
  });
});

