import { expect, test } from '@playwright/test';

for (const width of [1280, 390]) {
  test('control alternatives preserve one live model at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 940 });
    await page.goto('/preview-controls?variant=a');
    const canvas = page.getByLabel('Interactive 3D model of Impact Drake 9-60LR');
    await expect(canvas).toBeVisible();
    await expect(page.getByText('3D', { exact: true })).toBeVisible();
    const original = await canvas.elementHandle();
    await canvas.press('ArrowRight');
    const initialBounds = (await canvas.boundingBox())!;
    const alternatives = page.getByRole('group', { name: 'Alternative dei controlli' });
    await expect(alternatives.getByRole('button')).toHaveCount(5);

    for (const variant of ['A', 'B', 'C', 'D', 'E']) {
      const choice = alternatives.getByRole('button', { name: new RegExp('Variante ' + variant) });
      await choice.click();
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
      await expect(page).toHaveURL(new RegExp('variant=' + variant.toLowerCase()));
      expect(await canvas.evaluate((element, previous) => element === previous, original)).toBe(true);
      await expect(page.locator('canvas')).toHaveCount(1);
      await expect(page.getByRole('button', { name: 'Start rotation' })).toBeVisible();
      const bounds = (await canvas.boundingBox())!;
      expect(bounds.width).toBeCloseTo(initialBounds.width, 0);
      expect(bounds.height).toBeCloseTo(initialBounds.height, 0);
      const controls = page.getByRole('group', { name: '3D view controls' });
      await expect(controls.getByRole('button')).toHaveCount(2);
      const dock = (await controls.boundingBox())!;
      expect(dock.x).toBeGreaterThanOrEqual(bounds.x - 1);
      expect(dock.x + dock.width).toBeLessThanOrEqual(bounds.x + bounds.width + 2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.getByRole('button', { name: 'Start rotation' }).click();
      await page.getByRole('button', { name: 'Pause rotation' }).click();
      await page.getByRole('button', { name: 'Reset 3D view' }).click();
    }
    await page.getByRole('button', { name: /Switch to .* theme/ }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await expect(page.getByRole('button', { name: 'Start rotation' })).toBeVisible();
    await page.goto('/preview-controls?variant=unknown');
    await expect(page.getByRole('button', { name: /Variante A/ })).toHaveAttribute('aria-pressed', 'true');
  });
}
