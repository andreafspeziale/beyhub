import { readFile } from 'node:fs/promises';
import { DoubleSide, Ray, Uint8BufferAttribute, Vector3 } from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshBVH } from 'three-mesh-bvh';
import { decal, zinc } from './assembly.mjs';

// Bake contact darkening once, so the small viewer needs neither SSAO nor shadow maps.
function occlusion(model) {
  model.updateMatrixWorld();
  const surfaces = [];
  model.traverse((mesh) => {
    if (mesh.isMesh) surfaces.push(mesh.geometry.clone().deleteAttribute('uv').applyMatrix4(mesh.matrixWorld));
  });
  const bvh = new MeshBVH(mergeGeometries(surfaces));
  const samples = 96;
  const directions = Array.from({ length: samples }, (_, i) =>
    new Vector3().setFromSphericalCoords(1, Math.acos(1 - (2 * i + 1) / samples), i * Math.PI * (3 - Math.sqrt(5))),
  );
  const ray = new Ray(), n = new Vector3();
  model.traverse(({ geometry, material, matrixWorld }) => {
    if (!geometry || geometry.attributes.color) return;
    const { position, normal } = geometry.attributes;
    const colors = new Uint8Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      n.fromBufferAttribute(normal, i).transformDirection(matrixWorld);
      ray.origin.fromBufferAttribute(position, i).applyMatrix4(matrixWorld).addScaledVector(n, 0.05);
      let blocked = 0;
      for (const direction of directions) {
        const weight = n.dot(direction);
        if (weight <= 0) continue;
        ray.direction.copy(direction);
        const hit = bvh.raycastFirst(ray, DoubleSide, 0.01, 5);
        if (hit) blocked += weight * (1 - hit.distance / 5);
      }
      const light = Math.max(0.09, 1 - 4 * blocked / samples);
      colors.fill(Math.round(255 * light ** (material.transmission ? 0.84 : 1.45)), 3 * i, 3 * i + 3);
    }
    geometry.setAttribute('color', new Uint8BufferAttribute(colors, 3, true));
  });
}

export async function bake(model, slug) {
  occlusion(model);
  model.scale.setScalar(0.001); // mm to glTF metres
  globalThis.FileReader = class {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer();
      this.onloadend();
    }
  };
  // Pass the original PNG bytes straight through, without a DOM canvas or re-encoding.
  const exporter = new GLTFExporter();
  exporter.register((writer) => ({
    async writeMaterialAsync(material, def) {
      if (material !== zinc && material !== decal) return;
      const name = material === zinc ? 'cast-zinc.png' : `chips/${slug}.png`;
      const png = await readFile(new URL(name, import.meta.url));
      const bufferView = await writer.processBufferViewImage(new Blob([png]));
      const { json } = writer;
      const source = (json.images ??= []).push({ mimeType: 'image/png', bufferView }) - 1;
      const index = (json.textures ??= []).push({ source }) - 1;
      if (material === zinc) def.normalTexture = { index, scale: 0.21 };
      else def.pbrMetallicRoughness.baseColorTexture = { index };
    },
  }));
  return exporter.parseAsync(model, { binary: true });
}
