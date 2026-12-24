import { BoxGeometry, BufferGeometry, IcosahedronGeometry, Mesh } from 'three';
import { flat } from '../scene/materials';

export const ball = new IcosahedronGeometry(1, 1);
export const box = new BoxGeometry(1, 1, 1);

export function mesh(geometry: BufferGeometry, color: string, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) {
  const m = new Mesh(geometry, flat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

export const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Overshoots before settling, for snappy cartoon poses. */
export const pop = (k: number) => {
  const p = clamp(k) - 1;
  return 1 + 2.7 * p * p * p + 1.7 * p * p;
};
