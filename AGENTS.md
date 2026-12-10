# AGENTS.md — CAD Eléctrico Industrial

Guía operativa para cualquier agente que trabaje en este repositorio. Prioriza rigor de ingeniería, código modular, pruebas automatizadas en cada cambio e interfaces limpias.

---

## 1. Contexto del Proyecto

Suite web profesional de ingeniería eléctrica y luminotecnia dividida en módulos desacoplados:

- **Inicio (`HomeLandingView`)**: selector minimalista para ingresar a cada herramienta.
- **Automatización y Tableros**: diseño de esquemas IEC 60617 multi-hoja (`@xyflow/react`), simulación eléctrica y PLC Ladder en tiempo real, armado de **Tablero 2D a escala real 1:1** con catálogo por marcas e instrumentos analógicos, lista de materiales (BOM), planos IRAM A3 en PDF y exportación DXF.
- **Luminotecnia 3D**: creación de recintos desde cero (rectangulares, L, U, T, trapecio, ochava y polígono libre), obstáculos 3D con cálculo de sombras, ventanas con iluminación natural, colocación manual y optimización automática (`Optimizar Colocación`), malla Isolux 3D, memoria técnica editable (PDF / Word `.docx`) y planos de planta normalizados **IRAM 2010** + DXF.
- **Cálculo Eléctrico AEA 90364**: dimensionamiento de conductores IRAM NM 247-3, caída de tensión (`ΔV%`), corriente de cortocircuito (`Ik`), soportabilidad térmica (`I²t`) y selección de protecciones (PIA / guardamotor / diferencial), compartido entre módulos y accesible de forma independiente.

---

## 2. Arquitectura del Monorepo y Stack

- **Stack principal**: TypeScript (`^5.9`), React 18, Vite 6, Tailwind CSS 3, `@xyflow/react`, `lucide-react`, Zod y Vitest.
- **Workspaces (`packages/`)**:
  - `packages/app-client` (`@cad/app-client`): cliente web y motores de interfaz, planos, tableros, luminotecnia y cálculo (`src/components/`, `src/lighting/`, `src/blueprint/`, `src/panel/`, `src/schematic/`, `src/sizing/`, `src/store/`). Compila en `web-deploy/`.
  - `packages/shared-schemas` (`@cad/shared-schemas`): contratos Zod y tipos compartidos (`src/electrical.ts`, `src/panel.ts`).
  - `packages/simulation-engine` (`@cad/simulation-engine`): solver eléctrico, constructor de grafos, física de motores, PLC Ladder y algoritmos de distribución de tablero.
  - `packages/database-catalog` (`@cad/database-catalog`): catálogo semilla de aparamenta y almacenamiento de proyectos.
  - `packages/symbol-assets` (`@cad/symbol-assets`): biblioteca de símbolos IEC 60617, descriptores `.meta.json` e íconos `.svg`.
- **Suite de pruebas (`tests/`)**: `golden-circuits.test.ts`, `production-suite.test.ts`, `schematic-sensors-timers-routing.test.ts`, `suite-upgrades.test.ts`, `lighting-advanced.test.ts`.
- **Economía de tokens (`.antigravity/TOKEN_RULES.md`)**: mantener el código modular evitando duplicación; consultar `.meta.json` en lugar de leer archivos `.svg` crudos salvo que se edite geometría SVG.

---

## 3. Comandos Esenciales (Windows / PowerShell 5.1)

- **Typecheck**: `npm run typecheck` (`tsc --noEmit`)
- **Tests unitarios y de integración**: `npx vitest run`
- **Build de producción**: `npm run build` (genera `web-deploy/`)
- **Servidor de desarrollo (usar el workspace explícito)**:
  ```powershell
  npm --workspace=@cad/app-client run dev -- --port 5173
  ```
  > **Importante**: evitar `npm run dev -- --port 5173` en la raíz, porque `npm` pasa `5173` como directorio raíz a Vite y devuelve HTTP 404.
- **Encadenamiento seguro en PowerShell 5.1**: separar comandos con `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE };`.
- **Binarios de Git y GitHub CLI en Windows** (si no están en `PATH`):
  - `C:\Program Files\Git\cmd\git.exe`
  - `C:\Program Files\GitHub CLI\gh.exe`

---

## 4. Regla Obligatoria: Pruebas Automatizadas y Definition of Done

1. **Pruebas automatizadas obligatorias en toda funcionalidad**:
   - Cada funcionalidad nueva, cambio de algoritmo o corrección de bug **DEBE incorporar pruebas automatizadas en `tests/` con Vitest**.
   - Cubrir siempre casos principales, casos límite o de error (entradas vacías, divisiones por cero, límites físicos/normativos, desbordes geométricos) y regresiones críticas.
   - Ninguna tarea se considera completa sin tests automatizados que validen el comportamiento nuevo.
2. **Checklist obligatorio antes de dar por cerrada una entrega**:
   - `npm run typecheck` → `0` errores.
   - `npx vitest run` → `100%` de pruebas pasando (sin tests omitidos ni aserciones relajadas).
   - `npm run build` → build de producción limpio.
   - **QA en navegador en vivo (obligatorio en todo cambio de UI)**: verificar flujos reales en **Escritorio (`1440×900`)** y **Móvil (`Android 360×800` e `iPhone 390×844`)**, comprobando `0` errores de consola/red, `0px` de desborde horizontal e inspección visual de capturas. Detener siempre el servidor dev al concluir.

---

## 5. Normativa Técnica Argentina e Integridad de Ingeniería

- **Alcance estrictamente argentino**: aplicar **IRAM 2010** (simbología eléctrica en planta), **IRAM 4504** (formatos, márgenes y rótulos A3), **IRAM NM 247-3** (conductores), **IRAM-AADL J 20-06** (niveles lumínicos y alumbrado), **AEA 90364** (instalaciones en inmuebles y protecciones) e **IEC 60617** (esquemas de potencia y comando).
- **Escala real 1:1 y rigor físico**:
  - En **Tablero 2D**, respetar siempre dimensiones físicas reales de gabinetes, rieles DIN y aparamenta; **nunca** escalar componentes artificialmente para hacerlos encajar.
  - En cálculos eléctricos, térmicos, de sombras 3D, iluminación natural o fotometría, evitar atajos o simplificaciones irreales que falseen los resultados.

---

## 6. Convenciones de Interfaz, Idioma y Dependencias

- **Idioma**: interfaz de usuario, etiquetas normativas, memorias técnicas, mensajes de error y documentación en **español**; identificadores de código, archivos y esquemas en **inglés**.
- **Diseño limpio y minimalista**: evitar sobrecarga visual en pantallas y barras de herramientas; agrupar controles secundarios o leyendas en menús desplegables, popovers o paneles colapsables, cuidando legibilidad y usabilidad táctil móvil sin scroll horizontal.
- **Dependencias y servicios externos**: **consultar siempre al usuario antes** de agregar paquetes `npm` nuevos o integrar servicios externos (bases de datos remotas, APIs, hosting o autenticación).

---

## 7. Flujo de Git, GitHub y Sincronización de `AGENTS.md`

- **Repositorio remoto privado**: `https://github.com/Ogosled/cad-electrico-industrial` (rama principal `main`).
- **Política general de Git**: trabajar sobre `main` (o la rama activa actual) y ejecutar `git commit` / `git push` **solo cuando el usuario lo solicite explícitamente**.
- **Sincronización de `AGENTS.md`**: cuando se cree o modifique este archivo `AGENTS.md` para incorporar nuevas reglas o contexto del proyecto, sincronizarlo con `origin/main` haciendo commit y push tras verificar que no haya cambios ajenos sin revisar en el árbol de trabajo.
- **Higiene del repositorio**: nunca subir `node_modules/`, `web-deploy/`, `dist/`, `build/`, `.env` ni credenciales; mantener versionados los assets necesarios de la aplicación (`packages/app-client/src/assets/`, `packages/symbol-assets/svg/`).
