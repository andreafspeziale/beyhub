import { Box3, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { makePrototypeBeyblade } from '../prototypeBeyblade';

describe('makePrototypeBeyblade', () => {
  it('keeps the central badge and projecting tip on the spin axis', () => {
    const model = makePrototypeBeyblade();
    model.rotation.y = 1.2;
    const bounds = new Box3().setFromObject(model);
    const above = new Raycaster(new Vector3(0, 2, 0), new Vector3(0, -1, 0));
    const below = new Raycaster(new Vector3(0, -2, 0), new Vector3(0, 1, 0));
    const badge = above.intersectObject(model)[0]?.point;
    const tip = below.intersectObject(model)[0]?.point;

    expect(badge?.y).toBeCloseTo(bounds.max.y);
    expect(tip?.y).toBeCloseTo(bounds.min.y);
    expect(bounds.getSize(new Vector3()).x).toBeGreaterThan(2.5);
  });
});
