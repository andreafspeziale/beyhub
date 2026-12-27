import type { Locator, Page, Route } from '@playwright/test';

export async function holdNextRequest(page: Page, path: string) {
  let hold!: (route: Route) => void;
  const pending = new Promise<Route>((resolve) => {
    hold = resolve;
  });
  await page.route(path, hold, { times: 1 });
  return { pending };
}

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
