import {
  CircleGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { tau } from './geometry.mjs';

export function assembly() {
  const model = new Group();
  const [blade, ratchet, bit] = ['Blade', 'Ratchet', 'Bit'].map((name) => {
    const part = new Group();
    part.name = name;
    model.add(part);
    return part;
  });
  return { model, blade, ratchet, bit };
}

export function finish(name, color, metalness, roughness, clearcoat = 0) {
  const props = { name, color, metalness, roughness };
  return clearcoat
    ? new MeshPhysicalMaterial({ ...props, clearcoat, clearcoatRoughness: 0.18 })
    : new MeshStandardMaterial(props);
}

export function resin(name, color, transmission = 0.22) {
  const material = finish(name, color, 0.12, 0.21, 0.48);
  material.transmission = transmission;
  // Local millimetres: glTF applies the model's metre conversion to thickness too.
  material.thickness = 0.7;
  material.ior = 1.49;
  return material;
}

export const zinc = finish('Die-cast zinc', 0xc8c9cb, 0.95, 0.38);
export const steel = finish('Nickel fasteners', 0xc4c8cd, 0.92, 0.21);
export const recess = finish('Recesses', 0x070e22, 0.16, 0.38);
export const decal = finish('Printed chip', 0xf0f0f0, 0, 0.51, 0.06);
decal.specularIntensity = 0.25;

export function mount(part, name, material, pieces, count = 1, offset = 0) {
  let geometry = mergeGeometries(pieces);
  if (material === zinc) {
    geometry = geometry.toNonIndexed();
    const { position: p, normal: n } = geometry.attributes;
    const uv = [];
    // Box-projected micrograin keeps the vertical contacts from stretching the normal map.
    for (let i = 0; i < p.count; i += 3) {
      const normal = [0, 1, 2].map((axis) =>
        Math.abs(n.getComponent(i, axis) + n.getComponent(i + 1, axis) + n.getComponent(i + 2, axis)),
      );
      const axis = normal.indexOf(Math.max(...normal));
      for (let j = i; j < i + 3; j++) {
        uv.push(p.getComponent(j, (axis + 1) % 3) / 3.7, p.getComponent(j, (axis + 2) % 3) / 3.7);
      }
    }
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geometry = mergeVertices(geometry);
  }
  for (let i = 0; i < count; i++) {
    const mesh = new Mesh(geometry, material);
    mesh.name = count === 1 ? name : `${name} ${i + 1}`;
    mesh.rotation.y = offset + i * tau / count;
    part.add(mesh);
  }
}

export function printChip(blade, radius, y, angle = 0) {
  const print = new CircleGeometry(radius, 96).rotateX(-Math.PI / 2).translate(0, y, 0);
  const uv = print.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  mount(blade, 'Gear chip', decal, [print], 1, angle);
}
