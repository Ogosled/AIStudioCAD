// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../packages/app-client/src/App';
import { IramLightingPlanSvg } from '../../packages/app-client/src/lighting/IramLightingPlanSvg';
import { LightingReportView } from '../../packages/app-client/src/lighting/LightingReportView';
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

    // Abrir Parámetros -> pestaña Lum. -> + Centro agrega 1 luminaria manual
    const paramsBtn = screen.queryByRole('button', { name: /Parámetros/i });
    if (paramsBtn) {
      await user.click(paramsBtn);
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
    await user.click(screen.getByTitle('Volver a la página de Inicio'));
    await user.click(screen.getByRole('button', { name: /Abrir Luminotecnia/i }));
    expect(await screen.findByRole('button', { name: /Optimizar Colocación/i })).toBeTruthy();
    expect(screen.queryByText('Nuevo Espacio de Iluminación')).toBeNull();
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
});
