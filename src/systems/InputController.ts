/** What the game needs from any controller. A phone joins in through `PhoneInput`. */
export interface AimInput {
  /** Aim position, -1 to 1 on both axes, y up. */
  readonly aim: { x: number; y: number };
  /** The fire button is down. A phone only taps. */
  readonly held: boolean;
  onFire: () => void;
  onReload: () => void;
  onPause: () => void;
  onMute: () => void;
  /** Picks the first or second answer in a conversation: 0 or 1. */
  onChoose: (reply: number) => void;
  /** The controller dropped out, so the player cannot aim any more. */
  onLost: () => void;
}

export class MouseInput implements AimInput {
  readonly aim = { x: 0, y: 0 };
  held = false;
  onFire = () => {};
  onReload = () => {};
  onPause = () => {};
  onMute = () => {};
  onChoose: (reply: number) => void = () => {};
  onLost = () => {};

  constructor(surface: HTMLElement) {
    const move = (e: PointerEvent) => {
      this.aim.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.aim.y = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener('pointermove', move);
    surface.addEventListener('pointerdown', (e) => {
      move(e);
      if (e.button !== 0) return;
      this.held = true;
      this.onFire();
    });
    for (const end of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(end, () => (this.held = false));
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      if (e.code === 'KeyR') this.onReload();
      if (e.code === 'Escape' || e.code === 'KeyP') this.onPause();
      if (e.code === 'KeyM') this.onMute();
      if (e.code === 'Digit1' || e.code === 'Digit2') this.onChoose(Number(e.code.at(-1)) - 1);
    });
  }
}
