import { BufferAttribute, BufferGeometry, Color, ConeGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORS } from '../scene/palette';

/** [bottom height, cone height, radius] from the snow up. */
export const TIERS = [
  [0, 3.6, 2.25],
  [2.0, 2.9, 1.75],
  [3.7, 2.4, 1.25],
  [5.1, 2.0, 0.8],
];

export function paint(geometry: BufferGeometry, color: string) {
  const c = new Color(color);
  const count = geometry.attributes.position.count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) data.set([c.r, c.g, c.b], i * 3);
  geometry.setAttribute('color', new BufferAttribute(data, 3));
  return geometry;
}

/** A pine whose lowest branches rest on the snow, so no trunk ever shows. */
export function createTreeGeometry(sides = 10, colors: { tree: string; snow: string } = COLORS): BufferGeometry {
  const parts: BufferGeometry[] = [];
  TIERS.forEach(([y, h, r], i) => {
    const green = new ConeGeometry(r, h, sides).toNonIndexed();
    green.rotateY(i * 0.5).translate(0, y + h / 2, 0);
    parts.push(paint(green, colors.tree));
    // Snow covers the upper part of each tier and leaves a green rim.
    const cap = 0.8;
    const cone = new ConeGeometry(r * cap * 1.07, h * cap, sides, 1, true);
    // Every other corner of the snow is pulled up the slope, for a ragged edge.
    const p = cone.attributes.position;
    for (let v = sides + 1; v < p.count; v++) {
      if ((v - sides - 1) % 2) p.setXYZ(v, p.getX(v) * 0.8, p.getY(v) + h * cap * 0.2, p.getZ(v) * 0.8);
    }
    const snow = cone.toNonIndexed();
    snow.rotateY(i * 0.5).translate(0, y + h - (h * cap) / 2 + 0.05, 0);
    parts.push(paint(snow, colors.snow));
  });
  const merged = mergeGeometries(parts);
  merged.computeVertexNormals();
  return merged;
}
