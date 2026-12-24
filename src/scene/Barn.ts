import { BoxGeometry, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Scene } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createTreeGeometry, paint } from '../entities/tree';
import { inBarn, type BarnRide } from '../game/BarnRide';
import { CONFIG } from '../game/config';
import { COLORS, LOOKS } from './palette';

const { barn } = CONFIG;
/** Half the width inside, height of the walls and of the ridge, and half the doorway. */
const WIDE = 5.2;
const WALL = 4.6;
const RIDGE = 7.8;
const DOOR = 2.3;
const DOOR_HIGH = 4.3;
const material = new MeshLambertMaterial({ vertexColors: true, flatShading: true });

/** Boxes gathered into one mesh. Positions are [right, up, along the track]. */
class Timber {
  private parts: BufferGeometry[] = [];

  box(color: string, [x, y, d]: number[], [w, h, l]: number[], turn = [0, 0, 0]) {
    const g = new BoxGeometry(w, h, l).toNonIndexed().rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
    this.parts.push(paint(g.translate(x, y, -d), color));
    return this;
  }

  mesh(blocks: boolean, shadow = true) {
    const g = mergeGeometries(this.parts);
    g.computeVertexNormals();
    const m = new Mesh(g, material);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.userData.crates = blocks;
    return m;
  }
}

/** Where the elves once sorted the mail. It stands behind the first stop of Lantern Row, so its far doors open onto the real thing. */
export class Barn {
  readonly root = new Group();
  /** What stops a parcel. */
  readonly blocks: Mesh[] = [];
  private leaves: { leaf: Group; side: number; back: boolean }[] = [];

  constructor(world: Scene) {
    const origin = inBarn(0, 0);
    this.root.position.set(origin.x, 0, origin.z);
    this.root.visible = false;
    world.add(this.root);
    let seed = 31;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const plank = () => [COLORS.barn, COLORS.barnLight, COLORS.barnDark][Math.floor(rnd() * 2.6)];
    const { front, back } = barn;
    const long = back - front;
    const middle = (front + back) / 2;

    const shell = new Timber();
    // Floor, strewn with straw.
    shell.box(COLORS.barnDark, [0, 0.01, middle], [WIDE * 2, 0.06, long]);
    for (let i = 0; i < 70; i++) shell.box(COLORS.hay, [(rnd() - 0.5) * 8, 0.05, front + 0.5 + rnd() * (long - 1)], [0.5 + rnd() * 0.4, 0.02, 0.06], [0, rnd() * 3, 0]);
    // Long walls: upright boards with a post every few steps.
    for (const s of [-1, 1]) {
      for (let d = front + 0.5; d < back + 0.4; d += 1) shell.box(plank(), [s * WIDE, WALL / 2, d], [0.14, WALL, 0.97]);
      for (let d = front + 1; d < back; d += 5) shell.box(COLORS.barnDark, [s * (WIDE - 0.2), WALL / 2, d], [0.28, WALL, 0.28]);
    }
    // Gable ends, open where the doors are.
    for (const d of [front, back]) {
      for (let x = -WIDE + 0.4; x < WIDE; x += 0.8) {
        const top = WALL + (1 - Math.abs(x) / WIDE) * (RIDGE - WALL);
        const bottom = Math.abs(x) < DOOR ? DOOR_HIGH : 0;
        shell.box(plank(), [x, (top + bottom) / 2, d], [0.78, top - bottom, 0.14]);
      }
      for (const s of [-1, 1]) shell.box(COLORS.barnDark, [s * (DOOR + 0.1), DOOR_HIGH / 2, d], [0.24, DOOR_HIGH, 0.3]);
      shell.box(COLORS.barnDark, [0, DOOR_HIGH + 0.1, d], [DOOR * 2 + 0.6, 0.26, 0.3]);
    }
    // Beams across, with a king post up to the ridge.
    for (let d = front + 1; d < back; d += 5) {
      shell.box(COLORS.barnDark, [0, WALL + 0.1, d], [WIDE * 2, 0.26, 0.26]).box(COLORS.barnDark, [0, (WALL + RIDGE) / 2, d], [0.2, RIDGE - WALL, 0.2]);
    }
    const slope = Math.atan2(RIDGE - WALL, WIDE);
    const rafter = Math.hypot(RIDGE - WALL, WIDE) + 0.5;
    const roof = new Timber();
    for (const s of [-1, 1]) {
      for (let d = front - 0.1; d < back + 0.4; d += 1) roof.box(plank(), [s * (WIDE / 2 + 0.1), (WALL + RIDGE) / 2, d], [rafter, 0.1, 0.97], [0, 0, -s * slope]);
      roof.box(LOOKS[1].snow, [s * (WIDE / 2 + 0.15), (WALL + RIDGE) / 2 + 0.22, middle], [rafter + 0.2, 0.24, long + 1], [0, 0, -s * slope]);
    }

    // Pigeonholes: hundreds of them, all empty.
    const { holes } = barn;
    const size = 0.52;
    for (const s of [-1, 1]) {
      const [from, to] = holes;
      shell.box(COLORS.barnLight, [s * (WIDE - 0.3), 1.95, (from + to) / 2], [0.4, 3.4, to - from]);
      for (let d = from + size / 2 + 0.05; d < to - 0.2; d += size + 0.06) {
        for (let row = 0; row < 6; row++) {
          shell.box(COLORS.barnHole, [s * (WIDE - 0.51), 0.62 + row * 0.55, d], [0.03, size - 0.08, size - 0.06]);
          // A scrap of a name card, long faded.
          if (rnd() < 0.35) shell.box(COLORS.barnCard, [s * (WIDE - 0.53), 0.4 + row * 0.55, d], [0.02, 0.07, 0.24]);
        }
      }
    }
    const walls = shell.mesh(true, false);
    this.root.add(walls, roof.mesh(true, false));
    this.blocks.push(walls);

    // The hayloft on both sides, open in the middle.
    const loft = new Timber();
    const [near, far] = barn.loftFrom;
    for (const s of [-1, 1]) {
      for (let d = near + 0.4; d < far; d += 0.8) loft.box(plank(), [s * (WIDE + 2.3) / 2, barn.loft - 0.1, d], [WIDE - 2.3, 0.14, 0.77]);
      loft.box(COLORS.barnDark, [s * 2.35, barn.loft - 0.14, (near + far) / 2], [0.16, 0.28, far - near]);
      loft.box(COLORS.barnDark, [s * 2.45, barn.loft / 2, near + 0.15], [0.22, barn.loft, 0.22]);
    }
    // Hay on the loft, away from the edge. Bales and stalls below, one in front of every elf.
    const bale = (t: Timber, x: number, y: number, d: number, turn = 0) => {
      const [w, h, l] = [1.7, 0.8, 0.9];
      const add = (color: string, dx: number, sw: number, grow: number) => t.box(color, [x + dx, y + h / 2, d], [sw, h + grow, l + grow], [0, turn, 0]);
      add(COLORS.hay, 0, w, 0);
      for (const dx of [-0.45, 0.45]) add(COLORS.barnDark, dx, 0.07, 0.03);
    };
    for (const s of [-1, 1]) for (let d = near + 0.8; d < far - 0.5; d += 1.9) bale(loft, s * 4.3, barn.loft, d, Math.PI / 2);
    const upstairs = loft.mesh(true);
    this.root.add(upstairs);
    this.blocks.push(upstairs);

    const cover = new Timber();
    for (const { place, x, d } of barn.elves) {
      if (place === 'loft') continue;
      const at = d - 1;
      if (place === 'stall') {
        // Boards on two posts, with a feed sack over the edge.
        for (let i = 0; i < 4; i++) cover.box(plank(), [x, 0.2 + i * 0.36, at], [2.1, 0.33, 0.12]);
        for (const s of [-1, 1]) cover.box(COLORS.barnDark, [x + s * 1.05, 0.8, at], [0.18, 1.6, 0.2]);
        cover.box(COLORS.barnCard, [x + 0.45, 1.25, at - 0.02], [0.5, 0.5, 0.2]);
      } else {
        bale(cover, x, 0, at);
        // One more on top, off centre, brings the pile up to his chin.
        cover.box(COLORS.hay, [x, 1.12, at], [1.5, 0.66, 0.8]);
        for (const dx of [-0.4, 0.4]) cover.box(COLORS.barnDark, [x + dx, 1.12, at], [0.07, 0.69, 0.83]);
      }
    }
    // More hay where nobody hides, against the walls.
    for (const [x, d] of [[-4.1, 25.5], [4.1, 28.2], [-4, 17.5]]) bale(cover, x, 0, d, 0.3);
    const downstairs = cover.mesh(true);
    this.root.add(downstairs);
    this.blocks.push(downstairs);

    // Doors at both ends, two leaves each.
    for (const isBack of [false, true]) {
      for (const side of [-1, 1]) {
        const t = new Timber();
        for (let i = 0; i < 4; i++) t.box(plank(), [-side * (0.29 + i * 0.57), DOOR_HIGH / 2, 0], [0.55, DOOR_HIGH - 0.06, 0.12]);
        for (const y of [0.6, DOOR_HIGH - 0.6]) t.box(COLORS.barnDark, [-side * 1.14, y, 0.08], [2.2, 0.24, 0.1]).box(COLORS.barnDark, [-side * 1.14, y, -0.08], [2.2, 0.24, 0.1]);
        t.box(COLORS.barnDark, [-side * 1.14, DOOR_HIGH / 2, -0.08], [0.22, 3.6, 0.09], [0, 0, side * 0.55]);
        const m = t.mesh(true, false);
        const leaf = new Group();
        leaf.position.set(side * DOOR, 0, -(isBack ? back : front));
        leaf.add(m);
        this.root.add(leaf);
        this.leaves.push({ leaf, side, back: isBack });
        this.blocks.push(m);
      }
    }

    // Moonlight through the gaps: see-through sheets, no real lights.
    const beam = new MeshBasicMaterial({ color: LOOKS[1].moon, transparent: true, opacity: 0.075, side: DoubleSide, depthWrite: false, fog: false });
    for (let d = front + 2.5; d < back - 1; d += 2.7) {
      for (const lean of [0, 0.35]) {
        const sheet = new Mesh(new PlaneGeometry(0.55 + rnd() * 0.5, 9), beam);
        sheet.position.set(-1.4 + rnd() * 1.6, 3, -(d + lean));
        sheet.rotation.set(0, 0.25, -0.72);
        this.root.add(sheet);
      }
    }

    // A few pines beside the approach.
    const pine = createTreeGeometry(10, LOOKS[1]);
    for (const [x, d, s] of [[-7.5, 9, 1], [8, 10.5, 1.1], [-10.5, 12, 1.2], [11.5, 13, 1.2], [-6.6, 4.5, 0.85], [7, 5, 0.8], [-14, 14, 1.3], [15, 16, 1.3], [-18, 13, 1.1], [19, 14, 1.2]]) {
      const tree = new Mesh(pine, material);
      tree.position.set(x, 0, -d);
      tree.scale.setScalar(s);
      tree.castShadow = tree.receiveShadow = true;
      this.root.add(tree);
    }
  }

  update({ doors }: BarnRide) {
    for (const { leaf, side, back } of this.leaves) {
      const k = back ? doors.back : doors.front;
      // Swings wide, bounces once and stays. Always away from the sledge.
      const swing = k < 1 ? k * k * 1.08 : 1;
      leaf.rotation.y = -side * swing * 1.62;
    }
    this.root.updateMatrixWorld();
  }
}
