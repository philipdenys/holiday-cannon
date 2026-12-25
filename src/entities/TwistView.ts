import { CylinderGeometry, Group, Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { CONFIG, type ElfKind } from '../game/config';
import type { Stop } from '../game/route';
import type { Shot, Twist } from '../game/Twist';
import { COLORS } from '../scene/palette';
import { createHead } from './ElfView';
import { ball, box, clamp, mesh } from './parts';
import type { ThimbleView } from './ThimbleView';

const torso = new CylinderGeometry(0.19, 0.3, 0.42, 8);
const UP = new Vector3(0, 1, 0);
type Pose = { position: Vector3; turn: Quaternion };

/** Whoever held up one of the hats, without the stick. */
function createVillager(kind: ElfKind) {
  const g = new Group();
  const { head, tongue, mouth } = createHead(kind);
  tongue.visible = mouth.visible = false;
  head.position.y = 0.86;
  g.add(head, mesh(torso, COLORS.elfCoat, 0, 0.38, 0));
  for (const s of [-1, 1]) {
    g.add(mesh(box, COLORS.leather, s * 0.12, 0.07, 0.04, 0.17, 0.14, 0.25), mesh(ball, COLORS.leather, s * 0.2, 0.42, 0.22, 0.09));
  }
  g.scale.setScalar(CONFIG.elf.scale * (kind === 'skitter' ? 0.75 : 1));
  return g;
}

/** Points the camera during the twist. The sledge stays where it is while the view leaves it. */
export class TwistView {
  readonly root = new Group();
  /** Stands in for the camera: cannon and Button hang here until the view comes back. */
  readonly sledge = new Group();
  private rest: Pose;
  private villagers: { view: Group; from: Vector3; to: Vector3; delay: number }[];

  constructor(private twist: Twist, private thimble: ThimbleView, camera: PerspectiveCamera, stop: Stop) {
    camera.updateMatrixWorld();
    this.rest = { position: camera.position.clone(), turn: camera.quaternion.clone() };
    this.sledge.position.copy(camera.position);
    this.sledge.quaternion.copy(camera.quaternion);
    this.sledge.updateMatrixWorld();
    this.root.add(this.sledge);
    this.villagers = CONFIG.twist.villagers.map(({ cover, side, kind }, i) => {
      const { ax, az, rx, rz } = stop.frames[cover];
      const view = createVillager(kind);
      const from = new Vector3(ax, 0, az);
      const to = new Vector3(ax + rx * side * 2.6, 0, az + rz * side * 2.6);
      view.rotation.y = Math.atan2(stop.x - to.x, stop.z - to.z);
      view.visible = false;
      this.root.add(view);
      return { view, from, to, delay: i * 0.22 };
    });
  }

  update() {
    const { twist } = this;
    for (const { view, from, to, delay } of this.villagers) {
      const k = clamp((twist.t - CONFIG.twist.faces - delay) / 0.6);
      view.visible = k > 0;
      view.position.lerpVectors(from, to, k * (2 - k));
    }
  }

  /** False when the normal view applies. */
  aim(camera: PerspectiveCamera) {
    const { shot, glide } = this.twist;
    if (shot === 'clearing') return false;
    const to = this.pose(shot);
    const from = shot === 'label' ? this.rest : shot === 'face' ? this.pose('label') : to;
    camera.position.lerpVectors(from.position, to.position, glide);
    camera.quaternion.slerpQuaternions(from.turn, to.turn, glide);
    camera.updateMatrixWorld();
    return true;
  }

  private pose(shot: Shot): Pose {
    if (shot === 'label') {
      const { at, out, up } = this.thimble.labelPose;
      return this.look(at.clone().addScaledVector(out, 0.72), at, up);
    }
    if (shot === 'face') {
      const { at, out } = this.thimble.facePose;
      return this.look(at.clone().addScaledVector(out, 1.9).add(new Vector3(0, 0.12, 0)), at, UP);
    }
    const place = CONFIG.twist.views[shot as 'button' | 'rack'];
    if (!place) return this.rest;
    const inWorld = ([x, y, z]: number[]) => this.sledge.localToWorld(new Vector3(x, y, z));
    return this.look(inWorld(place.from), inWorld(place.at), UP);
  }

  private look(position: Vector3, at: Vector3, up: Vector3): Pose {
    return { position, turn: new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(position, at, up)) };
  }
}
