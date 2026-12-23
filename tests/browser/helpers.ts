import type { Locator, Page } from '@playwright/test';

export async function select(page: Page, name: string) {
  await page.getByRole('button', { name: 'Type a Beyblade' }).click();
  await page.getByRole('combobox', { name: 'Search Beyblades' }).fill(name);
  await page.getByRole('option', { name }).click();
}

export function boundsOf(locator: Locator) {
  return locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  });
}
