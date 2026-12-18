// @vitest-environment happy-dom
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App as PortalApp } from '../apps/portal/src/App';
import { CadStoreProvider } from '../packages/app-client/src/store/useCadStore';
import { HomeLandingView } from '../packages/app-client/src/components/HomeLandingView';

describe('ArtemiStudio — Portal unificado, rebranding y rutas de despliegue', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renderiza el Portal ArtemiStudio con logo Ártemis y enlaces a ArtElectrics y ArtPhysics', () => {
    render(<PortalApp />);

    expect(screen.getByText('ArtemiStudio')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'ArtElectrics', level: 2 })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'ArtPhysics', level: 2 })).toBeTruthy();

    const electricsLink = screen.getByRole('link', { name: /Abrir ArtElectrics/i });
    const physicsLink = screen.getByRole('link', { name: /Abrir ArtPhysics/i });
    expect(electricsLink.getAttribute('href')).toBe('/artelectrics/');
    expect(physicsLink.getAttribute('href')).toBe('/artphysics/');

    // Logo principal de Ártemis y lockup presentes
    expect(screen.getByAltText('Logo principal de Ártemis')).toBeTruthy();
    expect(screen.getByAltText('Ártemis Studio')).toBeTruthy();
  });

  it('alterna tema Claro/Oscuro en el Portal ArtemiStudio y persiste en localStorage', () => {
    render(<PortalApp />);
    const toggleBtn = screen.getByRole('button', { name: /Cambiar a tema/i });
    const initial = window.localStorage.getItem('artemistudio:theme');
    fireEvent.click(toggleBtn);
    const updated = window.localStorage.getItem('artemistudio:theme');
    expect(updated).not.toBe(initial);
    expect(['light', 'dark']).toContain(updated);
  });

  it('muestra la identidad ArtElectrics (base AIStudioCAD) con logo Ártemis y enlace de regreso al Portal ArtemiStudio', () => {
    render(
      <CadStoreProvider>
        <HomeLandingView />
      </CadStoreProvider>
    );

    expect(screen.getByText(/ArtElectrics/i)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Ingeniería eléctrica. Sin fricción.', level: 1 })).toBeTruthy();
    expect(screen.getAllByAltText('Logo Ártemis').length).toBeGreaterThan(0);
    const portalBackLink = screen.getByTitle('Volver al portal ArtemiStudio');
    expect(portalBackLink.getAttribute('href')).toBe('/');
  });

  it('configura netlify.toml con publicación unificada en web-deploy y redirecciones SPA seguras sin bucles', () => {
    const netlifyToml = fs.readFileSync(path.resolve(__dirname, '../netlify.toml'), 'utf8');
    expect(netlifyToml).toContain('publish = "web-deploy"');
    expect(netlifyToml).toContain('from = "/artelectrics/*"');
    expect(netlifyToml).toContain('to = "/artelectrics/index.html"');
    expect(netlifyToml).toContain('from = "/artphysics/*"');
    expect(netlifyToml).toContain('to = "/artphysics/index.html"');
    expect(netlifyToml).toContain('from = "/*"');
    expect(netlifyToml).toContain('to = "/index.html"');
    // Evitar bucles 301 en Netlify CDN (force = true sobre /subpath coincide con /subpath/)
    expect(netlifyToml).not.toContain('force = true');
  });

  it('mantiene activos los recursos de marca de Ártemis y el manifiesto de sub-ruta en las 3 aplicaciones', () => {
    const root = path.resolve(__dirname, '..');
    const expectedFiles = [
      'apps/portal/public/favicon.png',
      'packages/app-client/public/favicon.png',
      'apps/artphysics/public/favicon.png',
      'apps/artphysics/public/pwa-192x192.png',
      'apps/artphysics/public/pwa-512x512.png',
      'apps/artphysics/src/utils/assetUrl.ts',
    ];
    for (const rel of expectedFiles) {
      expect(fs.existsSync(path.join(root, rel)), `Falta archivo: ${rel}`).toBe(true);
    }

    const electricsManifest = JSON.parse(
      fs.readFileSync(path.join(root, 'packages/app-client/public/manifest.webmanifest'), 'utf8')
    );
    expect(electricsManifest.name).toContain('ArtElectrics');
    expect(electricsManifest.scope).toBe('/artelectrics/');
    expect(electricsManifest.start_url).toBe('/artelectrics/');

    const physicsVite = fs.readFileSync(path.join(root, 'apps/artphysics/vite.config.ts'), 'utf8');
    expect(physicsVite).toContain("base: '/artphysics/'");
    expect(physicsVite).toContain("scope: '/artphysics/'");
    expect(physicsVite).toContain("start_url: '/artphysics/'");
    expect(physicsVite).toContain("name: 'ArtPhysics — ArtemiStudio'");
  });
});
