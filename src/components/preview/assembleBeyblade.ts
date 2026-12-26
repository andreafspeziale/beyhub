import { Box3, type Group, type Object3D } from 'three';

function part(source: Group, name: 'Blade' | 'Ratchet' | 'Bit') {
  const node = source.getObjectByName(name);
  if (!node) {
    throw new Error(`Missing model part: ${name}`);
  }
  // Copy transforms, not geometry or materials. The preview owns the source GLBs.
  return node.clone();
}

function bounds(node: Object3D) {
  node.updateWorldMatrix(true, false);
  return new Box3().setFromObject(node);
}

export function assembleBeyblade(bladeSource: Group, ratchetSource: Group, bitSource: Group) {
  const blade = part(bladeSource, 'Blade');
  const ratchet = part(ratchetSource, 'Ratchet');
  const bit = part(bitSource, 'Bit');

  // All blades share a socket. Keep the tip's projection below the new ratchet,
  // measuring the detached parts in millimetres before applying the GLB root scale.
  if (ratchetSource !== bitSource) {
    bit.position.y += bounds(ratchet).min.y - bounds(part(bitSource, 'Ratchet')).min.y;
  }

  // A short ratchet can push the spindle through a recessed chip. Fit just the
  // spindle, keeping its lower end fixed and leaving the gear and tip in place.
  const chip = blade.getObjectByName('Gear_chip');
  const spindle = bit.children.find((child) => child.name.endsWith('_spindle'));
  if (!chip || !spindle) {
    throw new Error('Missing chip or spindle');
  }
  const { min, max } = bounds(spindle);
  const ceiling = bounds(chip).min.y - 0.05;
  if (max.y > ceiling) {
    const scale = (ceiling - min.y) / (max.y - min.y);
    spindle.scale.y *= scale;
    spindle.position.y += (min.y - bit.position.y) * (1 - scale);
  }

  return bladeSource.children[0].clone(false).add(blade, ratchet, bit);
}
