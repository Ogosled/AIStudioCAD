# AGENTS.md — ArtemiStudio (ArtElectrics & ArtPhysics)

Guía operativa del repositorio unificado **ArtemiStudio** (última revisión: 2026-12-17). Prioriza rigor de ingeniería y física, código modular, pruebas automatizadas en cada cambio e interfaces limpias. Decisiones históricas de diseño y estética en `docs/DECISIONS.md`.

---

## 1. Contexto del Proyecto

Plataforma web unificada **ArtemiStudio** desplegada en un único sitio estático (`web-deploy/` en Netlify) con identidad visual **Ártemis Studio** y tres superficies desacopladas por sub-ruta:

- **Portal Principal (`/` — `apps/portal`)**: portada minimalista de **ArtemiStudio** con acceso directo a **ArtElectrics** y **ArtPhysics**, tema Claro/Oscuro persistido y logo oficial de Ártemis.
- **ArtElectrics (`/artelectrics/` — `packages/app-client` + `packages/*`, base `Ogosled/AIStudioCAD`)**: suite de ingeniería eléctrica argentina:
  - **Inicio (`HomeLandingView`)**: portada minimalista bento claro/oscuro (`Automatismo`, `Luminotecnia`, `Cálculo Eléctrico`), `OfflineInstallBanner` PWA y regreso directo al Portal ArtemiStudio.
  - **Automatismo y Tableros**: diseño de esquemas IEC 60617 multi-hoja (`@xyflow/react`), ruteo ortogonal y análisis de redes, simulación eléctrica y PLC Ladder en tiempo real, armado de **Tablero 2D a escala real 1:1**, borneras/BOM, planos IRAM A3 en PDF y exportación DXF.
  - **Luminotecnia 3D**: recintos desde cero (rectangulares, L, U, T, trapecio, ochava y polígono libre), obstáculos 3D con cálculo de sombras, ventanas con luz natural, colocación manual y optimización automática (`Optimizar Colocación`), **Tablero de Iluminación (TSI)** (`LightingPanelBoardSvg`, `LightingPanelMiniPlanSvg`, `LightingPanelUnifilarSvg`), memoria técnica editable (PDF / Word `.docx`) y planos normalizados **IRAM 2010** + DXF.
  - **Cálculo Eléctrico AEA 90364**: dimensionamiento de conductores IRAM NM 247-3, caída de tensión (`ΔV%`), corriente de cortocircuito (`Ik`), soportabilidad térmica (`I²t`), selección de protecciones y planilla multicircuito R-S-T.
- **ArtPhysics (`/artphysics/` — `apps/artphysics`)**: plataforma aislada de física teórica y experimental (React 19, Vite 8, Tailwind 4, Three.js, KaTeX, Framer Motion, Firebase Cloud Sync, PWA con `scope: '/artphysics/'`), con simuladores 3D, teoría universitaria interactiva, problemas parametrizados y laboratorio de seguimiento en foto/video con reporte PDF.

---

## 2. Arquitectura del Monorepo, Stack y Economía de Tokens

- **Stack Portal & ArtElectrics (root workspaces)**: TypeScript (`^5.9`), React 18, Vite 6, Tailwind CSS 3, `@xyflow/react`, `lucide-react`, Zod, Vitest (`happy-dom`) y Playwright.
- **Stack ArtPhysics (dependencias aisladas en `apps/artphysics/node_modules`)**: React 19, Vite 8, Tailwind CSS 4, TypeScript 7, Three.js, KaTeX, Firebase, `vite-plugin-pwa`. No incluir `apps/artphysics` dentro de `workspaces` raíz para evitar colisiones de versiones.
- **Aplicaciones y paquetes (`apps/` y `packages/`)**:
  - `apps/portal` (`@artemistudio/portal`): portal `/` compilado a `web-deploy/`.
  - `apps/artphysics`: app aislada `/artphysics/` compilada a `apps/artphysics/dist/` y ensamblada en `web-deploy/artphysics/`.
  - `packages/app-client` (`@cad/app-client`): cliente **ArtElectrics** (`/artelectrics/`) compilado a `web-deploy/artelectrics/`.
  - `packages/shared-schemas` (`@cad/shared-schemas`): contratos Zod y tipos compartidos (`src/electrical.ts`, `src/panel.ts`).
  - `packages/simulation-engine` (`@cad/simulation-engine`): solver eléctrico, constructor de grafos, física de motores, PLC Ladder y algoritmos de tablero DIN.
  - `packages/database-catalog` (`@cad/database-catalog`): catálogo semilla de aparamenta y almacenamiento serializado de proyectos.
  - `packages/symbol-assets` (`@cad/symbol-assets`): biblioteca de símbolos IEC 60617, descriptores `.meta.json` e íconos `.svg`.
- **Suite de pruebas (`tests/`)**:
  - Unitarias e integración: `tests/*.test.ts` y `tests/*.test.tsx` (motores, esquemas, TSI, térmico IEC 60890, AEA 90364, esquemas Zod, catálogo).
  - Interfaz React (`happy-dom`): `tests/ui/*.test.tsx` y `tests/ten-proposals-suite.test.tsx`.
  - End-to-End (Escritorio, Android, iPhone): `tests/e2e/suite-flows.spec.ts`.
- **Economía de tokens (regla única)**: mantener el código modular sin duplicación; consultar `packages/symbol-assets/meta/*.meta.json` en lugar de leer archivos `.svg` crudos salvo que se edite geometría SVG.

---

## 3. Comandos Esenciales (Windows / PowerShell 5.1)

- **Validación de símbolos IEC**: `node scripts/validate-symbols.mjs`
- **Typecheck (Portal + ArtElectrics)**: `npm run typecheck` (`tsc --noEmit`)
- **Typecheck (ArtPhysics)**: `npm run typecheck:physics`
- **Tests Vitest (unitarios, integración y UI)**: `npm test` (equivale a `npx vitest run`)
- **Build de producción unificado**: `npm run build` (ensambla Portal `/`, ArtElectrics `/artelectrics/` y ArtPhysics `/artphysics/` en `web-deploy/`)
- **Tests E2E Playwright**: `npm run test:e2e`
- **Servidor de preview unificado (espeja reglas de Netlify)**:
  ```powershell
  node scripts/preview-suite.mjs --port 4173
  ```
- **Servidores de desarrollo por app**:
  ```powershell
  npm --workspace=@artemistudio/portal run dev -- --port 5170
  npm --workspace=@cad/app-client run dev -- --port 5173
  npm --prefix apps/artphysics run dev -- --port 3000
  ```
- **Encadenamiento seguro en PowerShell 5.1**: separar comandos con `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE };`.
- **Binarios de Git y GitHub CLI en Windows** (si no están en `PATH`):
  - `C:\Program Files\Git\cmd\git.exe`
  - `C:\Program Files\GitHub CLI\gh.exe`

---

## 4. Pruebas Automatizadas y Definition of Done

1. **Pruebas automatizadas obligatorias en toda funcionalidad**:
   - Cada funcionalidad nueva, cambio de algoritmo o corrección de bug **DEBE incorporar pruebas automatizadas en `tests/` con Vitest** cubriendo casos principales, casos límite/error y regresiones críticas.
2. **Checklist obligatorio antes de dar por cerrada una entrega**:
   - `npm run typecheck` → `0` errores.
   - `npm test` → `100%` de pruebas pasando (sin tests omitidos ni aserciones relajadas).
   - `npm run build` → build de producción limpio.
   - `npm run test:e2e` → `100%` pasando cuando se modifiquen flujos o UI cubiertos por E2E.
   - **QA en navegador en vivo (obligatorio en todo cambio de UI)**: verificar flujos reales en **Escritorio (`1440×900`)** y **Móvil (`Android 360×800` e `iPhone 390×844`)**, comprobando `0` errores de consola/red, `0px` de desborde horizontal e inspección visual de capturas. Detener siempre el servidor dev/preview al concluir.

---

## 5. Normativa Técnica Argentina e Integridad de Ingeniería

- **Alcance estrictamente argentino**: aplicar **IRAM 2010** (simbología eléctrica en planta), **IRAM 4504** (formatos, márgenes y rótulos), **IRAM NM 247-3** (conductores), **IRAM-AADL J 20-06** (alumbrado normal), **IRAM-AADL J 20-27** y **Decreto 351/79** (alumbrado de emergencia), **AEA 90364** (instalaciones y protecciones, esp. 7-770/771), **IEC 60617** (esquemas) e **IEC 60890** (balance térmico en envolventes).
- **Escala real 1:1 y rigor físico**:
  - En **Tablero 2D** y **Tablero TSI**, respetar siempre dimensiones físicas reales de gabinetes, rieles DIN y aparamenta; **nunca** escalar componentes artificialmente para hacerlos encajar.
  - En cálculos eléctricos, térmicos, de sombras 3D, iluminación natural, emergencia o fotometría, evitar atajos o simplificaciones que falseen resultados.

---

## 6. Convenciones de Interfaz, Idioma y Dependencias

- **Idioma**: interfaz, etiquetas normativas, memorias técnicas, mensajes de error y documentación en **español**; identificadores de código, archivos y esquemas en **inglés**.
- **Estética *Precision CAD* y usabilidad**: interfaces limpias, minimalistas y con divulgación progresiva; evitar saturación visual y scroll horizontal en escritorio o móvil.
- **Dependencias y servicios externos**: **consultar siempre al usuario antes** de agregar paquetes `npm` nuevos o integrar servicios externos (bases de datos remotas, APIs, hosting o autenticación).

---

## 7. Flujo de Git y Higiene del Repositorio

- **Repositorio remoto privado**: `https://github.com/Ogosled/cad-electrico-industrial` (rama principal `main`).
- **Regla única de Git**: trabajar sobre `main` (o la rama activa actual) y ejecutar `git commit` / `git push` **únicamente cuando el usuario lo solicite explícitamente** (incluso tras actualizar `AGENTS.md`, avisar al usuario si conviene sincronizarlo en lugar de hacer push automático).
- **Higiene del repositorio**: nunca subir `node_modules/`, `web-deploy/`, `dist/`, `build/`, `coverage/`, `playwright-report/`, `test-results/`, `.env` ni credenciales; mantener versionados los assets necesarios (`packages/app-client/src/assets/`, `packages/symbol-assets/svg/`).
