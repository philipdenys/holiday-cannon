import { BoxGeometry, BufferGeometry, Mesh, MeshLambertMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../game/config';
import { COLORS } from '../scene/palette';
import { paint } from './tree';

let geometry: BufferGeometry | null = null;

/** Four old depot crates, two on two, with a little snow on top. Its front faces +z. */
export function createCratesGeometry(snow: string = COLORS.snow) {
  const size = CONFIG.crates.height / 2;
  const parts: BufferGeometry[] = [];
  const add = (color: string, [w, h, d]: number[], [x, y, z]: number[], turn: number, [cx, cz]: number[]) =>
    parts.push(paint(new BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z).rotateY(turn).translate(cx, 0, cz), color));
  // Never lined up quite straight.
  for (const [cx, row, turn, cz] of [[-0.425, 0, 0.04, 0], [0.425, 0, -0.05, 0.04], [-0.41, 1, -0.05, 0.02], [0.41, 1, 0.06, -0.02]]) {
    const y = row * size;
    const s = size - 0.03;
    add(COLORS.crate, [s, s, s], [0, y + size / 2, 0], turn, [cx, cz]);
    for (const at of [0.07, 0.93]) {
      // Boards along the edges, a finger thick.
      add(COLORS.wood, [size, 0.12, size], [0, y + size * at, 0], turn, [cx, cz]);
      add(COLORS.wood, [0.12, size, size], [size * (at - 0.5), y + size / 2, 0], turn, [cx, cz]);
    }
    // One slanting board across the front tells a crate from a cupboard.
    const plank = new BoxGeometry(size * 1.12, 0.11, 0.05).toNonIndexed().rotateZ(cx * (row ? -1.85 : 1.85));
    parts.push(paint(plank.translate(0, y + size / 2, s / 2).rotateY(turn).translate(cx, 0, cz), COLORS.wood));
    if (row) add(snow, [size * 0.98, 0.12, size * 0.94], [0, y + size + 0.03, 0], turn, [cx, cz]);
  }
  const merged = mergeGeometries(parts);
  merged.computeVertexNormals();
  return merged;
}

export function createCrates(snow: string) {
  geometry ??= createCratesGeometry(snow);
  const m = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  m.castShadow = m.receiveShadow = true;
  m.userData.crates = true;
  return m;
}
