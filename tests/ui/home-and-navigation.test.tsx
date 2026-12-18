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
    expect(screen.getByRole('heading', { name: 'Automatismo', level: 2 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Luminotecnia', level: 2 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Cálculo Eléctrico', level: 2 })).toBeTruthy();

    // Alternar tema desde la pantalla de Inicio
    const themeBtn = screen.getByRole('button', { name: /Cambiar a tema claro/i });
    await user.click(themeBtn);
    expect(screen.getByRole('button', { name: /Cambiar a tema oscuro/i })).toBeTruthy();

    // Abrir Luminotecnia (lazy) -> inicia limpio con el asistente
    await user.click(screen.getByRole('button', { name: /Abrir Luminotecnia/i }));
    expect(await screen.findByRole('heading', { name: 'Nuevo Recinto' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Crear Espacio/i })).toBeTruthy();

    // Volver a Inicio -> Abrir Cálculo Eléctrico (lazy)
    await user.click(screen.getByRole('button', { name: /Volver a Inicio/i }));
    await user.click(screen.getByRole('button', { name: /Abrir Cálculo Eléctrico/i }));
    expect(await screen.findByText(/Parámetros del Circuito/i)).toBeTruthy();

    // Volver a Inicio -> Abrir Automatismo (lazy) -> confirmar ausencia de "Red OK"
    await user.click(screen.getByRole('button', { name: /Volver a Inicio/i }));
    await user.click(screen.getByRole('button', { name: /Abrir Automatismo/i }));
    expect(await screen.findByTitle('Mostrar/ocultar paleta de símbolos')).toBeTruthy();
    expect(screen.queryByText('Red OK')).toBeNull();
  });

  it('Navega desde la barra superior minimalista y rechaza archivos .cadproj inválidos sin romper la vista', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Navegación directa desde barra superior hacia Cálculo Eléctrico
    await user.click(screen.getByRole('button', { name: /^Cálculo Eléctrico$/i }));
    expect(await screen.findByText(/Parámetros del Circuito/i)).toBeTruthy();

    // Volver a Inicio y probar carga de archivo corrupto
    await user.click(screen.getByRole('button', { name: /Volver a Inicio/i }));
    expect(screen.getByRole('button', { name: /Abrir proyecto/i })).toBeTruthy();
    const fileInput = screen.getByLabelText('Seleccionar archivo de proyecto') as HTMLInputElement;
    const badFile = new File(['{corrupto'], 'roto.cadproj', { type: 'application/json' });
    await user.upload(fileInput, badFile);
    expect(await screen.findByText(/Archivo \.cadproj inválido/i)).toBeTruthy();
  });

  it('Muestra el cartel de instalación sin conexión, abre la guía y permite ocultarlo', async () => {
    window.localStorage.removeItem('artemis:install-banner-dismissed-v1');
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText(/Instalala como programa para usarla sin conexión/i)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Cómo instalar/i }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Instalar ArtElectrics/i })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Entendido/i }));
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: /Ocultar aviso de instalación/i }));
    expect(screen.queryByText(/Instalala como programa para usarla sin conexión/i)).toBeNull();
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
