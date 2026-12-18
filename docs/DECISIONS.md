# Registro de Decisiones Técnicas y Visuales (`DECISIONS.md`)

> Documento de referencia del repositorio `cad-electrico-industrial`. Última revisión: 2026-12-17.

## ADR-01 — Estética *Precision CAD* (grafito / zinc de baja saturación)
- **Decisión**: unificar toda la suite sobre superficies oscuras grafito/zinc (`#0b0c0e`, `#121316`) y modo claro limpio (`#f8f9fa`), sin gradientes decorativos ni clichés visuales genéricos de IA.
- **Motivo**: reducir fatiga visual en jornadas técnicas y dar prioridad cromática real únicamente al estado eléctrico/fotométrico (fallas, alertas normativas, escalas Isolux).

## ADR-02 — Memorias Técnicas Formales A4 (PDF y Word `.docx`)
- **Decisión**: compartir primitivas OOXML y SVG A4 en `packages/app-client/src/utils/technicalReportToolkit.ts` para `lightingReportExporter.ts` y `aeaReportExporter.ts`.
- **Formato**: rótulo técnico superior de 3 columnas, tipografía formal monocromática (negro/grises neutros sobre blanco, sin fondos oscuros de cabecera), ecuaciones y tablas técnicas auditables y dictamen con firma profesional.

## ADR-03 — Separación Estricta entre Tablero de Iluminación (TSI) y Automatización 2D
- **Decisión**: el Tablero Seccional de Iluminación (`LightingPanelView` / `lightingPanelEngine.ts`) opera de forma independiente dentro del módulo de Luminotecnia bajo **AEA 90364-7-771** (circuitos `IUG`, `IUE`, `AE`, corte omnipolar `2P`, diferencial `30 mA`, reserva DIN `≥ 20%`, recomendación `1F 220V` vs `3F 380/220V`), sin mezclarse con contactores/PLC ni la distribución de Tablero 2D de Automatización.

## ADR-04 — Baja Carga Cognitiva en Cálculos AEA 90364
- **Decisión**: organizar `ElectricalCalcAeaView.tsx` en 3 sub-vistas enfocadas (`1. Dimensionar Línea`, `2. Planilla`, `3. Auditoría`), 4 campos esenciales visibles al frente, acordeón colapsable de condiciones de instalación y curva `t–I` compacta expandible con un clic.

## ADR-05 — Alcance Normativo Argentino y Rigor Físico 1:1
- **Decisión**: toda regla, tabla y cálculo responde estrictamente a normativa argentina e IEC aplicable: **IRAM 2010**, **IRAM 4504**, **IRAM NM 247-3**, **IRAM-AADL J 20-06**, **IRAM-AADL J 20-27**, **Decreto 351/79**, **AEA 90364** e **IEC 60617 / 60890**. Nunca escalar artificialmente dimensiones físicas DIN en Tablero 2D ni simplificar métricas térmicas/fotométricas alterando la realidad física.
