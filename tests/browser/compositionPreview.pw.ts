import { expect, type Page, type Route, test } from '@playwright/test';
import { boundsOf, select } from './helpers';

// Compose initializes multiple software WebGL contexts even when a model returns HTTP 503.
const expectPreview = expect.configure({ timeout: 15_000 });

function resultCard(page: Page) {
  return page
    .locator('main [data-slot="card"]')
    .filter({ has: page.getByRole('heading', { name: 'Best Composition' }) });
}

test('Compose fills the original slots with independently rotating 3D views', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 829 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const assets: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/assets/beyblades/')) {
      assets.push(pathname.split('/').pop() ?? '');
    }
  });
  await page.goto('/compose');
  const slots = page.locator('main .border-dashed');
  await expect(slots).toHaveCount(3);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(829);
  const frames = await Promise.all(
    [0, 1, 2].map((i) => boundsOf(slots.nth(i).locator('.beyblade-preview-slot'))),
  );
  const first = await boundsOf(slots.first());
  const second = await boundsOf(slots.nth(1));
  expect(assets).toHaveLength(0);

  await select(page, 'Impact Drake');
  const stages = page.locator('.beyblade-preview-stage');
  const pause = page.getByRole('button', { name: 'Pause rotation' });
  await expectPreview(pause).toHaveCount(1);
  expect(assets).toEqual(['impact_drake_9_60LR.glb']);
  expect(await boundsOf(slots.first())).toEqual(second);

  await select(page, 'Sword Dran');
  await expectPreview(pause).toHaveCount(3);
  await expect(page.getByRole('tablist')).toBeInViewport();
  expect(assets).toEqual(['impact_drake_9_60LR.glb', 'sword_dran_3_60F.glb']);
  for (const [i, frame] of frames.entries()) {
    expect(await boundsOf(stages.nth(i))).toEqual(frame);
  }
  const next = await boundsOf(slots.first());
  const result = await boundsOf(resultCard(page));
  const search = await boundsOf(page.getByRole('button', { name: 'Type a Beyblade' }));
  expect(next.height).toBe(first.height);
  expect(next.y + next.height).toBeCloseTo(result.y + result.height);
  expect(search.x).toBe(next.x);
  expect(search.y).toBeGreaterThan(next.y + next.height);

  await pause.first().click();
  await expect(stages.first().getByRole('button', { name: 'Start rotation' })).toBeVisible();
  await expect(pause).toHaveCount(2);
  await stages.nth(1).getByRole('button', { name: 'Reset 3D view' }).click();
  await expect(pause).toHaveCount(1);
  await page.getByRole('tab', { name: 'Attack' }).click();
  await expect(
    resultCard(page).getByLabel('Interactive 3D model of Impact Drake 3-60LR'),
  ).toBeVisible();
  expect(assets).toHaveLength(2);
});

test('the result combines three sources and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/compose');
  await select(page, 'Impact Drake');
  await select(page, 'Sword Dran');
  await select(page, 'Crest Leon');
  await page.getByRole('tab', { name: 'Stamina' }).click();
  const result = resultCard(page);
  await expectPreview(result.getByLabel('Interactive 3D model of Sword Dran 7-60LR')).toBeVisible();
  await expect(result.locator('.beyblade-preview-stage')).not.toContainText('Sword Dran 7-60LR');
  const play = page.getByRole('button', { name: 'Start rotation' });
  await expectPreview(play).toHaveCount(4);
  await expect(page.getByText(/^from /)).toHaveText([
    'from Sword Dran 3-60F',
    'from Crest Leon 7-60GN',
    'from Impact Drake 9-60LR',
  ]);
  const first = page.locator('main [data-slot="card"]').first();
  const { height } = await boundsOf(first);
  const slot = page.locator('main .border-dashed');
  const stats = page.getByRole('button', { name: 'Combined Stats' });
  await expect(stats).toHaveAttribute('aria-expanded', 'false');
  await stats.click();
  await expect(page.getByRole('region', { name: 'Combined Stats' })).toContainText('Stamina');
  expect((await boundsOf(first)).height).toBe(height);
  expect((await boundsOf(slot)).height).toBe(height);
  await stats.press('Enter');
  await expect(stats).toHaveAttribute('aria-expanded', 'false');

  await result.getByRole('button', { name: 'Start rotation' }).click();
  await page.getByRole('tab', { name: 'Attack' }).click();
  await expect(result.getByLabel('Interactive 3D model of Impact Drake 3-60LR')).toBeVisible();
  await expect(result.getByRole('button', { name: 'Pause rotation' })).toBeVisible();
  await expect(play).toHaveCount(3);
  await page.getByRole('button', { name: 'Remove Sword Dran 3-60F' }).click();
  await expect(result.getByLabel('Interactive 3D model of Impact Drake 9-60LR')).toBeVisible();
  await page.getByRole('button', { name: 'Remove Crest Leon 7-60GN' }).click();
  await expect(page.locator('canvas')).toHaveCount(1);
  await expect(play).toHaveCount(1);
});

test('a strategy change does not cancel a download still needed by the original card', async ({
  page,
}) => {
  let hold!: (route: Route) => void;
  const download = new Promise<Route>((resolve) => {
    hold = resolve;
  });
  await page.route('**/sword_dran_3_60F.glb', hold, { times: 1 });
  await page.goto('/compose');
  await page.getByRole('tab', { name: 'Attack' }).click();
  await select(page, 'Impact Drake');
  await select(page, 'Sword Dran');
  const pending = await download;
  const result = resultCard(page);
  await expect(result.locator('canvas')).toHaveAttribute('aria-hidden', 'true');
  await page.getByRole('tab', { name: 'Balance' }).click();
  await expectPreview(
    result.getByLabel('Interactive 3D model of Impact Drake 9-60LR'),
  ).toBeVisible();
  await pending.continue();
  await expectPreview(page.getByLabel('Interactive 3D model of Sword Dran 3-60F')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start rotation' })).toHaveCount(3);
});

test('a failed donor keeps the text result and the next strategy can recover', async ({ page }) => {
  const path = '**/sword_dran_3_60F.glb';
  await page.route(path, (route) => route.fulfill({ status: 503 }));
  await page.goto('/compose');
  await page.getByRole('tab', { name: 'Attack' }).click();
  await select(page, 'Impact Drake');
  await select(page, 'Sword Dran');
  const result = resultCard(page);
  await expectPreview(page.getByRole('status')).toHaveText([
    '3D preview unavailable for Sword Dran 3-60F',
    '3D preview unavailable for Impact Drake 3-60LR',
  ]);
  await expect(page.getByLabel('Interactive 3D model of Impact Drake 9-60LR')).toBeVisible();
  await expect(result.locator('canvas')).toHaveCount(0);
  await expect(result.getByText('from Sword Dran 3-60F')).toBeVisible();
  await page.unroute(path);
  await page.getByRole('tab', { name: 'Stamina' }).click();
  await expectPreview(result.getByLabel('Interactive 3D model of Sword Dran 9-60LR')).toBeVisible();
});
