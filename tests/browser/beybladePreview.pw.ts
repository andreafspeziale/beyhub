import { expect, type Locator, type Page, test } from '@playwright/test';
import { boundsOf, holdNextRequest, select } from './helpers';

const canvasLabel = 'Interactive 3D model of Impact Drake 9-60LR';
const modelPath = '**/assets/beyblades/models/impact_drake_9_60LR.glb';
const viewerPath = '**/mountBeybladePreview.ts*';

const shot = (canvas: Locator) =>
  canvas.screenshot({ style: 'canvas { box-shadow: none !important; }' });

async function open(page: Page) {
  await page.goto('/compare');
  await select(page, 'Impact Drake');
  const canvas = page.getByLabel(canvasLabel).first();
  await expect(canvas).toBeVisible();
  await expect
    .poll(() => canvas.evaluate((el) => (el as HTMLCanvasElement).width))
    .toBeGreaterThan(300);
  return canvas;
}

test('search warms the viewer and hands one matching download to the card without shifting it', async ({
  page,
}) => {
  const models: string[] = [];
  page.on('request', (request) => {
    if (request.url().endsWith('.glb')) {
      models.push(request.url());
    }
  });
  const download = await holdNextRequest(page, modelPath);
  await page.goto('/compare');
  await expect(page.getByRole('button', { name: 'Type a Beyblade' })).toBeVisible();
  const viewer = page.waitForRequest(viewerPath);
  await page.keyboard.press('Control+k');
  await viewer;
  const query = page.getByRole('combobox');
  await query.fill('Leon');
  await expect(page.getByRole('option')).toHaveCount(2);
  expect(models).toEqual([]);
  await query.fill('Impact Drake');
  const route = await download.pending;
  await expect(page.locator('canvas')).toHaveCount(0);
  await query.press('Enter');
  const stage = page.locator('.beyblade-preview-stage');
  await expect(stage).toBeVisible();
  await expect(stage.locator('img, button')).toHaveCount(0);
  await expect(stage.locator('canvas')).toBeHidden();
  const bounds = await stage.boundingBox();

  await route.continue();
  await expect(stage.locator('canvas')).toBeVisible();
  await expect(stage.getByRole('button')).toHaveCount(2);
  expect(await stage.boundingBox()).toEqual(bounds);
  expect(models).toEqual([route.request().url()]);
});

test('closing search cancels an unselected model', async ({ page }) => {
  const download = await holdNextRequest(page, modelPath);
  await page.goto('/compare');
  await page.getByRole('button', { name: 'Type a Beyblade' }).click();
  await page.getByRole('combobox').fill('Impact Drake');
  const route = await download.pending;
  const cancelled = page.waitForEvent('requestfailed', (r) => r === route.request());
  await page.keyboard.press('Escape');
  await cancelled;
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('loads on demand, respects reduced motion, orbits and resets', async ({ page }) => {
  test.slow(!!process.env.CI, 'Software WebGL screenshots can consume the full CI timeout.');
  const errors: string[] = [];
  const models: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
    }
  });
  page.on('request', (r) => {
    if (r.url().endsWith('.glb')) {
      models.push(r.url());
    }
  });
  await page.goto('/compare');
  expect(models).toHaveLength(0);
  await select(page, 'Impact Drake');
  const canvas = page.getByLabel(canvasLabel);
  await expect(canvas).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start rotation' })).toBeVisible();
  await expect
    .poll(() => canvas.evaluate((el) => (el as HTMLCanvasElement).width))
    .toBeGreaterThan(300);
  await canvas.focus();
  const start = await shot(canvas);
  expect(start.equals(await shot(canvas))).toBe(true);
  const coloured = await page.evaluate(
    async (bytes) => {
      const image = await createImageBitmap(
        new Blob([Uint8Array.from(bytes)], { type: 'image/png' }),
      );
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
      if (!context) {
        throw new Error('Canvas 2D unavailable');
      }
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, image.width, image.height).data;
      let red = 0,
        blue = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] > 100 && pixels[i] > pixels[i + 1] * 2 && pixels[i] > pixels[i + 2] * 2) {
          red++;
        }
        if (pixels[i + 2] > 100 && pixels[i + 2] > pixels[i] * 2) {
          blue++;
        }
      }
      image.close();
      return { red, blue };
    },
    [...start],
  );
  expect(coloured.red).toBeGreaterThan(500);
  expect(coloured.blue).toBeGreaterThan(200);
  expect(models.length).toBeGreaterThan(0);
  // Decode the GLB's actual image buffer views, not stand-in test textures.
  const pixels = await page.evaluate(async () => {
    const response = await fetch('/assets/beyblades/models/impact_drake_9_60LR.glb');
    const buffer = await response.arrayBuffer();
    const length = new DataView(buffer).getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
    const sizes = [];
    for (const im of json.images) {
      const view = json.bufferViews[im.bufferView];
      const blob = new Blob([
        buffer.slice(
          28 + length + view.byteOffset,
          28 + length + view.byteOffset + view.byteLength,
        ),
      ]);
      const bitmap = await createImageBitmap(blob);
      sizes.push([bitmap.width, bitmap.height]);
      bitmap.close();
    }
    return sizes;
  });
  expect(pixels).toContainEqual([512, 512]);
  expect(pixels).toContainEqual([128, 128]);

  const box = await boundsOf(canvas);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 75, box.y + box.height / 2 - 35, { steps: 8 });
  await page.mouse.up();
  expect(start.equals(await shot(canvas))).toBe(false);
  await page.getByRole('button', { name: 'Reset 3D view' }).click();
  await canvas.focus();
  expect(start.equals(await shot(canvas))).toBe(true);
  await canvas.press('ArrowRight');
  expect(start.equals(await shot(canvas))).toBe(false);
  await page.getByRole('button', { name: 'Start rotation' }).click();
  await expect(page.getByRole('button', { name: 'Pause rotation' })).toBeVisible();
  const rotating = await shot(canvas);
  expect(rotating.equals(await shot(canvas))).toBe(false);
  await page.getByRole('button', { name: 'Pause rotation' }).click();
  const stopped = await shot(canvas);
  expect(stopped.equals(await shot(canvas))).toBe(true);
  await page.getByRole('button', { name: 'Reset 3D view' }).click();
  await page.keyboard.press('Control+d');
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await select(page, 'Sword Dran');
  await expect(page.getByLabel('Interactive 3D model of Sword Dran 3-60F')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(2);
  const stages = page.locator('.beyblade-preview-stage');
  await stages.last().getByRole('button', { name: 'Start rotation' }).click();
  await expect(stages.last().getByRole('button', { name: 'Pause rotation' })).toBeVisible();
  await expect(stages.first().getByRole('button', { name: 'Start rotation' })).toBeVisible();
  await page.getByRole('button', { name: 'Remove Sword Dran 3-60F' }).click();
  await expect(canvas).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);
  expect(errors).toEqual([]);
});

for (const [left, right] of [
  ['Hover Wyvern 3-85N', 'Shinobi Shadow 1-80MN'],
  ['Arrow Wizard 4-80B', 'Helm Knight 3-80N'],
  ['Crest Leon 7-60GN', 'Claw Leon 5-60P'],
]) {
  test(`renders ${left} and ${right} independently`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text());
      }
    });
    await page.goto('/compare');
    await select(page, left);
    await select(page, right);
    const first = page.getByLabel(`Interactive 3D model of ${left}`);
    const second = page.getByLabel(`Interactive 3D model of ${right}`);
    await expect(first).toBeVisible();
    await expect(second).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start rotation' })).toHaveCount(2);
    const a = await shot(first),
      b = await shot(second);
    expect(a.equals(b)).toBe(false);
    await first.press('ArrowRight');
    expect(a.equals(await shot(first))).toBe(false);
    expect(b.equals(await shot(second))).toBe(true);
    await second.press('ArrowLeft');
    expect(b.equals(await shot(second))).toBe(false);
    expect(errors).toEqual([]);
  });
}

test('losing mouse capture mid-drag does not turn subsequent hover into rotation', async ({
  page,
}) => {
  const canvas = await open(page);
  const { x, y, width, height } = await boundsOf(canvas);
  const cx = x + width / 2;
  const cy = y + height / 2;
  const initial = await shot(canvas);

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  // Simulate losing capture and releasing outside the document, not just outside the canvas.
  await canvas.evaluate((el: HTMLCanvasElement) => {
    el.addEventListener('pointermove', (event) => el.releasePointerCapture(event.pointerId), {
      once: true,
    });
    window.addEventListener('pointerup', (event) => event.stopPropagation(), {
      capture: true,
      once: true,
    });
  });
  await page.mouse.move(cx - 60, cy - 30);
  await page.mouse.move(x - 10, y - 10);
  await page.mouse.up();
  const released = await shot(canvas);
  expect(released.equals(initial)).toBe(false);

  await page.mouse.move(cx, cy);
  await page.mouse.move(cx + 50, cy + 30);
  expect(released.equals(await shot(canvas))).toBe(true);

  await page.mouse.down();
  await page.mouse.move(cx, cy);
  await page.mouse.up();
  expect(released.equals(await shot(canvas))).toBe(false);
});

test('autoplays, pauses, honours live motion preferences and remounts cleanly', async ({
  page,
}) => {
  test.slow(!!process.env.CI, 'Software WebGL screenshots can consume the full CI timeout.');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.text().includes('Too many active WebGL contexts')) {
      errors.push(m.text());
    }
  });
  const canvas = await open(page);
  const pause = page.getByRole('button', { name: 'Pause rotation' });
  const play = page.getByRole('button', { name: 'Start rotation' });
  await expect(pause).toBeVisible();
  const moving = await shot(canvas);
  expect(moving.equals(await shot(canvas))).toBe(false);
  await expect(page.getByRole('button', { name: 'Enlarge 3D view' })).toHaveCount(0);
  await expect(page.locator('.beyblade-preview-stage')).not.toContainText('3D');
  const controls = page.getByRole('group', { name: '3D view controls' });
  await expect(controls.getByRole('button')).toHaveCount(2);
  await expect(controls).toHaveText('');
  await expect(pause).toHaveCSS('cursor', 'pointer');
  await expect(controls.getByRole('button', { name: 'Reset 3D view' })).toHaveCSS(
    'cursor',
    'pointer',
  );
  await pause.click();
  await expect(play).toHaveCSS('cursor', 'pointer');
  const still = await shot(canvas);
  expect(still.equals(await shot(canvas))).toBe(true);
  await play.click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(play).toBeVisible();
  const reduced = await shot(canvas);
  expect(reduced.equals(await shot(canvas))).toBe(true);
  // Opting back into motion must not undo an explicit pause.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(play).toBeVisible();
  await play.click();
  await page.getByRole('button', { name: 'Reset 3D view' }).click();
  await expect(play).toBeVisible();
  const reset = await shot(canvas);
  expect(reset.equals(await shot(canvas))).toBe(true);
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Remove Impact Drake 9-60LR' }).click();
    await expect(page.locator('canvas')).toHaveCount(0);
    await select(page, 'Impact Drake');
    await expect(canvas).toBeVisible();
    await expect(pause).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test.describe('mobile viewer', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });

  test('a touch drag orbits the model', async ({ page }) => {
    const canvas = await open(page);
    const initial = await shot(canvas);
    const box = await boundsOf(canvas);
    const cdp = await page.context().newCDPSession(page);
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + 65, y: y - 35 }],
    });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expect(initial.equals(await shot(canvas))).toBe(false);
  });

  test('the lower-right controls start and reset rotation on tap', async ({ page }) => {
    const canvas = await open(page);
    const controls = page.getByRole('group', { name: '3D view controls' });
    const bounds = await boundsOf(controls);
    const surface = await boundsOf(canvas);
    expect(bounds.x).toBeGreaterThan(surface.x + surface.width / 2);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(surface.x + surface.width);
    expect(bounds.y).toBeGreaterThanOrEqual(surface.y + surface.height);
    const play = controls.getByRole('button', { name: 'Start rotation' });
    await play.tap();
    await expect(controls.getByRole('button', { name: 'Pause rotation' })).toBeVisible();
    await controls.getByRole('button', { name: 'Reset 3D view' }).tap();
    await expect(play).toBeVisible();
  });
});

test('Data Saver waits for selection, then requests the model even while the viewer is pending', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
  });
  const viewer = await holdNextRequest(page, viewerPath);
  const requests: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('.glb') || r.url().includes('mountBeybladePreview')) {
      requests.push(r.url());
    }
  });
  await page.route(modelPath, (route) => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.goto('/compare');
  await page.getByRole('button', { name: 'Type a Beyblade' }).click();
  const query = page.getByRole('combobox');
  await query.fill('Impact Drake');
  await expect(page.getByRole('option')).toHaveCount(1);
  expect(requests).toEqual([]);
  const model = page.waitForResponse(modelPath);
  await query.press('Enter');
  const [route, response] = await Promise.all([viewer.pending, model]);
  expect(response.status()).toBe(503);
  await route.continue();
  await expect(page.getByRole('status')).toHaveText(
    '3D preview unavailable for Impact Drake 9-60LR',
  );
  await expect(page.locator('main canvas, main img')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('keeps the card usable on WebGL context loss', async ({ page }) => {
  const fallback = page.getByRole('status');
  const canvas = await open(page);
  const stage = await boundsOf(page.locator('.beyblade-preview-stage'));
  await canvas.evaluate((el) => {
    const ext = (el as HTMLCanvasElement).getContext('webgl2')?.getExtension('WEBGL_lose_context');
    if (!ext) {
      throw new Error('WEBGL_lose_context unavailable');
    }
    ext.loseContext();
  });
  await expect(fallback).toHaveText('3D preview unavailable for Impact Drake 9-60LR');
  expect(await boundsOf(fallback)).toEqual(stage);
  await expect(page.locator('main canvas, main img')).toHaveCount(0);
  await expect(page.getByRole('group', { name: '3D view controls' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Details' }).click();
  await expect(page.getByText('Burst')).toBeVisible();
});

test('does not render continuously when still or when scrolled out of view', async ({ page }) => {
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      const canvas = this.canvas as HTMLCanvasElement;
      canvas.dataset.draws = String(Number(canvas.dataset.draws || 0) + 1);
      return original.apply(this, args);
    };
  });
  const canvas = await open(page);
  const stage = page.locator('.beyblade-preview-stage');
  const calls = () => canvas.getAttribute('data-draws');
  // Count actual frames: software WebGL can take longer than a fixed sleep to draw once.
  const callsAfterFrames = (count: number) =>
    canvas.evaluate(async (el, frames) => {
      for (let i = 0; i < frames; i++) {
        await new Promise<number>(requestAnimationFrame);
      }
      return el.getAttribute('data-draws');
    }, count);
  await expect(stage).toBeInViewport();
  await expect.poll(calls).not.toBeNull();
  const still = await callsAfterFrames(2);
  expect(await callsAfterFrames(10)).toBe(still);
  await page.getByRole('button', { name: 'Start rotation' }).click();
  await expect.poll(calls).not.toBe(still);
  await page.addStyleTag({ content: 'body::after {content:"";display:block;height:2000px}' });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(stage).not.toBeInViewport();
  const hidden = await callsAfterFrames(2);
  expect(await callsAfterFrames(10)).toBe(hidden);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(calls).not.toBe(hidden);
});
