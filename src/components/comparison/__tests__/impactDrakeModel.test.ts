/// <reference types="node" />
// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { Box3, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';

describe('Impact Drake model', () => {
  it('ships a self-contained, metre-scale GLB with all three parts on the spin axis', async () => {
    const path = new URL(
      '../../../../public/assets/beyblades/models/impact_drake_9_60LR.glb',
      import.meta.url,
    );
    const bytes = Uint8Array.from(await readFile(path));
    const { scene } = await new GLTFLoader().parseAsync(bytes.buffer, '');
    scene.updateMatrixWorld(true);

    const [blade, ratchet, bit] = ['Blade', 'Ratchet', 'Bit'].map((name) => {
      const part = scene.getObjectByName(name);
      if (!part) {
        throw new Error(`Missing model part: ${name}`);
      }
      return new Box3().setFromObject(part, true);
    });
    const width = blade.getSize(new Vector3()).x * 1000;
    expect(width).toBeGreaterThanOrEqual(49);
    expect(width).toBeLessThanOrEqual(52);
    expect(bit.getCenter(new Vector3()).x).toBeCloseTo(0, 5);
    expect(bit.getCenter(new Vector3()).z).toBeCloseTo(0, 5);
    expect((bit.max.y - bit.min.y) * 1000).toBeCloseTo(28.7, 1);
    expect((ratchet.min.y - bit.min.y) * 1000).toBeCloseTo(11.3, 1);
    expect(blade.max.y).toBeGreaterThan(bit.max.y);
  });
});
