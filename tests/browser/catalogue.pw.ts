import { expect, type Page, test } from '@playwright/test';
import { photoCatalogue } from '../fixtures';
import { boundsOf, select } from './helpers';

const catalogue = '**/data/beyblades.json';
const search = (page: Page) => page.getByRole('button', { name: 'Type a Beyblade' });

function photosOnly(page: Page) {
  return page.route(catalogue, (route) => route.fulfill({ json: photoCatalogue }));
}

test('shares data across routes but keeps selections local, even with storage blocked', async ({
  page,
}) => {
  const errors: string[] = [];
  const models: string[] = [];
  let loads = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (request.url().endsWith('/data/beyblades.json')) {
      loads++;
    }
    if (request.url().endsWith('.glb') || request.url().includes('mountBeybladePreview')) {
      models.push(request.url());
    }
  });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage blocked');
      },
    });
  });
  await photosOnly(page);
  await page.goto('/');
  await expect(page).toHaveURL(/\/compare$/);
  await select(page, 'Impact Drake');
  await expect(page.getByAltText('Impact Drake 9-60LR')).toBeVisible();
  await page.keyboard.press('Control+d');
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await page.getByRole('link', { name: 'Compose' }).click();
  await expect(page.getByRole('tablist')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0);
  await select(page, 'Hover Wyvern');
  await expect(page.getByAltText('Hover Wyvern 3-85N')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/compare$/);
  await expect(page.getByRole('tablist')).toHaveCount(0);
  await expect(search(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0);
  expect(loads).toBe(1);
  expect(models).toEqual([]);
  expect(errors).toEqual([]);
});

test('unknown URLs and catalogue failures keep the navigation usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 820 });
  await page.route(catalogue, (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto('/unknown');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  for (const name of ['Compare', 'Compose']) {
    const link = page.getByRole('link', { name });
    const { x, width } = await boundsOf(link);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(320);
  }
  await page.getByRole('link', { name: 'Go Home' }).click();
  await expect(page.getByRole('alert')).toContainText('Error Loading Data');
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.getByRole('button', { name: 'Try Again' }).click();
  await expect(search(page)).toBeVisible();
});

test('search supports the keyboard, trims spaces and refills the left slot without duplicates', async ({
  page,
}) => {
  await photosOnly(page);
  await page.goto('/compare');
  await expect(search(page)).toBeVisible();
  await page.keyboard.press('Control+k');
  const query = page.getByRole('combobox', { name: 'Search Beyblades' });
  await expect(query).toBeFocused();
  await expect(page.getByRole('option')).toHaveCount(3);
  await query.fill('  sWoRd DrAn  ');
  await expect(page.getByRole('option')).toHaveCount(1);
  await query.press('Enter');
  await expect(page.getByAltText('Sword Dran 3-60F')).toBeVisible();
  await select(page, 'Impact Drake');
  await expect(page.getByText('Win Rate')).toHaveCount(1);
  const remove = page.getByRole('button', { name: 'Remove Sword Dran 3-60F' });
  await page.mouse.move(0, 0);
  await remove.focus();
  await expect(remove).toHaveCSS('opacity', '1');
  await remove.press('Enter');
  await search(page).click();
  await query.fill('Impact Drake');
  await expect(page.getByText('No Beyblades found')).toBeVisible();
  await query.fill('Arrow Wizard');
  await page.getByRole('option', { name: /Arrow Wizard/ }).click();
  await expect(page.getByRole('heading', { name: /Arrow Wizard|Impact Drake/ })).toHaveText([
    'Arrow Wizard 4-80B',
    'Impact Drake 9-60LR',
  ]);
  await page.getByRole('button', { name: 'Details' }).first().click();
  await expect(page.getByText('Height')).toBeVisible();
  await expect(page.getByText('Dash')).toBeVisible();
  await expect(page.getByText('Burst')).toBeVisible();
});

test('a missing photo has an accessible local fallback and does not break the next selection', async ({
  page,
}) => {
  const external: string[] = [];
  await page.route('https://**', (route) => {
    external.push(route.request().url());
    return route.abort();
  });
  await page.route('**/impact_drake_9_60LR.webp', (route) => route.fulfill({ status: 404 }));
  await page.goto('/compose');
  await select(page, 'Impact Drake');
  await expect(
    page.getByRole('img', { name: 'Image unavailable for Impact Drake 9-60LR' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Remove Impact Drake 9-60LR' }).click();
  await select(page, 'Crest Leon');
  await page.getByAltText('Crest Leon 7-60GN').evaluate((im: HTMLImageElement) => im.decode());
  expect(external).toEqual([]);
});

test('Compose replaces parts from a removed source even when two Beyblades remain', async ({
  page,
}) => {
  await page.goto('/compose');
  await page.getByRole('tab', { name: 'Attack' }).click();
  await select(page, 'Impact Drake');
  await select(page, 'Sword Dran');
  await select(page, 'Hover Wyvern');

  const sources = page.getByText(/^from /);
  const fromSword = sources.filter({ hasText: 'Sword Dran' });
  await expect(fromSword).toHaveCount(1);
  await page.getByRole('button', { name: 'Remove Sword Dran 3-60F' }).click();
  await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(2);
  await expect(sources).toHaveCount(3);
  await expect(fromSword).toHaveCount(0);
});

test.describe('touch cards', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('keeps named strategies, visible actions and a single responsive result', async ({
    page,
  }) => {
    await page.goto('/compose');
    for (const name of ['Balance', 'Attack', 'Defense', 'Stamina']) {
      await expect(page.getByRole('tab', { name })).toBeVisible();
    }
    await select(page, 'Impact Drake');
    await select(page, 'Hover Wyvern');
    const remove = page.getByRole('button', { name: 'Remove Impact Drake 9-60LR' });
    await expect(remove).toHaveCSS('opacity', '1');
    const result = page.getByText('Best Composition', { exact: true });
    await expect(result).toHaveCount(1);
    await expect(page.getByText('9-60', { exact: true })).toHaveCount(2);
    await page.getByRole('tab', { name: 'Defense' }).tap();
    await expect(page.getByText('3-85', { exact: true })).toHaveCount(2);
    await page.setViewportSize({ width: 1280, height: 950 });
    await expect(result).toHaveCount(1);
    expect((await boundsOf(result)).x).toBeGreaterThan((await boundsOf(remove)).x);
    await remove.tap();
    await expect(result).toHaveCount(0);
  });
});
