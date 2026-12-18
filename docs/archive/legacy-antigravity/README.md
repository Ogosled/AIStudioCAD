# Archivo Histórico: `.antigravity/` y `pnpm-workspace.yaml`

Material archivado el `2026-12-17` tras la auditoría de memoria y contexto del repositorio `cad-electrico-industrial`.

## Motivo del archivo
1. `.antigravity/` no forma parte de las rutas autodescubiertas nativamente por Antigravity (`AGENTS.md`, `GEMINI.md`, `.agents/`).
2. `TOKEN_RULES.md` duplicaba y contradecía instrucciones vigentes en `AGENTS.md` (lectura de `.svg` al editar geometría, bloqueo entre paquetes, formato `[ESTADO]/[ARCHIVOS]/[HARNESS]`).
3. Los 5 perfiles `.antigravity/agents/*.md` (`24/10/2026`) describían tecnologías inexistentes o abandonadas (catálogo SQLite, menú radial exclusivo, estructura previa a Luminotecnia 3D, TSI y Calculadora AEA).
4. `ingest-symbol.mjs` importaba dependencias no instaladas (`sharp`, `potrace`, `svgo`) sobre la carpeta vacía `raw_symbols/`.
5. `pnpm-workspace.yaml` estaba en desuso frente a `npm` workspaces (`package.json` + `package-lock.json`).

## Scripts migrados a raíz (`scripts/`)
- `scripts/validate-symbols.mjs`
- `scripts/generate-base-symbols.mjs`
- `scripts/silent-typecheck.mjs`
- `scripts/run-golden-circuits.mjs`
