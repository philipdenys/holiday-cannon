import { CylinderGeometry, Group, Mesh, TorusGeometry } from 'three';
import { COLORS } from '../scene/palette';
import { ball, box, mesh } from './parts';

const tube = new CylinderGeometry(1, 1, 1, 9);
const bodice = new CylinderGeometry(0.2, 0.25, 0.52, 9);
const skirt = new CylinderGeometry(0.25, 0.32, 0.36, 9);
const sleeve = new CylinderGeometry(0.075, 0.09, 0.5, 7).translate(0, -0.25, 0);
const thigh = new CylinderGeometry(0.1, 0.09, 0.5, 7).translate(0, -0.25, 0);
const goggle = new TorusGeometry(0.06, 0.022, 5, 9);
/** Height of the hips, before scaling. */
export const HIP = 0.82;
/** Grown-ups are taller than elves, Thimble included. */
const SCALE = 1.42;

export type Person = { root: Group; body: Group; head: Group; arms: Group[]; legs: Group[]; eyes: Mesh[]; smile: Mesh; lips: Mesh };

/** The figure the two grown-ups share: about four heads tall, one flat colour per piece. */
function createPerson(coat: string, trousers: string, boots: string, glove: string): Person {
  const root = new Group();
  const body = new Group();
  const head = new Group();
  head.position.y = 1.66;
  body.add(mesh(bodice, coat, 0, 1.13, 0), mesh(tube, COLORS.skin, 0, 1.44, 0, 0.07, 0.14, 0.07), head);
  head.add(mesh(ball, COLORS.skin, 0, 0, 0, 0.17, 0.2, 0.18), mesh(ball, '#DDAE8A', 0, -0.02, 0.18, 0.026, 0.04, 0.03));
  const eyes = [-1, 1].map((s) => mesh(ball, COLORS.navy, s * 0.068, 0.03, 0.163, 0.02, 0.028, 0.012));
  const lips = mesh(box, '#A8695A', 0, -0.1, 0.158, 0.07, 0.012, 0.02);
  const smile = mesh(new TorusGeometry(0.045, 0.009, 4, 8, Math.PI).rotateZ(Math.PI), '#A8695A', 0, -0.082, 0.165);
  smile.visible = false;
  head.add(...eyes, lips, smile);
  const arms = [-1, 1].map((s) => {
    const arm = new Group();
    arm.position.set(s * 0.25, 1.33, 0);
    arm.add(mesh(sleeve, coat), mesh(tube, coat, 0, -0.46, 0, 0.1, 0.1, 0.1), mesh(ball, glove, 0, -0.58, 0, 0.075, 0.1, 0.085), mesh(ball, glove, -s * 0.07, -0.55, 0.03, 0.03, 0.05, 0.035));
    body.add(arm);
    return arm;
  });
  const legs = [-1, 1].map((s) => {
    const leg = new Group();
    leg.position.set(s * 0.12, HIP, 0);
    leg.add(mesh(thigh, trousers), mesh(tube, boots, 0, -0.6, 0, 0.1, 0.32, 0.1), mesh(box, boots, 0, -0.76, 0.05, 0.17, 0.11, 0.3));
    body.add(leg);
    return leg;
  });
  root.add(body);
  root.scale.setScalar(SCALE);
  return { root, body, head, arms, legs, eyes, smile, lips };
}

/** Tove in full, after her model sheet: flap cap, navy coat, satchel, and one mitten mended with red string. */
export function createTove() {
  const p = createPerson(COLORS.coat, '#262B38', COLORS.leather, COLORS.mitten);
  const { body, head, arms } = p;
  body.add(mesh(skirt, COLORS.coat, 0, 0.8, 0), mesh(tube, '#2B3344', 0, 1.42, 0, 0.12, 0.12, 0.12));
  for (const y of [1.2, 1.05, 0.9]) for (const s of [-1, 1]) body.add(mesh(ball, COLORS.iron, s * 0.07, y, 0.235 + (1.2 - y) * 0.12, 0.018));
  const strap = mesh(box, COLORS.leather, 0, 1.12, 0.225, 0.045, 0.62, 0.02);
  strap.rotation.set(-0.08, 0, -0.62);
  body.add(strap, mesh(box, COLORS.leather, -0.32, 0.82, 0.06, 0.12, 0.2, 0.28));
  // Hair to her collar, under a cap with its flaps down.
  head.add(mesh(ball, COLORS.hairTove, 0, -0.03, -0.05, 0.2, 0.2, 0.17));
  for (const s of [-1, 1]) {
    head.add(mesh(ball, COLORS.hairTove, s * 0.155, -0.1, 0.05, 0.05, 0.14, 0.08), mesh(ball, '#232A3B', s * 0.19, 0, -0.01, 0.045, 0.13, 0.09));
    const brow = mesh(box, '#A98B52', s * 0.07, 0.078, 0.168, 0.06, 0.013, 0.015);
    brow.rotation.z = -s * 0.1;
    head.add(brow);
  }
  head.add(mesh(ball, '#232A3B', 0, 0.12, -0.02, 0.205, 0.14, 0.2), mesh(box, '#232A3B', 0, 0.1, 0.2, 0.24, 0.025, 0.12), mesh(ball, '#232A3B', 0, 0.26, -0.02, 0.025));
  for (let i = 0; i < 3; i++) {
    const stitch = mesh(box, COLORS.red, 0, -0.55 - i * 0.03, 0.085, 0.05, 0.01, 0.01);
    stitch.rotation.z = 0.5;
    arms[0].add(stitch);
  }
  return p;
}

/** Odile: goggles on her forehead, a grey plait, and a coat full of spanners. */
export function createOdile() {
  const p = createPerson(COLORS.mail, '#5A5650', COLORS.woodDark, COLORS.leather);
  const { body, head } = p;
  body.add(mesh(skirt, COLORS.mail, 0, 0.8, 0), mesh(box, COLORS.cream, 0, 1.12, 0.215, 0.14, 0.5, 0.06), mesh(tube, COLORS.cream, 0, 1.42, 0, 0.11, 0.12, 0.11));
  for (const s of [-1, 1]) {
    body.add(mesh(box, '#34506B', s * 0.2, 0.84, 0.25, 0.17, 0.16, 0.05));
    for (const k of [-1, 1]) body.add(mesh(box, COLORS.iron, s * 0.2 + k * 0.04, 0.95, 0.25, 0.025, 0.12, 0.02));
    const ring = mesh(goggle, COLORS.brass, s * 0.075, 0.13, 0.15);
    ring.rotation.x = -0.4;
    head.add(ring, mesh(ball, '#3B3E48', s * 0.075, 0.13, 0.145, 0.05, 0.05, 0.02));
  }
  head.add(mesh(ball, COLORS.stoneDark, 0, 0.05, -0.04, 0.195, 0.2, 0.18), mesh(tube, COLORS.leather, 0, 0.13, 0, 0.19, 0.035, 0.18));
  // The plait comes forward over her shoulder.
  for (let i = 0; i < 5; i++) head.add(mesh(ball, i % 2 ? COLORS.stone : '#9DA1A9', -0.17, -0.12 - i * 0.075, 0.09, 0.045, 0.05, 0.045));
  head.add(mesh(ball, COLORS.stone, 0, 0.06, -0.05, 0.2, 0.2, 0.175));
  return p;
}

/** The mail sledge as others see it, with Auntie on it. +z is the way it goes. */
export function createSledge() {
  const g = new Group();
  for (const s of [-1, 1]) {
    g.add(mesh(box, COLORS.iron, s * 0.75, 0.08, 0, 0.1, 0.1, 3.6));
    const curl = mesh(new TorusGeometry(0.3, 0.05, 5, 8, Math.PI), COLORS.iron, s * 0.75, 0.38, 1.8);
    curl.rotation.set(0, -Math.PI / 2, -Math.PI / 2, 'YXZ');
    g.add(curl);
    for (const z of [-1.2, 0, 1.2]) g.add(mesh(box, COLORS.woodDark, s * 0.75, 0.28, z, 0.12, 0.4, 0.12));
  }
  for (let i = 0; i < 5; i++) g.add(mesh(box, i % 2 ? COLORS.wood : COLORS.woodDark, -0.72 + i * 0.36, 0.52, 0, 0.35, 0.09, 3.3));
  // The seat in front, and what holds it up.
  g.add(mesh(box, COLORS.wood, 0, 0.98, 0.75, 1.6, 0.1, 0.55), mesh(box, COLORS.woodDark, 0, 0.75, 0.75, 1.4, 0.4, 0.4), mesh(box, COLORS.wood, 0, 1.32, 0.45, 1.6, 0.6, 0.09));
  const auntie = new Group();
  const part = (color: string, z: number, r: number, length: number) => {
    const m = mesh(tube, color, 0, 0, z, r, length, r);
    m.rotation.x = Math.PI / 2;
    auntie.add(m);
  };
  part(COLORS.wood, 0, 0.27, 1.5);
  part(COLORS.brass, -0.5, 0.3, 0.1);
  part(COLORS.brass, 0.12, 0.29, 0.1);
  part(COLORS.tealFaded, 0.42, 0.29, 0.34);
  part(COLORS.red, 0.42, 0.3, 0.08);
  part(COLORS.brass, 0.74, 0.32, 0.14);
  for (const s of [-1, 1]) {
    const bow = mesh(new TorusGeometry(0.12, 0.04, 4, 7), COLORS.red, s * 0.14, 0.4, 0.42, 1.1, 0.8, 1.6);
    bow.rotation.z = s * 0.45;
    auntie.add(bow);
  }
  auntie.position.set(0, 1.12, -0.75);
  auntie.rotation.set(-0.25, Math.PI, 0);
  g.add(auntie, mesh(box, COLORS.woodDark, 0, 0.75, -0.75, 0.4, 0.5, 0.5));
  return g;
}
