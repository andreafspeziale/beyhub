import {
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Path,
  Shape,
  TorusGeometry,
} from 'three';

export function makePrototypeBeyblade() {
  const top = new Group();
  const alloy = new MeshStandardMaterial({ color: 0xc5d3df, metalness: 0.94, roughness: 0.27 });
  const gunmetal = new MeshStandardMaterial({ color: 0x344357, metalness: 0.76, roughness: 0.34 });
  const navy = new MeshStandardMaterial({ color: 0x172839, metalness: 0.25, roughness: 0.28 });
  const teal = new MeshStandardMaterial({ color: 0x0c8c8c, metalness: 0.35, roughness: 0.23 });
  const copper = new MeshStandardMaterial({ color: 0xe89155, metalness: 0.68, roughness: 0.29 });
  const ivory = new MeshStandardMaterial({ color: 0xffe7b6, metalness: 0.13, roughness: 0.35 });

  function cylinder(
    upper: number,
    lower: number,
    height: number,
    y: number,
    material: MeshStandardMaterial,
    segments = 64,
  ) {
    const mesh = new Mesh(new CylinderGeometry(upper, lower, height, segments), material);
    mesh.position.y = y;
    top.add(mesh);
    return mesh;
  }

  function ring(radius: number, tube: number, y: number, material: MeshStandardMaterial) {
    const mesh = new Mesh(new TorusGeometry(radius, tube, 8, 72), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    top.add(mesh);
  }

  function plate(
    shape: Shape,
    y: number,
    depth: number,
    bevel: number,
    material: MeshStandardMaterial,
  ) {
    const geometry = new ExtrudeGeometry(shape, {
      depth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 3,
      curveSegments: 12,
    });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, y, 0);
    const mesh = new Mesh(geometry, material);
    top.add(mesh);
    return mesh;
  }

  // Three swept lobes in one continuous casting, with a recessed centre for the badge.
  const casting = new Shape();
  const polar = (radius: number, angle: number): [number, number] => [
    radius * Math.cos(angle),
    radius * Math.sin(angle),
  ];
  casting.moveTo(...polar(0.98, 0));
  for (let i = 0; i < 3; i++) {
    const angle = (i * 2 * Math.PI) / 3;
    casting.quadraticCurveTo(...polar(1.02, angle + 0.3), ...polar(1.34, angle + 0.45));
    casting.quadraticCurveTo(...polar(1.53, angle + 0.53), ...polar(1.48, angle + 0.79));
    casting.quadraticCurveTo(...polar(1.4, angle + 1.36), ...polar(1.14, angle + 1.55));
    casting.quadraticCurveTo(
      ...polar(1.11, angle + 1.84),
      ...polar(0.98, angle + (2 * Math.PI) / 3),
    );
  }
  const bore = new Path();
  bore.absarc(0, 0, 0.68, 0, 2 * Math.PI, true);
  casting.holes.push(bore);
  plate(casting, -0.07, 0.21, 0.045, alloy);

  cylinder(1.09, 0.95, 0.15, -0.17, gunmetal, 24);
  cylinder(0.98, 0.77, 0.14, -0.29, navy, 24);
  ring(0.91, 0.024, -0.27, teal);
  cylinder(0.68, 0.72, 0.22, 0.08, navy);
  cylinder(0.58, 0.65, 0.085, 0.22, teal);
  ring(0.545, 0.022, 0.265, copper);
  cylinder(0.475, 0.52, 0.05, 0.268, navy);

  const badge = new Shape();
  badge.moveTo(-0.08, 0.35);
  badge.lineTo(0.22, 0.08);
  badge.lineTo(0.035, 0.08);
  badge.lineTo(0.15, -0.35);
  badge.lineTo(-0.23, -0.015);
  badge.lineTo(-0.06, -0.015);
  badge.closePath();
  plate(badge, 0.295, 0.01, 0.006, ivory);

  const inlay = new Shape();
  inlay.moveTo(...polar(0.78, 0.37));
  inlay.quadraticCurveTo(...polar(1.03, 0.38), ...polar(1.31, 0.58));
  inlay.quadraticCurveTo(...polar(1.38, 0.69), ...polar(1.31, 0.84));
  inlay.quadraticCurveTo(...polar(1.12, 0.81), ...polar(0.87, 1.18));
  inlay.quadraticCurveTo(...polar(0.83, 0.77), ...polar(0.78, 0.37));
  const firstInlay = plate(inlay, 0.18, 0.025, 0.012, teal);
  for (let i = 0; i < 3; i++) {
    const angle = (i * 2 * Math.PI) / 3;
    if (i > 0) {
      const copy = firstInlay.clone();
      copy.rotation.y = angle;
      top.add(copy);
    }
    const [x, z] = polar(0.83, angle + 1.62);
    cylinder(0.075, 0.08, 0.022, 0.199, gunmetal, 12).position.set(x, 0.199, -z);
    cylinder(0.043, 0.043, 0.011, 0.216, copper, 6).position.set(x, 0.216, -z);
  }

  cylinder(0.66, 0.56, 0.19, -0.44, copper, 12);
  ring(0.55, 0.032, -0.53, gunmetal);
  cylinder(0.36, 0.29, 0.13, -0.58, navy, 24);
  for (let i = 0; i < 12; i++) {
    const [x, z] = polar(0.315, (i * 2 * Math.PI) / 12);
    cylinder(0.048, 0.045, 0.12, -0.59, gunmetal, 8).position.set(x, -0.59, -z);
  }
  cylinder(0.23, 0.12, 0.15, -0.71, teal);
  cylinder(0.125, 0.09, 0.05, -0.8, ivory);
  return top;
}
