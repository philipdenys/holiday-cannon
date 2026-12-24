/** Placeholder sounds made from oscillators, so the prototype needs no audio files. */
export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  muted = false;

  /** Browsers only allow sound after a click, so call this from one. */
  unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.muted ? 0 : 0.35;
      this.out.connect(this.ctx.destination);
    }
    void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.out) this.out.gain.value = this.muted ? 0 : 0.35;
  }

  private tone(from: number, to: number, length: number, delay = 0, type: OscillatorType = 'triangle', volume = 0.5, pan = 0) {
    if (!this.ctx || !this.out) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const side = this.ctx.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(side).connect(this.out);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  /** The warning before an elf shows himself, heard from his side. */
  giggle(pan: number) {
    [0, 0.09, 0.18].forEach((d, i) => this.tone(880 + i * 130, 700 + i * 130, 0.08, d, 'triangle', 0.3, pan));
  }
  /** A raccoon's low chitter, nothing like a giggle. */
  chitter(pan: number) {
    [0, 0.06, 0.12, 0.2, 0.26].forEach((d, i) => this.tone(260 + (i % 2) * 60, 200, 0.045, d, 'sawtooth', 0.22, pan));
  }
  /** Hare's feet on the snow. */
  thump(pan: number) {
    [0, 0.12, 0.3, 0.42].forEach((d) => this.tone(130, 60, 0.07, d, 'sine', 0.7, pan));
  }
  /** An elf chased out of hiding. */
  yelp(pan: number) {
    this.tone(620, 1500, 0.16, 0, 'triangle', 0.5, pan);
    this.tone(1500, 1000, 0.12, 0.16, 'triangle', 0.35, pan);
  }
  /** A raccoon makes off with a parcel. */
  snatch() {
    [420, 340, 260].forEach((f, i) => this.tone(f, f * 0.8, 0.12, i * 0.09, 'sawtooth', 0.22));
  }
  /** Odile on the radio: a click, then a mumble with one beat per word. */
  radio(words: number) {
    this.tone(1800, 900, 0.03, 0, 'square', 0.1);
    for (let i = 0; i < words; i++) this.tone(210 + ((i * 37) % 70), 170 + ((i * 53) % 60), 0.1, 0.08 + i * 0.13, 'square', 0.1);
    this.tone(900, 1500, 0.03, 0.12 + words * 0.13, 'square', 0.08);
  }
  /** A branch lets go of its snow. */
  creak(pan: number) {
    this.tone(320, 480, 0.12, 0, 'sawtooth', 0.12, pan);
    this.tone(900, 180, 0.26, 0.05, 'triangle', 0.18, pan);
  }
  /** The snow lands. */
  flump(pan: number) {
    this.tone(150, 42, 0.24, 0, 'sine', 1, pan);
    this.tone(95, 50, 0.18, 0.05, 'triangle', 0.6, pan);
  }
  /** The inspector clears his throat: the coat took the parcel. */
  harrumph(pan: number) {
    this.tone(170, 120, 0.12, 0, 'sawtooth', 0.3, pan);
    this.tone(210, 95, 0.26, 0.15, 'sawtooth', 0.35, pan);
  }
  /** An elf slides down out of the coat. */
  slide(pan: number) {
    this.tone(1300, 260, 0.45, 0, 'triangle', 0.5, pan);
    this.tone(120, 60, 0.15, 0.4, 'sine', 0.8, pan);
  }
  /** The coat gives up, out of breath. */
  deflate() {
    this.tone(420, 70, 0.9, 0, 'sawtooth', 0.2);
  }
  fire() {
    this.tone(190, 48, 0.28, 0, 'sine', 1);
    this.tone(600, 120, 0.1, 0, 'square', 0.12);
  }
  hit() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, i * 0.05, 'triangle', 0.45));
  }
  delight() {
    this.tone(420, 900, 0.22, 0, 'triangle', 0.4);
    this.tone(900, 760, 0.25, 0.2, 'triangle', 0.35);
  }
  miss() {
    this.tone(210, 120, 0.14, 0, 'sine', 0.5);
  }
  /** The ring stamps shut. */
  stamp() {
    this.tone(150, 45, 0.2, 0, 'square', 0.5);
    this.tone(90, 40, 0.25, 0.02, 'sine', 1);
  }
  recover() {
    [784, 988, 1319].forEach((f, i) => this.tone(f, f, 0.16, i * 0.06, 'triangle', 0.4));
  }
  /** Sledge bells while it glides. */
  bells(seconds: number) {
    for (let t = 0; t < seconds - 0.3; t += 0.24) {
      this.tone(2100, 2050, 0.09, t, 'triangle', 0.13);
      this.tone(2650, 2600, 0.07, t + 0.05, 'triangle', 0.09);
    }
  }
  dry() {
    this.tone(140, 110, 0.06, 0, 'square', 0.15);
  }
  reload() {
    this.tone(170, 330, 0.5, 0.05, 'sawtooth', 0.07);
    this.tone(330, 150, 0.55, 0.55, 'sawtooth', 0.07);
    [0, 1, 2, 3, 4].forEach((i) => this.tone(240, 160, 0.07, 0.35 + i * 0.18, 'sine', 0.6));
  }
}
