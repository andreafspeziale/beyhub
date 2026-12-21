import { mkdir, writeFile } from 'node:fs/promises';
import {
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Millimetres, Y up. The silhouette and vertical stack are a visual reconstruction, not tooling dimensions.
const drake = new Group();
drake.name = 'Impact Drake 9-60LR';
const [blade, ratchet, bit] = ['Blade', 'Ratchet', 'Bit'].map((name) => {
  const part = new Group();
  part.name = name;
  drake.add(part);
  return part;
});
const tau = 2 * Math.PI;
const finish = (name, color, metalness, roughness) =>
  new MeshStandardMaterial({ name, color, metalness, roughness });
const alloy = finish('Cast zinc', 0x9ca6b3, 0.98, 0.31);
const screw = finish('Steel inserts', 0xaeb5bc, 0.89, 0.28);
const dark = finish('Recesses', 0x151b2a, 0.2, 0.45);
const cobalt = new MeshPhysicalMaterial({
  name: 'Cobalt blade carrier', color: 0x103884, metalness: 0.37, roughness: 0.29,
  clearcoat: 0.35, clearcoatRoughness: 0.18,
});
const royal = new MeshPhysicalMaterial({
  name: 'Royal blue ratchet', color: 0x152581, metalness: 0.26, roughness: 0.27,
  clearcoat: 0.5, clearcoatRoughness: 0.17,
});
const navy = finish('Indigo bit', 0x26294b, 0.14, 0.3);
const rubber = finish('Red rubber', 0xb11915, 0, 0.52);
const red = finish('Moulded red tabs', 0xc91c13, 0.03, 0.42);
const ridge = finish('Rubber ribs', 0xc4251d, 0.03, 0.41);

function outline(path, start, segments, angle = 0, scale = 1, move = true) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  function point(x, y) { return [scale * (x * cos - y * sin), scale * (x * sin + y * cos)]; }
  if (move) path.moveTo(...point(...start));
  for (const segment of segments) {
    const [x, y, u, v, w, z] = segment;
    if (segment.length === 2) path.lineTo(...point(x, y));
    else if (segment.length === 4) path.quadraticCurveTo(...point(x, y), ...point(u, v));
    else path.bezierCurveTo(...point(x, y), ...point(u, v), ...point(w, z));
  }
  return path;
}

function shape(start, segments, angle = 0, scale = 1) {
  const path = outline(new Shape(), start, segments, angle, scale);
  path.closePath();
  return path;
}

// Subdivide long edges before sculpting the casting so its curved face doesn't read as a few flat triangles.
function splitLongEdges(positions) {
  const split = [];
  const distance = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  function triangle(a, b, c) {
    const ab = distance(a, b), bc = distance(b, c), ca = distance(c, a);
    if (Math.max(ab, bc, ca) <= 4.1 ** 2) {
      split.push(...a, ...b, ...c);
      return;
    }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a];
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b];
    const mid = a.map((value, i) => (value + b[i]) / 2);
    triangle(a, mid, c);
    triangle(mid, b, c);
  }
  for (let i = 0; i < positions.length; i += 9) {
    triangle(positions.slice(i, i + 3), positions.slice(i + 3, i + 6), positions.slice(i + 6, i + 9));
  }
  return new Float32BufferAttribute(split, 3);
}

function plate(part, name, path, base, depth, bevel, material, relief, taper = 0) {
  const raw = new ExtrudeGeometry(path, {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel,
    bevelSegments: 3, curveSegments: 11,
  });
  const original = raw.getAttribute('position');
  const position = relief ? splitLongEdges(original.array) : original;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const level = Math.max(0, Math.min(1, z / depth));
    const span = 1 - taper * (1 - level);
    position.setXYZ(i, x * span, y * span, z + (relief?.(x, y) ?? 0) * level);
  }
  const geometry = mergeVertices(new BufferGeometry().setAttribute('position', position));
  geometry.computeVertexNormals();
  geometry.rotateX(-Math.PI / 2).translate(0, base, 0);
  return mesh(part, name, geometry, material);
}

function mesh(part, name, geometry, material) {
  const object = new Mesh(geometry, material);
  object.name = name;
  part.add(object);
  return object;
}

function lathe(part, name, points, material, segments = 72) {
  return mesh(part, name, new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments), material);
}

function cylinder(part, name, radius, height, x, y, z, material, segments = 32) {
  const object = mesh(part, name, new CylinderGeometry(radius, radius, height, segments), material);
  object.position.set(x, y, z);
  return object;
}

function repeat(part, original, count) {
  for (let i = 1; i < count; i++) {
    const copy = original.clone();
    copy.rotation.y = -i * tau / count;
    part.add(copy);
  }
}

// One traced quarter generates the four swept zinc contact faces and their open vents.
const toothStart = [-20.8, 12.1];
const tooth = [
  [-21.9, 13.2, -19.9, 14.8], [-15.3, 17.6, -9.7, 23.4, -5.4, 24.35],
  [-3.8, 24.8, -1.1, 23.6], [5.1, 21.7, 12.1, 17.4, 13.35, 14.45],
  [14.25, 13.7, 14.6, 14.7], [13.5, 17.5, 11.5, 19.2, 11.5, 20.1],
  [11.5, 20.6, 12.1, 20.8],
];
const ventStart = [-11.9, 16.2];
const vent = [
  [-10, 18.25, -5.7, 20.35, -3.65, 19.6],
  [-1.6, 19, -0.7, 18, 0.05, 17.6], [-2.7, 17.7, -6.5, 17.6, -11.9, 16.2],
];
function casting(scale, inner) {
  const ring = new Shape();
  for (let i = 0; i < 4; i++) outline(ring, toothStart, tooth, -i * tau / 4, scale, i === 0);
  ring.closePath();
  const bore = new Path();
  bore.absarc(0, 0, inner, 0, tau, true);
  ring.holes.push(bore);
  for (let i = 0; i < 4; i++) {
    const cut = outline(new Path(), ventStart, vent, -i * tau / 4, scale);
    cut.closePath();
    ring.holes.push(cut);
  }
  return ring;
}

plate(blade, 'Four-lobe zinc ring', casting(1, 15.15), 1.62, 4.2, 0.72, alloy, (x, y) => {
  const phase = Math.atan2(y, x) - 1.73;
  const radial = Math.max(0, Math.min(1, (Math.hypot(x, y) - 14.9) / 10.5));
  const crest = ((1 + Math.cos(4 * phase - radial * 1.2)) / 2) ** 1.4;
  return 0.28 + Math.sin(Math.PI * radial * 0.92) * (2.3 * crest - 0.2) + radial * crest * 0.7;
}, 0.05);
plate(blade, 'Blue underside moulding', casting(0.915, 10.1), -5.25, 7.0, 0.55, cobalt, undefined, 0.10);

const bumper = shape([-12.8, 14.9], [
  [-10.2, 20.0, -7.4, 24, -4.8, 24.3], [-1.9, 24.95], [0.25, 24.5], [4, 24.6],
  [5.3, 23.4], [7.5, 23.05], [8.3, 21.8], [10.1, 21.4],
  [12.7, 19.5, 14.7, 15.8, 14.3, 13.8], [11, 12.2, 7.5, 12.2],
  [-1.3, 12.7, -8.2, 13.1, -12.8, 14.9],
]);
repeat(blade, plate(blade, 'Red perimeter insert', bumper, -2.95, 6.05, 0.48, rubber, undefined, 0.08), 4);

lathe(blade, 'Recessed cobalt cup', [
  [0, -5.5], [8.8, -5.5], [10.1, -5.2], [12.8, -4.6], [14.5, -4.3],
  [15.2, -2.5], [15.55, 0.1], [15.5, 3], [14.85, 5], [14.3, 5.3],
  [13.7, 4.38], [12.1, 4.55], [11.35, 5.4], [10.75, 5.6], [10.25, 6.05],
  [9.62, 6.18], [9.03, 5.9], [0, 5.9],
], cobalt);

const tab = shape([-3.65, 14.9], [
  [-2.5, 15.25, 1.85, 15.25, 3.55, 14.75], [3.8, 13.95, 3.5, 13.05],
  [3.65, 11.9, 4.15, 10.45, 3.9, 9.75], [3.65, 9.45, 2.95, 9.65],
  [0.65, 10.65, -1.5, 10.1, -3.05, 9.55], [-4.3, 9.4, -4.25, 10.48],
  [-3.05, 12.5, -3.1, 13.9, -3.65, 14.9],
], -0.58);
const tabSlope = (x, y) => Math.max(0, (Math.hypot(x, y) - 9.5) * 0.23);
repeat(blade, plate(blade, 'Red inner grip', tab, 3.25, 2.9, 0.43, red, tabSlope), 3);
for (const width of [-1.9, -0.65, 0.65, 1.9]) {
  const path = new CatmullRomCurve3([[width * 1.12, 14.48], [width, 12.95], [width * 1.1, 11.65]]
    .map(([x, y]) => new Vector3(x, 6.58 + tabSlope(x, y), -y).applyAxisAngle(new Vector3(0, 1, 0), -0.58)));
  repeat(blade, mesh(blade, 'Grip rib', new TubeGeometry(path, 7, 0.11, 5, false), ridge), 3);
}
for (let i = 0; i < 4; i++) {
  const angle = 0.96 + i * tau / 4;
  const x = 18.2 * Math.cos(angle), z = 18.2 * Math.sin(angle);
  cylinder(blade, 'Underside fastener', 1.36, 0.34, x, -5.75, z, screw, 16);
  cylinder(blade, 'Recessed fastener head', 0.56, 0.16, x, -5.925, z, dark, 6);
}

// A drawn-for-this-study emblem: a first pass at the contrast and scale, not a product decal.
const porcelain = finish('Badge porcelain', 0xd3edf2, 0.08, 0.4);
const ink = finish('Badge navy ink', 0x091b31, 0.03, 0.5);
const teal = finish('Badge blue ink', 0x077dac, 0.05, 0.41);
const accent = finish('Badge orange ink', 0xf24122, 0, 0.48);
cylinder(blade, 'Badge backing', 9.25, 0.39, 0, 6.38, 0, ink, 72);
cylinder(blade, 'Badge face', 8.75, 0.14, 0, 6.64, 0, porcelain, 72);
function graphic(name, y, material, points) {
  return plate(blade, name, shape(points[0], points.slice(1), -0.16), y, 0.012, 0, material);
}
graphic('Dragon ink silhouette', 6.726, ink, [
  [-7.5, 4.2], [-4.8, 5.2], [-6.2, 7], [-1.9, 5.8], [-0.8, 7.8], [1.6, 5.75],
  [2.5, 7], [3.8, 4.5], [5.4, 5.8], [5.3, 2.3], [7.4, 2.2], [6.3, 0.35],
  [7.4, -1.8], [6.1, -2.75], [2.75, -2.7], [3.8, -3.8], [1.15, -4.8],
  [0.2, -7.15], [-4.8, -6.4], [-2.6, -4.21], [-5.8, -3.9], [-3.6, -1.9],
  [-7.5, -0.1], [-4.9, 2.1], [-7.5, 4.2],
]);
graphic('Dragon blue', 6.745, teal, [
  [-5.4, 3.8], [-2.65, 3.95], [-3.7, 5.25], [-0.5, 4.4], [0.05, 6.2], [2.5, 3.65],
  [2.65, 5.0], [4.23, 2.25], [5.73, 1.65], [5.18, 0.42], [6.28, -1.5],
  [4.72, -1.98], [1.72, -1.64], [0.25, 0.15], [-3.65, 0.6], [-5.4, 3.8],
]);
graphic('Dragon cheek', 6.75, accent, [
  [-5.6, -0.17], [-3.05, -0.4], [-0.04, -1.55], [1.24, -3.38], [0.15, -3.8],
  [-0.54, -5.65], [-2.85, -5.75], [-1.03, -3.78], [-3.62, -3.39], [-2.2, -2.23],
]);
graphic('Dragon eye', 6.775, porcelain, [[1.0, 0.6], [3.99, 1.04], [2.98, -0.09], [1.7, -0.15]]);
graphic('Dragon brow', 6.76, ink, [[-4.0, 4.2], [-0.45, 3.0], [2.48, 1.37], [0.51, 1.59], [-1.62, 2.18]]);

// 9-60: nine low lobes with a dark insert and an indigo Low Rush gear below them.
function fluted(radii, n) {
  const path = new Shape();
  const segments = radii.length * n;
  for (let i = 0; i < segments; i++) {
    const radius = radii[i % radii.length], a = i * tau / segments;
    if (i === 0) path.moveTo(radius * Math.cos(a), radius * Math.sin(a));
    else path.lineTo(radius * Math.cos(a), radius * Math.sin(a));
  }
  path.closePath();
  return path;
}
const shell = fluted([15.05, 15.65, 15.92, 15.84, 15.35, 15.07], 9);
const hubOpening = new Path();
hubOpening.absarc(0, 0, 10.4, 0, tau, true);
shell.holes.push(hubOpening);
plate(ratchet, '9-60 fluted skirt', shell, -10.92, 4.9, 0.48, royal, undefined, 0.035);
lathe(ratchet, 'Ratchet hub', [
  [4.0, -11.4], [8.0, -11.4], [9.7, -10.86], [10.7, -10.18], [11.4, -9.21],
  [11.75, -8.72], [11.75, -6.12], [11.45, -5.57], [10.41, -5.2], [4.0, -5.2], [4.0, -11.4],
], dark);
lathe(ratchet, 'Blue lower rim', [[10.3, -10.88], [11.0, -11.15], [13.1, -11.25], [14.7, -10.83],
  [15.0, -10.24], [14.75, -9.86], [10.6, -9.9], [10.3, -10.88]], royal);

lathe(bit, 'Low Rush shaft', [
  [0, -22.7], [2.72, -22.7], [3.05, -22.37], [3.22, -20.55], [3.38, -18.35],
  [4.0, -17.65], [4.55, -17.2], [4.8, -13.8], [6.2, -13.2], [6.9, -12.84],
  [6.9, -12.25], [6.65, -11.9], [5.15, -11.7], [4.9, -10.3], [4.65, -8.6],
  [5.0, -7.35], [4.9, -3.6], [3.55, -3.5], [3.45, 5.35], [3.3, 6.0], [0, 6.0],
], navy, 48);
plate(bit, 'Ten teeth', fluted([4.4, 5.14, 5.42, 5.41, 4.5, 4.33], 10), -17.34, 4.1, 0.19, navy,
  (x, y) => (4.9 - Math.hypot(x, y)) * 0.45);

// glTF uses metres; the stage scales the product up for inspection.
drake.scale.setScalar(0.001);
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const out = new URL('../public/assets/beyblades/models/', import.meta.url);
await mkdir(out, { recursive: true });
const file = new URL('impact_drake_9_60LR.glb', out);
const data = await new GLTFExporter().parseAsync(drake, { binary: true });
await writeFile(file, new Uint8Array(data));
console.log(`${file.pathname}: ${Math.round(data.byteLength / 1024)} KiB`);
