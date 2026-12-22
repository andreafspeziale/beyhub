import {
  BufferGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Shape,
  Vector2,
  Vector3,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const tau = 2 * Math.PI;

// Angle from the near edge, counter-clockwise in a top view.
export function polar(degrees, radius, height) {
  const angle = degrees * Math.PI / 180;
  const p = [radius * Math.sin(angle), radius * Math.cos(angle)];
  if (height !== undefined) p.push(height);
  return p;
}

// Repeat an outline, or the edge of a window, about the spindle.
export function repeat(count, outline) {
  return Array.from({ length: count }, (_, n) => {
    const c = Math.cos(n * tau / count), s = Math.sin(n * tau / count);
    return outline.map(([x,z]) => [c*x + s*z, c*z - s*x]);
  });
}

// The sections are drawn on a plan of the part: [across, towards viewer, height] in mm.
const point = ([x, z, h]) => new Vector3(x, h, z);

// Two tangent points and a highlight between them. Keep the fillets inside narrow ribs.
function fillet(section, widths) {
  return section.flatMap((p, i) => {
    const width = widths[i];
    if (!width) return p;
    const towards = (q) => p.clone().lerp(q, Math.min(0.44, width / p.distanceTo(q)));
    const a = towards(section.at(i - 1));
    const b = towards(section[(i + 1) % section.length]);
    return [a, a.clone().lerp(b, 0.5).lerp(p, 0.5), b];
  });
}

function skin(rows, closed) {
  const n = rows[0].length;
  const positions = rows.flatMap((row) => row.flatMap((p) => p.toArray()));
  const indices = [];
  for (let i = 0; i < rows.length - (closed ? 0 : 1); i++) {
    const next = (i + 1) % rows.length;
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + (j + 1) % n;
      const c = next * n + j, d = next * n + (j + 1) % n;
      indices.push(a, b, c, b, d, c);
    }
  }
  if (!closed) {
    const last = (rows.length - 1) * n;
    for (let j = 1; j < n - 1; j++) indices.push(0, j + 1, j, last, last + j, last + j + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Interpolate along the sweep, not across the ridges: each rail keeps its own camber.
export function loft(sections, widths, steps = 4, closed = false) {
  const rails = sections[0].map((_, i) =>
    new CatmullRomCurve3(sections.map((row) => point(row[i])), closed, 'catmullrom', 0.4),
  );
  const count = (sections.length - (closed ? 0 : 1)) * steps;
  const rows = Array.from({ length: count + (closed ? 0 : 1) }, (_, k) =>
    fillet(rails.map((curve) => curve.getPoint(k / count)), widths),
  );
  return skin(rows, closed);
}

// Straight rails with fillets in both directions keep the angular BX pressings crisp.
export function facets(sections, widths, radius = 0.23, closed = false) {
  const ends = sections.map((_, i) => closed || (i > 0 && i < sections.length - 1) ? radius : 0);
  const rails = sections[0].map((_, i) => fillet(sections.map((row) => point(row[i])), ends));
  return skin(rails[0].map((_, i) => fillet(rails.map((rail) => rail[i]), widths)), closed);
}

export function lathe(profile, sides = 80) {
  const points = profile.map(([r, h]) => new Vector2(r, h));
  const geometry = new LatheGeometry(points, sides).deleteAttribute('uv');
  geometry.normalizeNormals();
  return geometry;
}

// A repeating radial profile can change both radius and height at each angular stop.
export function fluted(count, stops, profile, widths) {
  const rows = [];
  for (let i = 0; i < count; i++) {
    for (const [t, ...args] of stops) {
      const a = (i + t) * tau / count;
      const row = profile(...args).map(([r, h]) => point([r * Math.sin(a), r * Math.cos(a), h]));
      rows.push(fillet(row, widths));
    }
  }
  return skin(rows, true);
}

export function plate(outline, holes, bottom, top, bevel, taper = 0) {
  const polygon = (points) => new Shape(points.map(([x, z]) => new Vector2(x, -z)));
  const shape = polygon(outline);
  shape.holes = holes.map(polygon);
  const blank = new ExtrudeGeometry(shape, {
    depth: top - bottom, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3,
  });
  const geometry = mergeVertices(blank.deleteAttribute('normal').deleteAttribute('uv'));
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const f = 1 - taper * (1 - p.getZ(i) / (top - bottom));
    p.setXY(i, p.getX(i) * f, p.getY(i) * f);
  }
  geometry.computeVertexNormals();
  return geometry.rotateX(-Math.PI / 2).translate(0, bottom, 0);
}
