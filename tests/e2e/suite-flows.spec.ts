import { test, expect, type Page } from '@playwright/test';

async function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(String(err));
  });
  page.on('requestfailed', (req) => {
    const errorText = req.failure()?.errorText || 'failed';
    // Al navegar rápido entre apps, Chromium cancela long-polls de Firestore o descargas de fuentes externas en vuelo (ERR_ABORTED esperado)
    if (
      errorText === 'net::ERR_ABORTED' &&
      (req.url().includes('firestore.googleapis.com') ||
        req.url().includes('fonts.gstatic.com') ||
        req.url().includes('fonts.googleapis.com'))
    ) {
      return;
    }
    failedRequests.push(`${req.method()} ${req.url()} (${errorText})`);
  });

  return {
    assertClean: () => {
      expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
      expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
      expect(failedRequests, `Failed requests: ${failedRequests.join('; ')}`).toEqual([]);
    },
  };
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
}

test.describe('ArtemiStudio (Portal + ArtElectrics AIStudioCAD + ArtPhysics) — E2E Escritorio y Móvil', () => {
  test('Portal ArtemiStudio dirige a ArtElectrics y ArtPhysics con logos e imágenes íntegras', async ({ page }) => {
    const errors = await attachErrorCollectors(page);
    await page.goto('/');

    await expect(page).toHaveTitle(/ArtemiStudio/i);
    await expect(page.getByRole('heading', { name: 'ArtElectrics', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'ArtPhysics', level: 2, exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const brokenPortalImgs = await page.evaluate(() =>
      Array.from(document.querySelectorAll('img')).filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src)
    );
    expect(brokenPortalImgs).toEqual([]);

    // Navegar a ArtElectrics (AIStudioCAD) desde el portal
    await page.getByRole('link', { name: /Abrir ArtElectrics/i }).click();
    await expect(page).toHaveURL(/\/artelectrics\/?$/);
    await expect(page).toHaveTitle(/ArtElectrics/i);
    await expect(page.getByRole('heading', { name: 'Ingeniería eléctrica. Sin fricción.', level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Automatismo', level: 2, exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Array.from(document.querySelectorAll('img'))
              .filter((img) => !img.complete || img.naturalWidth === 0)
              .map((img) => img.src)
          ),
        { timeout: 10_000 }
      )
      .toEqual([]);

    // Volver al Portal ArtemiStudio desde ArtElectrics
    await page.getByTitle('Volver al portal ArtemiStudio').click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: 'ArtPhysics', level: 2, exact: true })).toBeVisible();

    // Navegar a ArtPhysics desde el portal
    await page.getByRole('link', { name: /Abrir ArtPhysics/i }).click();
    await expect(page).toHaveURL(/\/artphysics\/?$/);
    await expect(page).toHaveTitle(/ArtPhysics/i);
    await expect(page.getByText('Física, del modelo al experimento.')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await expect
      .poll(
        () =>
          page.evaluate(() =>
            Array.from(document.querySelectorAll('img'))
              .filter((img) => !img.complete || img.naturalWidth === 0)
              .map((img) => img.src)
          ),
        { timeout: 10_000 }
      )
      .toEqual([]);

    // Entrar a Teoría y volver al Portal ArtemiStudio
    await page.getByRole('button', { name: /Teoría/i }).first().click();
    await expectNoHorizontalOverflow(page);
    await page.getByTitle('Volver al portal ArtemiStudio').click();
    await expect(page).toHaveURL(/\/$/);

    errors.assertClean();
  });

  test('ArtElectrics: Inicio minimalista y Calculadora Eléctrica AEA 90364 sin desborde', async ({ page }) => {
    const errors = await attachErrorCollectors(page);
    await page.goto('/artelectrics/');

    await expect(page.getByRole('heading', { name: 'Automatismo', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Luminotecnia', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cálculo Eléctrico', level: 2, exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByRole('button', { name: /Abrir Cálculo Eléctrico/i }).click();
    await expect(page.getByText(/Parámetros del Circuito/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Más acciones de proyecto/i })).toBeVisible();
    await page.getByRole('button', { name: /Agregar a Planilla/i }).click();
    await expect(page.getByText(/Equilibrio de Fases R-S-T/i)).toBeVisible();
    await expect(page.getByText(/Factor de Potencia & Banco Capacitores/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Generar Tablero 2D/i }).first()).toBeVisible();
    await expectNoHorizontalOverflow(page);

    errors.assertClean();
  });

  test('ArtElectrics Luminotecnia 3D desde cero: Crear Espacio (0 u.) -> Manual al clic -> Optimizar -> Plano IRAM 2010', async ({ page }) => {
    const errors = await attachErrorCollectors(page);
    await page.goto('/artelectrics/');

    await page.getByRole('button', { name: /Abrir Luminotecnia/i }).click();
    await expect(page.getByRole('heading', { name: 'Nuevo Recinto' })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByRole('button', { name: /Crear Espacio/i }).click();
    await expect(page.getByText('0 u.')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Cambiar a vista Planta 2D y colocar 2 luminarias manualmente haciendo clic dentro del recinto
    await page.getByRole('button', { name: /Planta 2D/i }).first().click();
    await page.waitForTimeout(200);
    const canvas = page.locator('canvas').first();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.click(box.x + box.width * 0.42, box.y + box.height * 0.5);
      await page.mouse.click(box.x + box.width * 0.58, box.y + box.height * 0.5);
    }
    await expect(page.getByText('2 u.')).toBeVisible();

    // Optimizar colocación y verificar cambio automático
    await page.locator('button:visible').filter({ hasText: /Optimizar/i }).first().click();
    await expect(page.getByText('2 u.')).toBeHidden();
    await expectNoHorizontalOverflow(page);

    // Verificar persistencia del proyecto al volver a Inicio y reabrir Luminotecnia
    await page.getByRole('button', { name: /Volver a Inicio/i }).click();
    await page.getByRole('button', { name: /Abrir Luminotecnia/i }).click();
    await expect(page.locator('button:visible').filter({ hasText: /Optimizar/i }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nuevo Recinto' })).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    // Cambiar a Tablero de Iluminación y luego a Memoria y Planos (Desktop o Móvil)
    const lightPanelBtn = page
      .locator('button:visible')
      .filter({ hasText: /Tablero/ })
      .first();
    await lightPanelBtn.click();
    await expect(page.getByText('Tablero de Iluminación')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const reportTabBtn = page
      .locator('button:visible')
      .filter({ hasText: /Memoria y Planos|^Memoria$/ })
      .first();
    await reportTabBtn.click();
    await expect(page.getByText('SIMBOLOGÍA NORMALIZADA EN PLANTA (IRAM 2010 / AEA 90364)')).toBeVisible();
    await expect(page.getByRole('button', { name: /Editar Rótulo \/ Textos/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    errors.assertClean();
  });

  test('ArtElectrics Automatismo y Tablero 2D: UI limpia, sin "Red OK", paleta colapsada y sin PDF duplicado', async ({ page }) => {
    const errors = await attachErrorCollectors(page);
    await page.goto('/artelectrics/');

    await page.getByRole('button', { name: /Abrir Automatismo/i }).click();
    await expect(page.getByText('Red OK')).toHaveCount(0);
    await expect(page.getByPlaceholder('Buscar símbolo...')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Buscar/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Cronograma/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const panelTabBtn = page
      .locator('button:visible')
      .filter({ hasText: /2\.\s*Tablero 2D|^Tablero$/ })
      .first();
    await panelTabBtn.click();

    await expect(page.locator('main button', { hasText: /^PDF$/ })).toHaveCount(0);
    await page.getByRole('button', { name: /Simular/i }).click();
    await expect(page.getByRole('button', { name: /Stop/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    errors.assertClean();
  });
});
