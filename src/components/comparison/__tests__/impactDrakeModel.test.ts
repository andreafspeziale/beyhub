/// <reference types="node" />
// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { Box3, Mesh, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { beforeAll, describe, expect, it } from 'vitest';

const bytes = Uint8Array.from(
  await readFile(
    new URL('../../../../public/assets/beyblades/models/impact_drake_9_60LR.glb', import.meta.url),
  ),
);
// Node checks geometry; the browser suite checks actual image decoding and rendering.
const loader = new GLTFLoader().register(() => ({
  name: 'node-geometry-test',
  loadTexture: async () => new Texture(),
}));
const { scene } = await loader.parseAsync(bytes.buffer, '');
beforeAll(() => scene.updateMatrixWorld(true));

function part(name: string) {
  const object = scene.getObjectByName(name);
  if (!object) {
    throw new Error(`Missing model part: ${name}`);
  }
  return object;
}
function bounds(name: string) {
  return new Box3().setFromObject(part(name), true);
}

describe('Impact Drake model', () => {
  it('uses metres, a centred spindle and the measured Low Rush stack', () => {
    const blade = bounds('Blade'),
      ratchet = bounds('Ratchet'),
      bit = bounds('Bit');
    const width = blade.getSize(new Vector3()).x * 1000;
    expect(width).toBeGreaterThanOrEqual(50);
    expect(width).toBeLessThanOrEqual(52);
    const spindle = bounds('Low_Rush_spindle').getCenter(new Vector3());
    expect(spindle.x).toBeCloseTo(0, 7);
    expect(spindle.z).toBeCloseTo(0, 7);
    expect((bit.max.y - bit.min.y) * 1000).toBeCloseTo(28.7, 1);
    expect((ratchet.min.y - bit.min.y) * 1000).toBeCloseTo(11.3, 1);
    expect(blade.min.y).toBeLessThan(ratchet.max.y);
    expect(blade.max.y).toBeGreaterThan(bit.max.y);
  });

  it('preserves the four contact faces and open windows, three grips and ten gear teeth', () => {
    expect(part('Blade').children.filter((p) => p.name.startsWith('Swept_contact'))).toHaveLength(
      4,
    );
    expect(part('Blade').children.filter((p) => p.name.startsWith('Ribbed_grip'))).toHaveLength(3);
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    for (let i = 0; i < 4; i++) {
      ray.ray.origin
        .set(0.006, 0.03, 0.0182)
        .applyAxisAngle(new Vector3(0, 1, 0), (i * Math.PI) / 2);
      const hits = ray.intersectObject(part('Blade'));
      expect(hits.length).toBeGreaterThan(0);
      expect(hits[0].object.name).not.toMatch(/scroll|contact/);
    }
    const teeth = part('Ten_Low_Rush_teeth');
    ray.ray.direction.set(0, 0, -1);
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) * Math.PI) / 5;
      ray.ray.origin.set(0.02 * Math.sin(a), -0.015, 0.02 * Math.cos(a));
      ray.ray.direction.set(-Math.sin(a), 0, -Math.cos(a));
      expect(ray.intersectObject(teeth)[0]?.distance).toBeLessThan(0.016);
    }
  });

  it('has finite, unit-length normals, valid indices and baked contact shading', () => {
    let triangles = 0;
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) {
        return;
      }
      const { position, normal, color } = object.geometry.attributes;
      const index = object.geometry.index;
      expect(index).not.toBeNull();
      expect(color.count).toBe(position.count);
      expect(normal.count).toBe(position.count);
      let invalid = 0;
      for (let i = 0; i < position.count; i++) {
        if (![position.getX(i), position.getY(i), position.getZ(i)].every(Number.isFinite)) {
          invalid++;
        }
        if (Math.abs(new Vector3().fromBufferAttribute(normal, i).length() - 1) > 0.001) {
          invalid++;
        }
      }
      expect(invalid, object.name).toBe(0);
      if (index) {
        expect(Math.max(...index.array)).toBeLessThan(position.count);
        triangles += index.count / 3;
      }
    });
    expect(triangles).toBeLessThan(100_000);
    expect(bytes.byteLength).toBeLessThan(1_500_000);
  });

  it('embeds both PNGs and never requests external buffers or textures', () => {
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(0, true)).toBe(0x46546c67);
    const length = view.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)));
    expect(json.buffers).toHaveLength(1);
    expect(json.buffers[0].uri).toBeUndefined();
    expect(json.images).toHaveLength(2);
    for (const image of json.images) {
      expect(image.uri).toBeUndefined();
      expect(image.mimeType).toBe('image/png');
      const start = 28 + length + json.bufferViews[image.bufferView].byteOffset;
      expect([...bytes.subarray(start, start + 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    }
    expect(json.materials.some((m: { normalTexture?: object }) => m.normalTexture)).toBe(true);
  });
});
