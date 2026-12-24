import { BufferGeometry, Float32BufferAttribute, Group } from 'three';
import { CONFIG } from '../game/config';
import { ahead, type Stop } from '../game/route';
import { COLORS } from '../scene/palette';
import { createGift } from './ElfView';
import { box, mesh } from './parts';

/** Flat scrap with ragged edges, lying in the x-y plane. */
function scrap(width: number, height: number) {
  const rim = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const r = i % 2 ? 0.86 : 1.12;
    // Squared off, so it still reads as a label or a sheet.
    const square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    return [(Math.cos(a) * r * square * width) / 2, (Math.sin(a) * r * square * height) / 2];
  });
  const points = rim.flatMap(([x, y], i) => [0, 0, 0, x, y, 0, ...rim[(i + 1) % 14], 0]);
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3));
  g.computeVertexNormals();
  return g;
}
const sheet = scrap(0.5, 0.42);
const tear = scrap(0.36, 0.24);
const bare = scrap(0.27, 0.16);

/** A stolen gift, opened and left behind with the toy still in it. */
function createOpenedMail(kind: number, labelGone: boolean) {
  const paper = kind % 2 ? COLORS.magenta : COLORS.teal;
  const g = new Group();
  const [w, h, d, wall] = [0.62, 0.36, 0.5, 0.03];
  for (const s of [-1, 1]) {
    g.add(mesh(box, paper, 0, h / 2, (s * d) / 2, w, h, wall), mesh(box, paper, (s * w) / 2, h / 2, 0, wall, h, d));
  }
  g.add(mesh(box, COLORS.woodDark, 0, 0.03, 0, w - wall, 0.03, d - wall));
  // The lid leans against the side.
  const lid = mesh(box, paper, w / 2 + 0.16, 0.24, 0.02, 0.05, 0.56, 0.54);
  lid.rotation.z = 0.5;
  const ribbon = mesh(box, COLORS.cream, w / 2 + 0.187, 0.255, 0.02, 0.012, 0.56, 0.08);
  ribbon.rotation.z = 0.5;
  g.add(lid, ribbon);

  const toy = createGift(kind);
  toy.position.set(-0.04, 0.12, 0);
  toy.scale.setScalar(1.15);
  toy.rotation.set(0.1, 0.35, 0.1);
  g.add(toy);

  for (const [x, z, turn] of [[-0.55, 0.3, 0.4], [0.2, 0.62, 1.3], [-0.3, 0.7, 2.2]]) {
    const s = mesh(sheet, paper, x, 0.03, z, 0.7);
    s.rotation.set(-Math.PI / 2, 0, turn);
    s.castShadow = false;
    g.add(s);
  }
  if (labelGone) {
    // White paper fibres around a bare patch: something was ripped off here.
    g.add(mesh(tear, COLORS.label, 0, h * 0.52, d / 2 + 0.018), mesh(bare, COLORS.wood, 0, h * 0.52, d / 2 + 0.022));
  }
  g.scale.setScalar(CONFIG.openedMail.scale);
  return g;
}

/** All opened mail of a wave, turned towards the stop it is seen from. */
export function scatterOpenedMail(stops: Stop[], labelsGone: boolean) {
  const g = new Group();
  stops.forEach((stop, i) =>
    CONFIG.openedMail.spots[i].forEach(([right, forward], k) => {
      const mail = createOpenedMail(i + k, labelsGone);
      const { x, z } = ahead(stop, right, forward);
      mail.position.set(x, -0.02, z);
      mail.rotation.y = Math.atan2(stop.x - x, stop.z - z) + (k % 2 ? 0.25 : -0.2);
      g.add(mail);
    }),
  );
  return g;
}
