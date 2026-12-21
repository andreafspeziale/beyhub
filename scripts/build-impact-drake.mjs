import { mkdir, writeFile } from 'node:fs/promises';
import {
  CircleGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { bake } from './impact-drake/bake.mjs';
import { fluted, lathe, loft, plate, tau } from './impact-drake/geometry.mjs';

const drake = new Group();
drake.name = 'Impact Drake 9-60LR';
const [blade, ratchet, bit] = ['Blade', 'Ratchet', 'Bit'].map((name) => {
  const part = new Group();
  part.name = name;
  drake.add(part);
  return part;
});

function finish(name, color, metalness, roughness, clearcoat = 0) {
  const props = { name, color, metalness, roughness };
  return clearcoat
    ? new MeshPhysicalMaterial({ ...props, clearcoat, clearcoatRoughness: 0.18 })
    : new MeshStandardMaterial(props);
}
const zinc = finish('Die-cast zinc', 0xc9ccd0, 0.98, 0.31);
const steel = finish('Nickel fasteners', 0xc4c8cd, 0.92, 0.21);
const rubber = finish('Vermilion rubber', 0xdf2112, 0, 0.47);
const blue = finish('Clear blue chassis', 0x0962b5, 0.28, 0.24, 0.42);
const cobalt = finish('Cobalt moulding', 0x062c70, 0.15, 0.26, 0.45);
const indigo = finish('Indigo resin', 0x1a258d, 0.12, 0.21, 0.54);
indigo.transmission = 0.28;
indigo.thickness = 0.0007;
indigo.ior = 1.49;
const smoke = finish('Smoke insert', 0x262d3e, 0.37, 0.24, 0.24);
const navy = finish('Low Rush nylon', 0x252353, 0.17, 0.29, 0.26);
const recess = finish('Recesses', 0x070e22, 0.16, 0.38);
const decal = finish('Printed chip', 0xf0f0f0, 0, 0.51, 0.06);
decal.specularIntensity = 0.25;

function mount(part, name, material, pieces, count = 1, offset = 0) {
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

// The inner scroll and the long, falling hook follow different ridges. The air
// between them is the through-window, with the rubber visible below the lip.
const scroll = [
  [[-10.6,10.6,6.7], [-12.8,11.65,7.7], [-14.5,14.15,6.2], [-14.32,14.3,3.4]],
  [[-8.6,12.25,7.15], [-10.9,13.85,8.4], [-12.2,16.4,6.1], [-12.3,16.4,3.45]],
  [[-5.4,13.96,7.2], [-8.15,15.48,8.8], [-9.4,18.65,5.87], [-9.7,18.65,3.6]],
  [[-2.45,14.74,6.97], [-5,16.15,8.23], [-5.1,18.83,6.21], [-6.1,19.65,4.4]],
  [[0.2,15,6.5], [-1.2,16.33,7.36], [0.15,17.47,6.12], [-0.2,17.55,2.25]],
  [[2.9,14.72,6.55], [2.1,15.99,7.12], [2.6,16.91,6.24], [2.8,17.15,0.42]],
  [[6.5,13.53,6.82], [6.6,14.82,7.61], [7.2,15.64,6.37], [7.1,16.05,0.22]],
  [[8.9,12.02,6.72], [9.8,13.44,7.73], [11.74,14.65,6.46], [11.75,14.91,0.55]],
];
const browSections = Array.from({ length: 4 }, (_, i) => scroll.map((section) =>
  section.map(([x,z,h]) => [[x,z,h],[z,-x,h],[-x,-z,h],[-z,x,h]][i]),
)).flat();
const brow = loft(browSections.map(([inside, crest, edge, lip]) => [
  [inside[0] * 1.02, inside[1] * 1.02, 1.7], inside, crest, edge, lip,
  [lip[0] * 0.9, lip[1] * 0.9, 0.18],
]), [0.12, 0.24, 0.49, 0.28, 0.17, 0.2], 6, true);

// Each station runs from the vent over the spine to the outer contact and back under it.
const hook = [
  [[-10,13.3,6.3], [-10.3,14.5,7.3], [-10.6,16.1,5.65], [-10.4,16.05,4.3]],
  [[-6.7,14.96,7.1], [-7.35,16.68,8.18], [-8.3,19.35,5.5], [-8.45,19.36,3.98]],
  [[-3.6,15.48,7.15], [-4.1,18.21,8.37], [-5.2,20.86,5.86], [-5.3,20.92,4.8]],
  [[-0.6,16.81,6.76], [-1.9,19.54,8.84], [-3.25,21.46,6.37], [-3.35,21.4,5.65]],
  [[1.52,18.45,6.25], [0.35,20.88,9.18], [-1.6,22.58,5.4], [-1.76,22.42,3.52]],
  [[3.72,19.72,6.72], [3.35,21.85,9.52], [2.08,24.18,3.92], [1.93,23.94,2.65]],
  [[5.43,19.82,6.99], [5.56,21.83,9.33], [5.06,24.86,3.35], [5.05,24.66,2.25]],
  [[7.31,18.87,6.71], [7.26,21.23,8.96], [6.63,24.53,3.22], [6.46,24.35,2.11]],
  [[9.81,16.96,6.2], [10.4,19.59,8.22], [9.52,22.57,3.39], [9.35,22.21,1.15]],
  [[12.12,14.78,6.25], [13.1,17.6,7.64], [12.58,20.02,3.16], [12.37,19.79,0.24]],
  [[14.39,13.76,6.52], [15.9,15.54,7.14], [16.05,16.98,2.99], [15.88,16.83,0.19]],
  [[17.06,12.98,5.83], [18.68,13.71,5.98], [19.21,14.49,2.75], [19.09,14.27,0.19]],
  [[19.72,11.54,4.83], [20.41,12.34,4.93], [20.9,13.21,2.38], [20.71,13.02,0.2]],
  [[20.46,11.5,4.28], [20.87,11.73,4.14], [21.29,12.39,2.03], [20.95,12.32,0.4]],
  [[20.79,11.85,3.42], [20.96,11.93,3.24], [21.14,12.11,2.11], [20.91,12.08,1.48]],
];
const wing = loft(hook.map(([inside, ridge, outer, base]) => {
  const fall = 1.55 * Math.exp(-(((ridge[0] - 6.7) / 6.6) ** 2));
  const crest = [ridge[0], ridge[1], ridge[2] - 0.35 - fall];
  const contact = [outer[0], outer[1], base[2] + (crest[2] - base[2]) * 0.58];
  const shoulder = crest.map((value, i) => value * 0.46 + contact[i] * 0.54);
  shoulder[2] += 0.26;
  return [
    [inside[0], inside[1], Math.min(inside[2] - 1, base[2] * 0.78)],
    inside, crest, shoulder, contact, base, [base[0] * 0.94, base[1] * 0.94, base[2] - 0.32],
  ];
}), [0.18, 0.27, 0.79, 0.64, 0.33, 0.25, 0.18]);
const barbs = [-12.15, -10.82, -9.32].map((x, i) => {
  const z = 16.9 + i * 1.11;
  return loft([-0.85, 0, 0.72].map((s) => {
    const v = z + 0.74 * s;
    const length = s === 0 ? 0.72 : 0;
    return [[x+s,v-1.9,6.28], [x+s,v-0.52,5.76], [x+s,v+length,4.5-length], [x+s,v-1.5,4.15]];
  }), [0.08, 0.09, 0.11, 0.05], 2);
});
mount(blade, 'Continuous scroll', zinc, [brow]);
mount(blade, 'Swept contact', zinc, [wing, ...barbs], 4);

// The rubber swells into the arch in the casting. Its two small projecting
// corners sit outside the metal, rather than forming a second full ring.
const bumper = [
  [-13.42,14.5,15.43,3.82,0.61], [-12.74,14.2,17.46,3.98,0.35],
  [-10.55,14.7,19.83,4.38,-0.25], [-8.02,15.35,21.54,4.65,-0.81],
  [-6.74,15.93,23.57,5.25,-1.34], [-5.93,16.09,23.24,5.6,-1.36],
  [-3.88,16.29,23.72,6.26,-1.43], [-2.43,16.44,24.34,5.79,-1.47],
  [-1.23,16.58,25.36,4.17,-1.45], [0.28,16.88,25.43,3.27,-1.37],
  [2.5,17.89,25.24,2.83,-1.12], [5.6,18.93,24.22,2.45,-0.91],
  [8.77,18.47,22.42,1.72,-0.61], [10.15,18.91,20.81,1.01,0.12],
];
mount(blade, 'Impact insert', rubber, [
  loft(bumper.map(([x, inner, outer, top, base]) => {
    const mid = (inner + outer) / 2;
    return [
      [x,inner,base], [x,inner,top-0.63], [x,mid,top], [x,outer-0.46,1.43+top*0.12],
      [x,outer,0.96], [x,outer-0.21,base+0.38], [x,outer-1.11,base],
    ];
  }), [0.22, 0.26, 0.32, 0.3, 0.13, 0.23, 0.16], 3),
], 4);

const quarter = [[-13.9,13.5],[-12.7,16.1],[-10.3,18.64],[-6.7,20.46],[-1.4,22.04],
  [3.2,22.16],[6.71,21.48],[10.3,19.85],[15.48,15.75],[19.77,12.52],[19.33,11.62],[15.12,13.51]];
const opening = [[0.26,17.78],[3.24,17.17],[7.14,16.66],[10.23,15.88],[8.37,18.17],
  [6.41,19.47],[4.48,19.85],[2.28,19.24]];
const four = (path) => Array.from({ length: 4 }, (_, n) => path.map(([x, z]) =>
  [[x,z], [z,-x], [-x,-z], [-z,x]][n],
));
const rim = four(quarter).flat();
const vents = four(opening);
mount(blade, 'Vented chassis', blue, [plate(rim, vents, -3.33, -2.31, 0.34, 0.049)]);
mount(blade, 'Upper chassis', cobalt, [
  plate(rim, vents, -2.35, -0.42, 0.27),
  lathe([[0,-5.43],[13.8,-5.43],[15.25,-5.23],[16.65,-4.03],[16.97,-3.52],[16.6,-3.24],[0,-3.24]]),
]);
mount(blade, 'Tail support', cobalt, [
  plate([[14.11,13.72],[19.03,11.73],[18.5,13.35],[14.58,15.43]], [], -1.25, 4.12, 0.23),
], 4);

const fastener = (g) => g.translate(-5.55, 0, 17.7);
mount(blade, 'Screw socket', cobalt, [fastener(lathe([
  [1.25,-3.98],[1.61,-4.21],[2.03,-4.12],[2.34,-3.73],[2.28,-3.49],[1.25,-3.49],[1.25,-3.98],
], 32))], 4);
mount(blade, 'Retaining screw', steel, [fastener(lathe([
  [0.5,-4.28],[0.64,-4.39],[1.07,-4.38],[1.29,-4.24],[1.37,-4.07],[1.35,-3.65],[0.5,-3.65],[0.5,-4.28],
], 24))], 4);
mount(blade, 'Cross-head drive', recess, [fastener(plate(four([[-0.2,0.91],[0.2,0.91],[0.23,0.23]]).flat(), [], -4.4, -3.7, 0.02))], 4);

// Recessed chip well: the three grips overhang the print, not the metal crest.
mount(blade, 'Chip well', cobalt, [lathe([
  [0,-0.5],[15.6,-0.5],[15.58,4.93],[15.27,5.03],[14.71,3.4],[14.14,2.71],
  [13.28,2.51],[12.43,2.9],[11.55,3.93],[11.05,4.93],[10.7,5.06],[9.31,6.49],[0,6.46],
])]);
mount(blade, 'Faceted bezel', blue, [
  fluted(12, [[0,0.28],[0.066,0.28],[0.09,0],[0.14,0],[0.46,0],[0.74,0],[0.88,0],[0.91,0.28]],
    (d) => [[9.18,6.43],[9.51,6.69-d],[11.04-d,5.12-d],[11.04-d,4.76],[10.25,4.36],[9,5.45]],
    [0.06,0.09,0.11,0.06,0.1,0.08]),
  lathe([[9,6.44],[9.61,6.32],[9.57,6.68],[9.37,6.85],[9.11,6.85],[9,6.76],[9,6.44]]),
]);
const print = new CircleGeometry(8.96, 96).rotateX(-Math.PI / 2).translate(0, 6.72, 0);
const uv = print.attributes.uv;
for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
mount(blade, 'Gear chip', decal, [print], 1, 0.15 + Math.PI / 6);

const grip = [
  [15.45,5.31,2.68], [14.78,5.08,2.62], [13.18,3.9,2.58], [11.5,2.95,3.88],
  [11.1,2.7,4.4], [10.9,2.6,4.7], [10.7,2.5,4.9], [10.2,2.27,5.38],
  [9.9,2.14,5.8], [9.6,2.03,6.2], [9.3,1.93,6.6], [9,1.87,6.91], [7.3,1.55,6.94], [6.65,0.9,7],
];
const arc = (x, r) => Math.sqrt(r * r - x * x);
const gripTop = (r) => 7.8 + (r - 6.65) * 0.055 +
  0.22 * Math.exp(-(((r - 9.9) / 0.27) ** 2)) + 0.15 * Math.exp(-(((r - 10.9) / 0.23) ** 2));
const fan = loft(grip.map(([r, w, base]) => {
  const h = gripTop(r);
  const p = (t, y) => [t*w,arc(t*w,r),y];
  return [p(-1,base),p(-1,h-0.36),p(-0.76,h),p(-0.57,h-0.14),p(0,h-0.08),
    p(0.57,h-0.14),p(0.76,h),p(1,h-0.36),p(1,base)];
}), [0.16,0.19,0.2,0.14,0.19,0.14,0.2,0.19,0.16]);
const ribs = [-1.64, -0.54, 0.54, 1.64].map((x) => loft([15,14.2,12.6,11.71,11.53].map((r) => {
  const u = x * (r / 14) ** 1.6;
  const z = arc(u, r), y = gripTop(r) - 0.16;
  const d = r === 11.53 ? 0.03 : 0.15;
  return [[u-0.24,z,y],[u-0.11,z,y+d],[u+0.11,z,y+d],[u+0.24,z,y]];
}), [0,0.085,0.085,0], 2));
mount(blade, 'Ribbed grip', rubber, [fan, ...ribs], 3, 0.14);

// 9-60: nine contacts and recessed moulding panels around the smoke insert.
mount(ratchet, 'Locking collar', cobalt, [lathe([
  [5,-9.26],[14.8,-9.26],[15.28,-8.96],[15.86,-7.23],[15.95,-6.81],
  [15.4,-6.47],[15.4,-5.52],[15.15,-5.29],[5,-5.29],[5,-9.26],
])]);
mount(ratchet, 'Nine contact lobes', indigo, [
  fluted(9, [[0,0,0],[0.065,0.13,1],[0.22,0.25,1],[0.285,0.16,0],[0.38,0.17,0],
    [0.447,1.18,0],[0.54,1.18,0],[0.62,0.18,0],[0.69,0,1],[0.84,0.06,1],[0.91,0,0]],
  (d, slot) => [[13.2,-9.72],[13.68,-5.56],[15.65,-5.56],[16.41+d,-6.15],
    [16.36+d,-6.84],[16.29+d-slot*0.72,-7.04],[15.77+d*0.9-slot*0.72,-8.86],
    [15.73+d*0.88,-9.02],[15.54+d*0.84,-9.77],[15.1+d*0.63,-10.01],[13.94,-10.01]],
  [0.12,0.15,0.12,0.13,0.08,0.07,0.07,0.08,0.09,0.12,0.08]),
]);
mount(ratchet, 'Locking tabs', indigo, [
  plate([[-1.2,15.91],[-1.48,14.16],[1.7,14.14],[1.31,16.1],[0.71,16.66],[-0.53,16.5]], [], -7.16, -5.55, 0.13),
], 9, tau / 18);
mount(ratchet, 'Retaining ring', smoke, [
  lathe([[4.8,-11.38],[7.8,-11.38],[8.57,-11.15],[9.24,-10.13],[9.66,-9.81],
    [12.54,-9.78],[12.89,-10.21],[13.67,-10.21],[13.81,-10.07],[13.93,-9.31],
    [12,-8.8],[4.8,-8.8],[4.8,-11.38]]),
  fluted(18, [[0,0.34],[0.12,0.34],[0.17,0],[0.77,0],[0.82,0.34]],
    (d) => [[7.4,-10.61],[9.41,-9.47],[9.49-d,-9.92],[8.31-d,-11.4],[7.52,-11.4]],
    [0.04,0.04,0.06,0.07,0.04]),
]);
mount(ratchet, 'Lock stops', smoke, [
  plate([[-0.42,9],[0.42,9],[0.43,13.21],[-0.43,13.21]], [], -10.31, -9.41, 0.11),
], 2, Math.PI / 2);

// Low Rush: 28.7 mm overall, 11.3 mm exposed below the ratchet.
mount(bit, 'Low Rush spindle', navy, [lathe([
  [0,-22.62],[0.6,-22.62],[0.79,-22.7],[2.63,-22.7],[2.85,-22.61],[2.99,-22.43],
  [3.02,-22.18],[3.02,-18.24],[3.18,-18.08],[3.31,-17.8],[3.36,-13.24],
  [4.73,-12.74],[4.7,-10.26],[4.04,-9.86],[4.02,-6.61],[4.78,-6.33],[4.71,-0.54],
  [3.64,-0.26],[3.62,5.8],[3.43,6],[0,6],
], 60)]);
mount(bit, 'Notched flange', navy, [
  fluted(3, Array.from({ length: 30 }, (_, i) => [i/30, i === 0 ? 1.15 : i === 1 || i === 29 ? 0.74 : 0]),
    (d) => [[3,-12.52],[4.72,-11.43],[7.47-d,-11.43],[7.88-d,-11.8],[7.88-d,-12.94],
      [7.55-d,-13.31],[3.15,-13.31]], [0.1,0.09,0.12,0.17,0.17,0.13,0.1]),
]);
mount(bit, 'Ten Low Rush teeth', navy, [
  fluted(10, [[0,0],[0.17,0],[0.22,0.05],[0.33,0.95],[0.38,1],[0.62,1],[0.67,0.95],[0.78,0.05],[0.83,0]],
    (d) => [[3.22,-13.25],[3.72+1.28*d,-13.26],[3.47+1.23*d,-17.6],
      [3.41+0.92*d,-17.94],[3.04,-18.11]], [0.07,0.11,0.13,0.11,0.08]),
]);

const out = new URL('../public/assets/beyblades/models/', import.meta.url);
await mkdir(out, { recursive: true });
const file = new URL('impact_drake_9_60LR.glb', out);
const data = await bake(drake, zinc, decal);
await writeFile(file, new Uint8Array(data));
console.log(`${file.pathname}: ${Math.round(data.byteLength / 1024)} KiB`);
