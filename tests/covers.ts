import { Mesh } from 'three';
import { createBeltGeometry, createBridgeGeometry, createBuildingGeometry } from '../src/entities/Buildings';
import { createTreeGeometry } from '../src/entities/tree';
import type { Route } from '../src/game/route';

const pine = createTreeGeometry();

/** What stands in the way of a parcel in a region: pines, or the buildings that replace them. */
export const coversOf = (route: Route) =>
  route.stops.flatMap((s) => [
    ...s.trees.map((at, i) => {
      const kind = s.buildings?.[i];
      const m = new Mesh(kind ? createBuildingGeometry(kind) : pine);
      m.position.set(at.x, 0, at.z);
      if (kind) {
        m.rotation.y = Math.atan2(s.x - at.x, s.z - at.z);
        m.userData.crates = kind !== 'hollow' && kind !== 'post';
      }
      m.updateMatrixWorld();
      return m;
    }),
    ...(s.bridges ?? []).map((ends) => new Mesh(createBridgeGeometry(ends))),
    ...(s.belts ?? []).map((ends) => new Mesh(createBeltGeometry(ends))),
  ]);
