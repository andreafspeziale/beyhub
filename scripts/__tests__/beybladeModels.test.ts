import { readFile } from 'node:fs/promises';
import { Box3, type Group, Mesh, MeshPhysicalMaterial, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { assembleBeyblade } from '../../src/components/preview/assembleBeyblade';
import { readCatalogue } from '../catalogue';

const catalogue = readCatalogue();
const models = new Map<string, Group>();
// Source: https://kyoganken.sakura.ne.jp/beyx/weight1.htm
// Blade clearance (circular gauge, not exact diameter), total and exposed bit length in mm.
const dimensions: Record<string, [number, number, number]> = {
  impact_drake_9_60LR: [51, 28.7, 11.3],
  // The Japanese Wyvern Hover blade and Needle bit are proxies for the Hasbro release.
  hover_wyvern_3_85N: [49, 29.4, 12.3],
  sword_dran_3_60F: [48.5, 29.7, 12.3],
  shinobi_shadow_1_80MN: [48.5, 29.7, 12.4],
  arrow_wizard_4_80B: [48, 29.8, 12.4],
  helm_knight_3_80N: [48, 29.4, 12.3],
  crest_leon_7_60GN: [49, 29.4, 12],
  claw_leon_5_60P: [49, 29.8, 12.4],
};

// Node checks geometry; the browser suite checks actual image decoding and rendering.
const loader = new GLTFLoader().register(() => ({
  name: 'node-geometry-test',
  loadTexture: async () => new Texture(),
}));
it('retains every model with independent measurements', () => {
  const ids = catalogue.filter((entry) => entry.model).map((entry) => entry.id);
  expect(ids).toEqual(expect.arrayContaining(Object.keys(dimensions)));
});

for (const entry of catalogue) {
  if (!entry.recipe) {
    continue;
  }
  const { id } = entry;
  const bytes = Uint8Array.from(await readFile(entry.recipe.output));
  const { scene } = await loader.parseAsync(bytes.buffer, '');
  scene.updateMatrixWorld(true);
  models.set(id, scene);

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

  describe(entry.name, () => {
    it('uses the right assembly, clearance class and bit dimensions', () => {
      expect(scene.children[0].name).toBe(entry.name.replaceAll(' ', '_'));
      const blade = bounds('Blade'),
        ratchet = bounds('Ratchet'),
        bit = bounds('Bit');
      const spindle = bounds(
        entry.bitName === 'LR' ? 'Low_Rush_spindle' : `${entry.bitName}_spindle`,
      ).getCenter(new Vector3());
      expect(spindle.x).toBeCloseTo(0, 7);
      expect(spindle.z).toBeCloseTo(0, 7);
      if (Object.hasOwn(dimensions, id)) {
        const [diameter, length, exposed] = dimensions[id];
        const size = blade.getSize(new Vector3());
        // An odd number of contacts can have a smaller axis-aligned span than its clearance.
        const span = Math.max(size.x, size.z) * 1000;
        expect(span).toBeGreaterThan(diameter - 2);
        expect(span).toBeLessThan(diameter + 1);
        expect((bit.max.y - bit.min.y) * 1000).toBeCloseTo(length, 1);
        expect((ratchet.min.y - bit.min.y) * 1000).toBeCloseTo(exposed, 1);
      }
      expect(blade.min.y).toBeLessThan(ratchet.max.y);
      expect(blade.max.y).toBeGreaterThan(bit.max.y);
      expect(bounds('Gear_chip').max.y).toBeGreaterThan(bit.max.y);
    });

    it('keeps the wall thickness of translucent parts at millimetre scale', () => {
      const walls: number[] = [];
      scene.traverse((object) => {
        if (object instanceof Mesh && object.material instanceof MeshPhysicalMaterial) {
          const { transmission, thickness } = object.material;
          if (transmission > 0) {
            walls.push(thickness * object.getWorldScale(new Vector3()).x * 1000);
          }
        }
      });
      expect(walls.length).toBeGreaterThan(0);
      for (const mm of walls) {
        expect(mm).toBeCloseTo(0.7, 2);
      }
    });

    it('alternates gear teeth and roots at the expected pitch', () => {
      const count = entry.bitName === 'LR' ? 10 : 12;
      const y = bounds('Ratchet').min.y - 0.004;
      const ray = new Raycaster();
      for (let i = 0; i < 2 * count; i++) {
        const angle = (i * Math.PI) / count;
        ray.ray.origin.set(0.02 * Math.sin(angle), y, 0.02 * Math.cos(angle));
        ray.ray.direction.set(-Math.sin(angle), 0, -Math.cos(angle));
        const [hit] = ray.intersectObject(part('Bit'));
        expect(hit).toBeDefined();
        expect(hit.distance < 0.016).toBe(i % 2 === 1);
      }
    });

    if (id === 'impact_drake_9_60LR') {
      it('preserves the four contact faces and open windows and three grips', () => {
        expect(
          part('Blade').children.filter((p) => p.name.startsWith('Swept_contact')),
        ).toHaveLength(4);
        expect(part('Blade').children.filter((p) => p.name.startsWith('Ribbed_grip'))).toHaveLength(
          3,
        );
        const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
        for (let i = 0; i < 4; i++) {
          ray.ray.origin
            .set(0.006, 0.03, 0.0182)
            .applyAxisAngle(new Vector3(0, 1, 0), (i * Math.PI) / 2);
          const hits = ray.intersectObject(part('Blade'));
          expect(hits.length).toBeGreaterThan(0);
          expect(hits[0].object.name).not.toMatch(/scroll|contact/);
        }
      });
    }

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
          const norm = new Vector3().fromBufferAttribute(normal, i).length();
          if (!Number.isFinite(norm) || Math.abs(norm - 1) > 0.001) {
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
}

function model(id: string) {
  const scene = models.get(id);
  if (!scene) {
    throw new Error(`Missing test model: ${id}`);
  }
  return scene;
}

it('mounts the chosen parts without changing the donors or the exposed bit length', () => {
  const drake = model('impact_drake_9_60LR');
  const dran = model('sword_dran_3_60F');
  const leon = model('crest_leon_7_60GN');
  const mixed = assembleBeyblade(dran, leon, drake);
  mixed.updateMatrixWorld(true);
  const [blade, ratchet, bit] = mixed.children;
  expect(mixed.children.map((part) => part.name)).toEqual(['Blade', 'Ratchet', 'Bit']);
  expect(blade.getObjectByName('Gear_chip')).toBeDefined();
  expect(blade.children.map((part) => part.name)).toEqual(
    dran.getObjectByName('Blade')?.children.map((part) => part.name),
  );
  expect(ratchet.getObjectByName('7-60_crown')).toBeDefined();
  expect(ratchet.rotation.y).toBeCloseTo(Math.PI / 7);
  expect(bit.getObjectByName('Low_Rush_spindle')).toBeDefined();
  expect(drake.getObjectByName('Bit')?.position.y).toBe(0);
  const seat = new Box3().setFromObject(ratchet, true).min.y;
  expect((seat - new Box3().setFromObject(bit, true).min.y) * 1000).toBeCloseTo(11.3, 2);
});

it('seats a tall donor bit under a short ratchet without piercing a recessed chip', () => {
  const shadow = model('shinobi_shadow_1_80MN');
  const dran = model('sword_dran_3_60F');
  const mixed = assembleBeyblade(shadow, dran, shadow);
  mixed.updateMatrixWorld(true);
  const chip = mixed.getObjectByName('Gear_chip');
  if (!chip) {
    throw new Error('Missing chip');
  }
  const bit = new Box3().setFromObject(mixed.children[2], true);
  const socket = new Box3().setFromObject(mixed.children[1], true);
  expect((socket.min.y - bit.min.y) * 1000).toBeCloseTo(12.4, 2);
  expect(bit.max.y).toBeLessThan(new Box3().setFromObject(chip, true).min.y);
  expect(shadow.getObjectByName('MN_spindle')?.scale.y).toBe(1);
});
