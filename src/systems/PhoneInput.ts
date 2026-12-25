import type { AimInput } from './InputController';

const part = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : null);

/** What the start page needs to know about the phone. */
export type PhoneStatus = { link: string; qr: string; on: boolean };

/** Lets a phone move the same aim as the mouse; whichever moved last has it. */
export class PhoneInput {
  readonly status: PhoneStatus = { link: '', qr: '', on: false };
  onStatus = () => {};

  constructor(private input: AimInput) {
    this.connect();
  }

  private connect() {
    const ws = new WebSocket(`ws://${location.host}/phone-relay`);
    ws.onmessage = (e) => this.receive(JSON.parse(e.data));
    ws.onclose = () => {
      this.setPhone(false);
      setTimeout(() => this.connect(), 1000);
    };
  }

  private receive(m: Record<string, unknown>) {
    if (m.t === 'link') {
      this.status.link = String(m.link);
      this.status.qr = String(m.qr);
      return this.onStatus();
    }
    if (m.t === 'phone') return this.setPhone(!!m.on);
    const [x, y] = [part(m.x), part(m.y)];
    // A shot brings its own aim along, so it goes where the phone pointed.
    if (x !== null && y !== null) Object.assign(this.input.aim, { x, y });
    if (m.t === 'fire') {
      this.input.held = true;
      this.input.onFire();
    }
    if (m.t === 'release') this.input.held = false;
    if (m.t === 'reload') this.input.onReload();
    if (m.t === 'pause') this.input.onPause();
  }

  private setPhone(on: boolean) {
    if (this.status.on && !on) {
      this.input.held = false;
      this.input.onLost();
    }
    this.status.on = on;
    this.onStatus();
  }
}
