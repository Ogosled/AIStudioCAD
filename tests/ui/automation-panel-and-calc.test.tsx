// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CadStoreProvider, useCadStore } from '../../packages/app-client/src/store/useCadStore';
import { CadeToolbar } from '../../packages/app-client/src/components/CadeToolbar';
import { Panel2DView } from '../../packages/app-client/src/components/Panel2DView';
import { ElectricalCalcAeaView } from '../../packages/app-client/src/components/ElectricalCalcAeaView';

const StoreHarness: React.FC<{ onReady: (api: ReturnType<typeof useCadStore>) => void }> = ({ onReady }) => {
  const api = useCadStore();
  React.useEffect(() => {
    onReady(api);
  }, [api, onReady]);
  return (
    <div>
      <span data-testid="sheet-count">{api.netlist.sheets?.length || 1}</span>
      <span data-testid="tpl-id">{api.activeTemplateId}</span>
    </div>
  );
};

describe('Automatización, Store, Tablero 2D y Calculadora Eléctrica (@cad/app-client)', () => {
  it('CadStoreProvider: addSheet, undo/redo, toggleComponentAction y export/import JSON', async () => {
    let latest!: ReturnType<typeof useCadStore>;
    render(
      <CadStoreProvider>
        <StoreHarness onReady={(api) => { latest = api; }} />
      </CadStoreProvider>
    );

    const initialSheets = Number(screen.getByTestId('sheet-count').textContent);
    await act(async () => {
      latest.addSheet('3. Alarmas');
    });
    expect(Number(screen.getByTestId('sheet-count').textContent)).toBe(initialSheets + 1);

    await act(async () => {
      latest.undo();
    });
    expect(Number(screen.getByTestId('sheet-count').textContent)).toBe(initialSheets);

    await act(async () => {
      latest.redo();
    });
    expect(Number(screen.getByTestId('sheet-count').textContent)).toBe(initialSheets + 1);

    const q1 = latest.netlist.nodes.find((n) => n.tag === 'Q1');
    expect(q1).toBeDefined();
    const prevClosed = q1!.state['closed'];
    await act(async () => {
      latest.toggleComponentAction(q1!.id);
    });
    const updatedQ1 = latest.netlist.nodes.find((n) => n.id === q1!.id);
    expect(updatedQ1?.state['closed']).toBe(!prevClosed);

    const snapshotJson = latest.exportProjectJson();
    expect(snapshotJson).toContain('"netlist"');
    await act(async () => {
      latest.clearCanvas();
    });
    expect(latest.netlist.nodes.length).toBe(0);

    await act(async () => {
      latest.importProjectJson(snapshotJson);
    });
    expect(latest.netlist.nodes.length).toBeGreaterThan(0);
  });

  it('CadeToolbar inicia con paleta de símbolos colapsada y agrupa Auto-Ruteo / Limpiar bajo Hoja', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    const onClear = vi.fn();

    render(
      <CadeToolbar
        simRunning={false}
        onPlay={vi.fn()}
        onStop={vi.fn()}
        onPause={vi.fn()}
        elapsedMs={0}
        hasShortCircuit={false}
        paperWhite={false}
        onTogglePaper={vi.fn()}
        toolMode="select"
        onSetToolMode={vi.fn()}
        pendingSymbol={null}
        onSelectSymbol={vi.fn()}
        onQuickInsertSymbol={vi.fn()}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        onClearCanvas={onClear}
        onResetWireRoutes={onReset}
      />
    );

    expect(screen.queryByPlaceholderText('Buscar símbolo...')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Símbolos/i }));
    expect(screen.getByPlaceholderText('Buscar símbolo...')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Hoja/i }));
    await user.click(screen.getByRole('button', { name: /Recalcular Auto-Ruteo/i }));
    expect(onReset).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Hoja/i }));
    await user.click(screen.getByRole('button', { name: /Limpiar Hoja Actual/i }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('Panel2DView y ElectricalCalcAeaView: sin botón PDF duplicado, toggle Leyenda y cálculo normativo', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <CadStoreProvider>
        <Panel2DView />
      </CadStoreProvider>
    );

    expect(screen.queryByRole('button', { name: /^PDF$/i })).toBeNull();
    expect(screen.getByRole('button', { name: /Exportar Tablero DXF/i })).toBeTruthy();
    expect(container.textContent).toContain('Ocup:');
    expect(container.textContent).not.toContain('Mando');

    await user.click(screen.getByRole('button', { name: /Mostrar u ocultar leyenda/i }));
    expect(container.textContent).toContain('Mando');

    render(
      <CadStoreProvider>
        <ElectricalCalcAeaView context="standalone" />
      </CadStoreProvider>
    );
    expect(screen.getByRole('heading', { name: /Cálculo Eléctrico/i })).toBeTruthy();
    expect(screen.getByText(/Parámetros del Circuito/i)).toBeTruthy();
    expect(screen.getByRole('img', { name: /Gráfico de coordinación tiempo-corriente/i })).toBeTruthy();

    // Planilla Multicircuito R-S-T, compensación cos φ y botón Generar Tablero 2D
    const addSchedBtn = screen.getByRole('button', { name: /Agregar a Planilla/i });
    await user.click(addSchedBtn);
    await user.click(addSchedBtn);
    expect(screen.getByText(/Equilibrio de Fases R-S-T/i)).toBeTruthy();
    expect(screen.getByText(/Factor de Potencia & Banco Capacitores/i)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /Generar Tablero 2D/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /Exportar CSV/i })).toBeTruthy();
  });
});
