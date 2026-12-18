// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../packages/app-client/src/App';
import { ElectricalCalcAeaView } from '../../packages/app-client/src/components/ElectricalCalcAeaView';
import { CadStoreProvider } from '../../packages/app-client/src/store/useCadStore';
import { IramLightingPlanSvg } from '../../packages/app-client/src/lighting/IramLightingPlanSvg';
import { LightingReportView } from '../../packages/app-client/src/lighting/LightingReportView';
import { LightingPanelView } from '../../packages/app-client/src/lighting/LightingPanelView';
import {
  createDefaultDaylightConfig,
  createDefaultRooms,
  type LightingRoom,
} from '../../packages/app-client/src/lighting/lightingTypes';
import {
  computePhotometricGrid,
  createManualLuminaire,
} from '../../packages/app-client/src/lighting/lightingEngine';
import { buildAutoReportDraft } from '../../packages/app-client/src/lighting/lightingReportData';
import { auditLightingRoomsAea } from '../../packages/app-client/src/sizing/aea90364Engine';

describe('UI Luminotecnia 3D, Plano IRAM 2010 SVG y Memoria Técnica', () => {
  it('Flujo completo en LightingModuleView: crear espacio vacío (0 u.), añadir manual (+ Centro) y Optimizar Colocación', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Abrir Luminotecnia/i }));
    await user.click(await screen.findByRole('button', { name: /Crear Espacio/i }));

    // Inicia en 0 luminarias con modo manual y botón de optimización visibles
    expect(screen.getByText('0 u.')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Colocar Manual/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Optimizar Colocación/i })).toBeTruthy();

    // Abrir Parámetros solo si el inspector no está ya desplegado -> pestaña Lum. -> + Centro
    if (!screen.queryByRole('button', { name: /Lum\./i })) {
      const paramsBtns = screen.queryAllByRole('button', { name: /Parámetros/i });
      if (paramsBtns.length > 0) {
        await user.click(paramsBtns[0]);
      }
    }
    await user.click(screen.getByRole('button', { name: /Lum\./i }));
    await user.click(screen.getByRole('button', { name: /\+ Centro/i }));
    expect(screen.getByText('1 u.')).toBeTruthy();

    // Undo / Redo en Luminotecnia revertirá y restaurará la luminaria manual
    await user.click(screen.getByRole('button', { name: /^Deshacer$/i }));
    expect(screen.getByText('0 u.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /^Rehacer$/i }));
    expect(screen.getByText('1 u.')).toBeTruthy();

    // Popover Ambiente se cierra con Escape
    await user.click(screen.getByRole('button', { name: /Ambiente/i }));
    expect(screen.getByText(/Modo Emergencia/i)).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByText(/Modo Emergencia/i)).toBeNull();

    // Volver a Inicio -> reingresar a Luminotecnia preserva el espacio y su luminaria
    await user.click(screen.getByRole('button', { name: /Volver a Inicio/i }));
    await user.click(screen.getByRole('button', { name: /Abrir Luminotecnia/i }));
    expect(await screen.findByRole('button', { name: /Optimizar Colocación/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Nuevo Recinto' })).toBeNull();
    expect(screen.getByText('1 u.')).toBeTruthy();

    // Optimizar Colocación calcula distribución automática (> 1 luminaria)
    await user.click(screen.getByRole('button', { name: /Optimizar Colocación/i }));
    expect(screen.queryByText('0 u.')).toBeNull();
    expect(screen.queryByText('1 u.')).toBeNull();
  });

  it('IramLightingPlanSvg renderiza todos los símbolos normalizados IRAM 2010 y tabla de referencias', () => {
    const base = createDefaultRooms()[0];
    const room: LightingRoom = {
      ...base,
      id: 'room-svg',
      name: 'Nave IRAM',
      placementMode: 'manual',
      obstacles: [],
      windows: [],
    };
    const lums = [
      createManualLuminaire(room, 1.5, 2, 'panel-led-40'),
      createManualLuminaire(room, 4.0, 2, 'highbay-150'),
      createManualLuminaire(room, 6.5, 2, 'batten-ip65-45'),
      createManualLuminaire(room, 9.0, 2, 'flood-100'),
      createManualLuminaire(room, 2.0, 5, 'bulkhead-ip66-18'),
      createManualLuminaire(room, 10.5, 5, 'emergency-6'),
    ];
    const dl = createDefaultDaylightConfig();
    const summary = computePhotometricGrid([room], lums, dl);
    const audits = auditLightingRoomsAea([room], lums, 25);
    const draft = buildAutoReportDraft([room], lums, summary, dl, audits);

    const { container } = render(
      <IramLightingPlanSvg
        rooms={[room]}
        luminaires={lums}
        summary={summary}
        daylight={dl}
        audits={audits}
        meta={draft.meta}
      />
    );

    const text = container.textContent || '';
    expect(text).toContain('SIMBOLOGÍA NORMALIZADA EN PLANTA (IRAM 2010 / AEA 90364)');
    expect(text).toContain('PL40·C1');
    expect(text).toContain('HB150·C1');
    expect(text).toContain('BT45·C1');
    expect(text).toContain('PR100·C1');
    expect(text).toContain('TP18·C1');
    expect(text).toContain('EM06·C1');
    expect(text).toContain('LAE Emergencia (E)');
  });

  it('LightingReportView inicia con editor colapsado y agrupa salidas secundarias bajo "Más"', async () => {
    const user = userEvent.setup();
    const rooms = createDefaultRooms();
    const dl = createDefaultDaylightConfig();
    const summary = computePhotometricGrid(rooms, [], dl);
    const audits = auditLightingRoomsAea(rooms, [], 25);
    const doc = buildAutoReportDraft(rooms, [], summary, dl, audits);

    render(
      <LightingReportView
        rooms={rooms}
        luminaires={[]}
        summary={summary}
        daylight={dl}
        audits={audits}
        doc={doc}
        onChangeDoc={vi.fn()}
        onRegenerateTexts={vi.fn()}
        isDark={true}
      />
    );

    // Editor colapsado inicialmente
    const editBtn = screen.getByRole('button', { name: /Editar Rótulo \/ Textos/i });
    expect(screen.queryByText('1. Carátula y Rótulo IRAM 4508')).toBeNull();
    await user.click(editBtn);
    expect(screen.getByText('1. Carátula y Rótulo IRAM 4508')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Ocultar Editor/i })).toBeTruthy();

    // Menú Más agrupa Solo Plano (.pdf), AutoCAD (.dxf) y Cómputo CSV; Escape lo cierra
    expect(screen.queryByText('Solo Plano (.pdf)')).toBeNull();
    await user.click(screen.getByRole('button', { name: /^Más/i }));
    expect(screen.getByText('Solo Plano (.pdf)')).toBeTruthy();
    expect(screen.getByText('AutoCAD (.dxf)')).toBeTruthy();
    expect(screen.getByText('Cómputo CSV')).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByText('Cómputo CSV')).toBeNull();
  });

  it('Recinto muestra controles Superficies y Ambiente (Techo/Paredes/Piso y Limpieza) y Cálculo AEA en Luminotecnia usa sub-pestañas', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Abrir Luminotecnia/i }));
    await user.click(await screen.findByRole('button', { name: /Crear Espacio/i }));

    // Abrir Parámetros solo si el inspector no está ya desplegado -> pestaña Recinto
    if (!screen.queryByRole('button', { name: /^Recinto$/i })) {
      const paramsBtns = screen.queryAllByRole('button', { name: /Parámetros/i });
      if (paramsBtns.length > 0) {
        await user.click(paramsBtns[0]);
      }
    }
    await user.click(screen.getByRole('button', { name: /^Recinto$/i }));
    expect(screen.getByText('Superficies y Ambiente')).toBeTruthy();

    const ceilingGroup = screen.getByRole('radiogroup', { name: /Color de techo/i });
    const wallGroup = screen.getByRole('radiogroup', { name: /Color de paredes/i });
    const floorGroup = screen.getByRole('radiogroup', { name: /Color de piso/i });
    const cleanGroup = screen.getByRole('radiogroup', { name: /Estado de limpieza del ambiente/i });

    expect(ceilingGroup).toBeTruthy();
    expect(wallGroup).toBeTruthy();
    expect(floorGroup).toBeTruthy();
    expect(cleanGroup).toBeTruthy();

    // Cambiar paredes a Oscuro (ρ 0,25) y ambiente a Sucio (FM 0,62)
    const wallDarkBtn = wallGroup.querySelectorAll('button')[2];
    const dirtyBtn = cleanGroup.querySelectorAll('button')[2];
    await user.click(wallDarkBtn);
    await user.click(dirtyBtn);
    expect(screen.getByText('ρ 0,25')).toBeTruthy();
    expect(screen.getByText('FM 0,62')).toBeTruthy();

    // Verificar Cálculo AEA en contexto Luminotecnia con sub-pestañas y KPIs
    const rooms = createDefaultRooms();
    const lums = [
      createManualLuminaire(rooms[0], 3, 4, 'batten-ip65-45'),
      createManualLuminaire(rooms[0], 8, 4, 'batten-ip65-45'),
    ];
    render(
      <CadStoreProvider>
        <ElectricalCalcAeaView context="lighting" lightingRooms={rooms} lightingLuminaires={lums} />
      </CadStoreProvider>
    );

    expect(screen.getByRole('heading', { name: 'Cálculo Eléctrico', level: 1 })).toBeTruthy();
    expect(screen.getByText('Potencia Instalada')).toBeTruthy();
    expect(screen.getByText('Auditoría de Circuitos')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Generar Tablero 2D/i })).toBeTruthy();

    // Navegar a Calculadora Rápida y verificar controles segmentados Sistema / Conductor
    await user.click(screen.getByRole('tab', { name: /Calculadora Rápida/i }));
    expect(screen.getByRole('radiogroup', { name: /Sistema eléctrico/i })).toBeTruthy();
    expect(screen.getByRole('radiogroup', { name: /Material conductor/i })).toBeTruthy();
    expect(screen.getByText('Resultado')).toBeTruthy();

    // Navegar a Planilla de Cargas y cargar los recintos de iluminación
    await user.click(screen.getByRole('tab', { name: /Planilla de Cargas/i }));
    await user.click(screen.getByRole('button', { name: /Cargar Recintos/i }));
    expect(screen.getByText(/Equilibrio de Fases R-S-T/i)).toBeTruthy();
  });

  it('Tablero de Iluminación independiente (TS-ILUM): desacoplado de Automatización, alterna Unifilar / Mini-Planta / Materiales y simula Test ID y Día/Noche', async () => {
    const user = userEvent.setup();
    const rooms = createDefaultRooms();
    const lums = [
      createManualLuminaire(rooms[0], 3, 4, 'panel-led-40'),
      createManualLuminaire(rooms[0], 8, 4, 'panel-led-40'),
    ];
    const dl = createDefaultDaylightConfig();
    const summary = computePhotometricGrid(rooms, lums, dl);

    // 1. Verificar que Cálculo AEA en contexto lighting dispara onOpenLightingPanel en vez de cambiar a Automatización
    const onOpenPanel = vi.fn();
    render(
      <CadStoreProvider>
        <ElectricalCalcAeaView
          context="lighting"
          lightingRooms={rooms}
          lightingLuminaires={lums}
          onOpenLightingPanel={onOpenPanel}
        />
      </CadStoreProvider>
    );
    await user.click(screen.getByRole('button', { name: /Generar Tablero 2D/i }));
    expect(onOpenPanel).toHaveBeenCalledTimes(1);

    // 2. Verificar la vista dedicada LightingPanelView (Híbrido A + B)
    render(
      <LightingPanelView
        rooms={rooms}
        luminaires={lums}
        summary={summary}
        daylight={dl}
        isDark={false}
      />
    );

    expect(screen.getByText('Tablero de Iluminación')).toBeTruthy();
    expect(screen.queryByText('Frente Modular 1:1')).toBeNull();
    expect(screen.getByRole('img', { name: /Esquema Unifilar Sincronizado/i })).toBeTruthy();

    // Cambiar derecha a Mini-Planta y luego a Materiales
    await user.click(screen.getByRole('tab', { name: /Mini-Planta/i }));
    expect(screen.getByRole('img', { name: /Mini-Planta Simuladora/i })).toBeTruthy();

    await user.click(screen.getByRole('tab', { name: /Materiales/i }));
    expect(screen.getByRole('button', { name: /Exportar CSV/i })).toBeTruthy();

    // Simular Test ID -> botón cambia a Rearmar ID
    await user.click(screen.getByRole('button', { name: /Test ID/i }));
    expect(screen.getByRole('button', { name: /Rearmar ID/i })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Rearmar ID/i }));
    expect(screen.getByRole('button', { name: /Test ID/i })).toBeTruthy();
  });
});
