import {
  AlwaysStencilFunc, BufferGeometry, Color, DoubleSide, EqualStencilFunc, IncrementStencilOp, KeepStencilOp, Mesh, Object3D,
  ReplaceStencilOp, ShaderMaterial, Vector2, type Material,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLORS } from './palette';

const resolution = new Vector2(1, 1);
/** Line widths are given for a 1080-pixel-high screen. */
export function setOutlineResolution(width: number, height: number) {
  resolution.set((width / height) * 1080, 1080);
}

function hull(color: string, pixels: number) {
  return new ShaderMaterial({
    uniforms: { color: { value: new Color(color) }, pixels: { value: pixels }, resolution: { value: resolution } },
    vertexShader: `
      uniform float pixels; uniform vec2 resolution;
      void main() {
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec2 n = (projectionMatrix * vec4(normalMatrix * normal, 0.0)).xy;
        n = length(n) > 0.0001 ? normalize(n) : vec2(0.0);
        p.xy += n * pixels * 2.0 / resolution * p.w;
        gl_Position = p;
      }`,
    fragmentShader: `
      uniform vec3 color;
      void main() {
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
    side: DoubleSide,
    depthWrite: false,
    // Draw only where neither the elf nor the inner line has been drawn.
    stencilWrite: true,
    stencilFunc: EqualStencilFunc,
    stencilRef: 0,
    stencilZPass: KeepStencilOp,
  });
}

const navy = hull(COLORS.navy, 2.5);
const cream = hull(COLORS.cream, 5);
// The inner line marks its pixels by incrementing, so the outer line skips them.
navy.stencilZPass = IncrementStencilOp;

/** Thicker lines stand out better from the trees, whatever the colours. */
export function setOutlineStrength(strong: boolean) {
  navy.uniforms.pixels.value = strong ? 5 : 2.5;
  cream.uniforms.pixels.value = strong ? 11 : 5;
}

const smoothed = new Map<BufferGeometry, BufferGeometry>();
function smooth(geometry: BufferGeometry) {
  let g = smoothed.get(geometry);
  if (!g) {
    g = new BufferGeometry().setAttribute('position', geometry.attributes.position.clone());
    if (geometry.index) g.setIndex(geometry.index);
    g = mergeVertices(g, 1e-3);
    g.computeVertexNormals();
    smoothed.set(geometry, g);
  }
  return g;
}

function stencilled(material: Material) {
  const m = material.clone();
  m.stencilWrite = true;
  m.stencilFunc = AlwaysStencilFunc;
  m.stencilRef = 1;
  m.stencilZPass = ReplaceStencilOp;
  return m;
}

/** Navy-and-cream double line around everything in `root`. Returns a switch for it. */
export function addOutline(root: Object3D): (visible: boolean) => void {
  const sources: Mesh[] = [];
  root.traverse((o) => o instanceof Mesh && sources.push(o));
  const swaps = sources.map((mesh) => ({ mesh, plain: mesh.material as Material, marked: stencilled(mesh.material as Material) }));
  const hulls: Mesh[] = [];
  for (const mesh of sources) {
    [navy, cream].forEach((material, i) => {
      const line = new Mesh(smooth(mesh.geometry), material);
      line.renderOrder = 2 + i;
      hulls.push(line);
      mesh.add(line);
    });
  }
  let on = true;
  const set = (visible: boolean) => {
    if (visible === on) return;
    on = visible;
    for (const h of hulls) h.visible = visible;
    for (const s of swaps) {
      s.mesh.material = visible ? s.marked : s.plain;
      s.mesh.renderOrder = visible ? 1 : 0;
    }
  };
  set(false);
  return set;
}
