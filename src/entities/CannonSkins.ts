import { CylinderGeometry, Group, Mesh } from 'three';
import type { SkinId } from '../game/Skins';
import { COLORS } from '../scene/palette';
import { ball, box, mesh } from './parts';
import { fadedName, glass, glow, NAMES, roof } from './Street';

/** Along the barrel, narrower towards the muzzle. */
const tube = (front: number, back: number, length: number) => new CylinderGeometry(front, back, length, 10).rotateX(-Math.PI / 2);
const PAINT = '#2C4468';
const DARK_IRON = '#474B55';
const BLACK_IRON = '#2B2E37';

/** How thick the barrel is at `z`. */
const radius = (z: number) => 0.17 + ((z + 0.975) / 1.25) * 0.07;

/** Barrel, bands and muzzle in the colours of the skin. Mouth, knob, bow, handles and mittens are always the same. */
function barrel(g: Group, wood: string, bands: string, wrap: string, breech: string) {
  g.add(mesh(tube(0.17, 0.24, 1.25), wood, 0, 0, -0.35));
  for (const [z, r] of [[0.2, 0.258], [-0.3, 0.225]]) g.add(mesh(tube(r - 0.006, r, 0.07), bands, 0, 0, z));
  g.add(mesh(tube(0.2, 0.212, 0.26), wrap, 0, 0, -0.62), mesh(tube(0.235, 0.215, 0.14), bands, 0, 0, -0.98), mesh(tube(0.2, 0.15, 0.1), breech, 0, 0, 0.32));
}

/** What the cannon wears. `lamp` hangs loose and swings with her. */
export function createDress(id: SkinId): { root: Group; lamp?: Group } {
  const root = new Group();
  if (id === 'sunday') {
    barrel(root, PAINT, COLORS.brass, COLORS.tealFaded, PAINT);
    root.add(mesh(tube(0.243, 0.246, 0.025), COLORS.cream, 0, 0, 0.13), mesh(tube(0.215, 0.217, 0.02), COLORS.cream, 0, 0, -0.42));
    // The number of the depot, to be read from the sledge.
    const nine = fadedName('9', COLORS.cream, 1);
    nine.rotation.x = -Math.PI / 2;
    nine.position.set(0, 0.24, -0.09);
    nine.scale.set(1.5, 3, 1);
    root.add(nine);
    return { root };
  }
  if (id === 'night') {
    barrel(root, DARK_IRON, BLACK_IRON, COLORS.tealFaded, BLACK_IRON);
    for (const z of [0.2, -0.3]) for (const corner of [-2, -1, 0, 1, 2]) {
      const a = (corner * Math.PI) / 5;
      root.add(mesh(ball, COLORS.iron, Math.sin(a) * (radius(z) + 0.016), Math.cos(a) * (radius(z) + 0.016), z, 0.02));
    }
    root.add(mesh(box, BLACK_IRON, -0.23, 0.185, -0.4, 0.42, 0.035, 0.045));
    const lamp = new Group();
    lamp.position.set(-0.41, 0.175, -0.4);
    const light = new Mesh(glass, glow);
    light.position.y = -0.17;
    light.scale.setScalar(0.42);
    lamp.add(mesh(box, BLACK_IRON, 0, -0.03, 0, 0.012, 0.07, 0.012), mesh(roof, COLORS.brass, 0, -0.065, 0, 0.42), light, mesh(box, COLORS.brass, 0, -0.262, 0, 0.13, 0.022, 0.13));
    root.add(lamp);
    return { root, lamp };
  }
  if (id === 'cosy') {
    barrel(root, COLORS.wood, COLORS.brass, COLORS.cream, COLORS.woodDark);
    // Stripe by stripe, a little thicker than the wood, with a cream row between two colours.
    const colours = [COLORS.orange, COLORS.blue, COLORS.lilac, COLORS.yellow];
    const wide = 0.135;
    for (let i = 0; i < 8; i++) {
      const z = 0.17 - i * wide;
      const r = radius(z) + 0.028;
      root.add(mesh(tube(r - 0.004, r, wide - 0.025), colours[i % 4], 0, 0, z), mesh(tube(r - 0.014, r - 0.012, wide), COLORS.cream, 0, 0, z - 0.03));
    }
    // A cap for the knob at the back.
    root.add(mesh(tube(0.13, 0.13, 0.05), COLORS.cream, 0, 0, 0.4), mesh(ball, COLORS.orange, 0, 0, 0.42, 0.122, 0.122, 0.13), mesh(ball, COLORS.cream, 0, 0, 0.56, 0.05));
    return { root };
  }
  barrel(root, COLORS.wood, COLORS.brass, COLORS.tealFaded, COLORS.woodDark);
  if (id === 'notes') {
    for (const z of [0.07, -0.13, -0.42, -0.83]) root.add(mesh(tube(radius(z) + 0.008, radius(z) + 0.01, 0.014), COLORS.cream, 0, 0, z));
    const places = [[0.07, -0.05, 0.08], [0.05, -0.95, 1.45], [0.05, 0.95, -1.5], [-0.13, 0.3, -0.12], [-0.17, -0.95, 1.65], [-0.42, -0.1, 0.1], [-0.42, -0.95, 1.5], [-0.24, 0.95, -1.65], [-0.83, 0.1, 0.06]];
    places.forEach(([z, round, turn], i) => {
      const name = fadedName(NAMES.flat()[i], COLORS.navy, 1);
      name.rotation.x = -Math.PI / 2;
      name.position.y = 0.008;
      name.scale.setScalar(0.27);
      const note = new Group();
      note.add(mesh(box, COLORS.label, 0, 0, 0, 0.23, 0.01, 0.11), name);
      note.position.y = radius(z) + 0.012 + (i % 3) * 0.004;
      note.rotation.y = turn;
      const around = new Group();
      around.position.z = z;
      around.rotation.z = -round;
      around.add(note);
      root.add(around);
    });
  }
  return { root };
}
