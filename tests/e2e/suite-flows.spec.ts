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
    failedRequests.push(`${req.method()} ${req.url()} (${req.failure()?.errorText || 'failed'})`);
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

test.describe('CAD Eléctrico Industrial — E2E Escritorio y Móvil', () => {
  test('Inicio minimalista y Calculadora Eléctrica AEA 90364 sin desborde', async ({ page }) => {
    const errors = await attachErrorCollectors(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Automatización y Tableros', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Luminotecnia 3D', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cálculo Eléctrico AEA', level: 2, exact: true })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByRole('button', { name: /Abrir Calculadora/i }).click();
    await expect(page.getByText(/Sección Sugerida/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Más acciones de proyecto/i })).toBeVisible();
    await page.getByRole('button', { name: /Agregar a Planilla/i }).click();
    await expect(page.getByText(/Equilibrio de Fases R-S-T/i)).toBeVisible();
    await expect(page.getByText(/Factor de Potencia & Banco Capacitores/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Generar Tablero 2D/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    errors.assertClean();
  });

  test('Luminotecnia 3D desde cero: Crear Espacio (0 u.) -> Manual al clic -> Optimizar -> Plano IRAM 2010', async ({ page }) => {
    const errors = await attachErrorCollectors(page);
    await page.goto('/');

    await page.getByRole('button', { name: /Abrir Luminotecnia/i }).click();
    await expect(page.getByText('Nuevo Espacio de Iluminación')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.getByRole('button', { name: /Crear Espacio/i }).click();
    await expect(page.getByText('0 u.')).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // Cambiar a vista Planta 2D y colocar 2 luminarias manualmente haciendo clic dentro del recinto
    await page.getByRole('button', { name: /Planta 2D/i }).click();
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
    await page.getByRole('button', { name: /Optimizar Colocación/i }).click();
    await expect(page.getByText('2 u.')).toBeHidden();
    await expectNoHorizontalOverflow(page);

    // Verificar persistencia del proyecto al volver a Inicio y reabrir Luminotecnia
    await page.getByTitle('Volver a la página de Inicio').click();
    await page.getByRole('button', { name: /Abrir Luminotecnia/i }).click();
    await expect(page.getByRole('button', { name: /Optimizar Colocación/i })).toBeVisible();
    await expect(page.getByText('Nuevo Espacio de Iluminación')).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    // Cambiar a Memoria y Planos (Desktop o Móvil)
    const reportTabBtn = page
      .locator('button:visible')
      .filter({ hasText: /3\. Memoria y Planos|^Memoria$/ })
      .first();
    await reportTabBtn.click();
    await expect(page.getByText('SIMBOLOGÍA NORMALIZADA EN PLANTA (IRAM 2010 / AEA 90364)')).toBeVisible();
    await expect(page.getByRole('button', { name: /Editar Rótulo \/ Textos/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    errors.assertClean();
  });

  test('Automatización y Tablero 2D: UI limpia, sin "Red OK", paleta colapsada y sin PDF duplicado', async ({ page }) => {
    const errors = await attachErrorCollectors(page);
    await page.goto('/');

    await page.getByRole('button', { name: /Abrir Automatización/i }).click();
    await expect(page.getByText('Red OK')).toHaveCount(0);
    await expect(page.getByPlaceholder('Buscar símbolo...')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Buscar/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Cronograma/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const panelTabBtn = page
      .locator('button:visible')
      .filter({ hasText: /2\. Tablero 2D|^Tablero$/ })
      .first();
    await panelTabBtn.click();

    await expect(page.locator('main button', { hasText: /^PDF$/ })).toHaveCount(0);
    await page.getByRole('button', { name: /Simular/i }).click();
    await expect(page.getByRole('button', { name: /Stop/i })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    errors.assertClean();
  });
});
