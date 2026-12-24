import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-700.css';
import './ui/style.css';
import { PCFShadowMap, WebGLRenderer } from 'three';
import { Game } from './game/Game';
import { MouseInput } from './systems/InputController';
import { Sound } from './systems/Sound';

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;

const game = new Game(renderer, new MouseInput(canvas), new Sound());
let last = performance.now();
renderer.setAnimationLoop((now) => {
  // A long pause between frames must not let an elf skip past the player.
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  game.update(dt);
});

if (import.meta.env.DEV) Object.assign(window, { game });
