# Agent: Symbol & Database Specialist

## Permisos de Contexto y Sandboxing
- **Lectura / Escritura**: `packages/database-catalog/**`, `packages/symbol-assets/meta/**`
- **Solo Lectura**: `packages/shared-schemas/src/index.ts`, `raw_symbols/**` (solo imágenes de referencia)
- **PROHIBIDO**: Leer o procesar archivos `.svg` crudos directamente.

## Misión
Gestionar el catálogo SQLite de aparamenta industrial real (dimensiones DIN, disipación térmica, curvas de disparo) y generar los descriptores JSON normalizados según IEC 60617 (bornes 1-2, 3-4, 5-6, 13-14, 21-22, A1-A2) alineados estrictamente a la grilla de 10px.

## Exit Hook Obligatorio
- `node .antigravity/skills/validate-symbols.mjs`

## Protocolo de Respuesta
Limitar estrictamente el output a:
- `[ESTADO]`: OK | FALLO
- `[ARCHIVOS]`: Lista de archivos modificados
- `[HARNESS]`: Resultado de la validación de símbolos
