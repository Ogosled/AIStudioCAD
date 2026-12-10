// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../packages/app-client/src/App';
import { ModuleErrorBoundary } from '../../packages/app-client/src/components/ModuleErrorBoundary';

const BrokenWidget: React.FC = () => {
  throw new Error('Fallo controlado de render');
};

describe('HomeLandingView y Navegación Principal (@cad/app-client)', () => {
  it('Renderiza las 3 tarjetas de herramientas, alterna tema Claro/Oscuro y navega entre módulos', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Ingeniería eléctrica. Sin fricción.', level: 1 })).toBeTruthy();
    expect(screen.queryByText(/Normativa IEC, IRAM y AEA 90364 en un solo entorno/i)).toBeNull();
    expect(screen.getByText('Automatización y Tableros')).toBeTruthy();
    expect(screen.getByText('Luminotecnia 3D')).toBeTruthy();
    expect(screen.getByText('Cálculo Eléctrico AEA')).toBeTruthy();

    // Alternar tema desde la pantalla de Inicio
    const themeBtn = screen.getByRole('button', { name: /Cambiar a tema claro/i });
    await user.click(themeBtn);
    expect(screen.getByRole('button', { name: /Cambiar a tema oscuro/i })).toBeTruthy();

    // Abrir Luminotecnia 3D (lazy) -> inicia limpio con el asistente
    await user.click(screen.getByRole('button', { name: /Abrir Luminotecnia/i }));
    expect(await screen.findByText('Nuevo Espacio de Iluminación')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Crear Espacio/i })).toBeTruthy();

    // Volver a Inicio -> Abrir Calculadora AEA (lazy)
    await user.click(screen.getByTitle('Volver a la página de Inicio'));
    await user.click(screen.getByRole('button', { name: /Abrir Calculadora/i }));
    expect(await screen.findByText(/Uso Circuito:/i)).toBeTruthy();

    // Volver a Inicio -> Abrir Automatización (lazy) -> confirmar ausencia de "Red OK"
    await user.click(screen.getByTitle('Volver a la página de Inicio'));
    await user.click(screen.getByRole('button', { name: /Abrir Automatización/i }));
    expect(await screen.findByTitle('Mostrar/ocultar paleta de símbolos')).toBeTruthy();
    expect(screen.queryByText('Red OK')).toBeNull();
  });

  it('Navega desde la barra superior minimalista y rechaza archivos .cadproj inválidos sin romper la vista', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Navegación directa desde barra superior hacia Cálculo AEA
    await user.click(screen.getByRole('button', { name: /^Cálculo AEA$/i }));
    expect(await screen.findByText(/Uso Circuito:/i)).toBeTruthy();

    // Volver a Inicio y probar carga de archivo corrupto
    await user.click(screen.getByTitle('Volver a la página de Inicio'));
    expect(screen.getByRole('button', { name: /Abrir proyecto/i })).toBeTruthy();
    const fileInput = screen.getByLabelText('Seleccionar archivo de proyecto') as HTMLInputElement;
    const badFile = new File(['{corrupto'], 'roto.cadproj', { type: 'application/json' });
    await user.upload(fileInput, badFile);
    expect(await screen.findByText(/Archivo \.cadproj inválido/i)).toBeTruthy();
  });

  it('ModuleErrorBoundary captura errores de módulo y permite Volver a Inicio', async () => {
    const user = userEvent.setup();
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onGoHome = vi.fn();

    render(
      <ModuleErrorBoundary onGoHome={onGoHome}>
        <BrokenWidget />
      </ModuleErrorBoundary>
    );

    expect(screen.getByText(/Ocurrió un error al renderizar este módulo/i)).toBeTruthy();
    expect(screen.getByText(/Fallo controlado de render/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Volver a Inicio/i }));
    expect(onGoHome).toHaveBeenCalledTimes(1);

    errSpy.mockRestore();
  });
});
