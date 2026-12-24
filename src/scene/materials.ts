import { MeshLambertMaterial } from 'three';

const cache = new Map<string, MeshLambertMaterial>();

/** One shared flat-shaded material per colour. */
export function flat(color: string): MeshLambertMaterial {
  let m = cache.get(color);
  if (!m) {
    m = new MeshLambertMaterial({ color, flatShading: true });
    cache.set(color, m);
  }
  return m;
}
