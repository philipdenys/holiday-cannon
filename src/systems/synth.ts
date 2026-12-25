/** Building blocks for sounds made in the browser: tones, noise, bells and small voices. Times in seconds. */

/** First three resonances of a mouth, in hertz. */
export type Vowel = [number, number, number];
export const VOWELS = {
  ee: [300, 2300, 3000],
  eh: [530, 1850, 2500],
  ah: [750, 1200, 2550],
  oh: [500, 880, 2500],
  oo: [320, 800, 2300],
} satisfies Record<string, Vowel>;

type Glide = number | number[];
type NoiseOptions = { type?: BiquadFilterType; freq: Glide; q?: number; vol: number; attack?: number };
type VoiceOptions = {
  /** Pitch, gliding through the list. */
  pitch: Glide;
  vowel: Vowel;
  /** The mouth moves to this vowel. */
  to?: Vowel;
  /** Above 1 for a small throat, below 1 for a large one. */
  size?: number;
  vol: number;
  /** 0 to 1: how much air is in it. */
  breath?: number;
  attack?: number;
  vibrato?: number;
};

const list = (g: Glide) => (Array.isArray(g) ? g : [g]);

function glide(param: AudioParam, values: Glide, t: number, length: number) {
  const v = list(values);
  param.setValueAtTime(v[0], t);
  for (let i = 1; i < v.length; i++) param.exponentialRampToValueAtTime(v[i], t + (length * i) / (v.length - 1));
}

export class Synth {
  private master: GainNode;
  private echo: ConvolverNode;
  private hiss: AudioBuffer;

  constructor(readonly ctx: BaseAudioContext, volume: number) {
    this.master = ctx.createGain();
    this.master.gain.value = volume;
    // Keeps a busy moment from distorting.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    // Rounds off whatever still gets past it: straight up to 0.6, never above 1.
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const x = (i / 1024 - 1) * 3;
      const over = Math.abs(x) - 0.6;
      return over <= 0 ? x : Math.sign(x) * (0.6 + 0.38 * Math.tanh(over / 0.38));
    });
    const down = ctx.createGain();
    down.gain.value = 1 / 3;
    this.master.connect(limiter).connect(down).connect(ceiling).connect(ctx.destination);

    this.hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // A short, soft echo: a clearing between snowy trees swallows most of it.
    this.echo = ctx.createConvolver();
    const room = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.9), ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const r = room.getChannelData(c);
      let soft = 0;
      for (let i = 0; i < r.length; i++) {
        soft += (Math.random() * 2 - 1 - soft) * 0.25;
        r[i] = i < ctx.sampleRate * 0.03 ? 0 : soft * Math.exp((-6 * i) / r.length);
      }
    }
    this.echo.buffer = room;
    this.echo.connect(this.master);
  }

  set volume(v: number) {
    this.master.gain.value = v;
  }

  /** A place for one sound: its level, its side (-1 left, 1 right) and how much it echoes. */
  strip(level: number, pan = 0, echo = 0.25): GainNode {
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    const side = this.ctx.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    gain.connect(side).connect(this.master);
    if (echo) {
      const send = this.ctx.createGain();
      send.gain.value = echo;
      side.connect(send).connect(this.echo);
    }
    return gain;
  }

  /** Now, plus a moment so that no attack is ever cut off. */
  private get now() {
    return this.ctx.currentTime + 0.01;
  }

  /** `sustain` is how much of the length it holds before it dies away. */
  private envelope(out: AudioNode, t: number, length: number, vol: number, attack: number, sustain = 0) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    const top = t + Math.min(attack, length * 0.6);
    g.gain.exponentialRampToValueAtTime(vol, top);
    if (sustain) g.gain.exponentialRampToValueAtTime(vol * 0.75, Math.max(top + 0.001, t + length * sustain));
    g.gain.exponentialRampToValueAtTime(sustain ? vol * 0.01 : 0.0001, t + length);
    g.connect(out);
    return g;
  }

  tone(out: AudioNode, at: number, length: number, freq: Glide, vol: number, type: OscillatorType = 'sine', attack = 0.005, vibrato = 0) {
    const t = this.now + at;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    glide(osc.frequency, freq, t, length);
    if (vibrato) this.wobble(osc.frequency, t, length, 6.5, list(freq)[0] * vibrato);
    osc.connect(this.envelope(out, t, length, vol, attack));
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  noise(out: AudioNode, at: number, length: number, { type = 'bandpass', freq, q = 0.8, vol, attack = 0.003 }: NoiseOptions) {
    const t = this.now + at;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    glide(filter.frequency, freq, t, length);
    this.air(t, length).connect(filter).connect(this.envelope(out, t, length, vol, attack));
  }

  /** Something struck: partials given as [ratio, loudness], the higher ones dying first. */
  ring(out: AudioNode, at: number, freq: number, partials: number[][], length: number, vol: number) {
    for (const [ratio, loud] of partials) this.tone(out, at, length / Math.sqrt(ratio), freq * ratio, vol * loud, 'sine', 0.002);
  }

  /** A buzz shaped by a mouth. */
  voice(out: AudioNode, at: number, length: number, { pitch, vowel, to = vowel, size = 1, vol, breath = 0.15, attack = 0.02, vibrato = 0 }: VoiceOptions) {
    const t = this.now + at;
    // The mouth lets little through, hence the boost.
    const env = this.envelope(out, t, length, vol * 4, attack, 0.7);
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    glide(osc.frequency, pitch, t, length);
    if (vibrato) this.wobble(osc.frequency, t, length, 7, list(pitch)[0] * vibrato);
    const buzz = this.ctx.createGain();
    buzz.gain.value = 1 - breath;
    osc.connect(buzz);
    const air = this.ctx.createGain();
    air.gain.value = breath * 1.6;
    this.air(t, length).connect(air);
    vowel.forEach((f, i) => {
      const mouth = this.ctx.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.Q.value = [4, 8, 10][i];
      glide(mouth.frequency, [f * size, to[i] * size], t, length);
      const loud = this.ctx.createGain();
      loud.gain.value = [1, 0.7, 0.35][i];
      buzz.connect(mouth);
      air.connect(mouth);
      mouth.connect(loud).connect(env);
    });
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  /** Wind that never stops. Returns a way to make it die down or come back: 0 to 1. */
  wind(level: number) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.hiss;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    // Two slow swells that rarely line up.
    for (const [speed, param, depth] of [[0.07, filter.frequency, 170], [0.113, gain.gain, level * 0.5]] as const) {
      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = speed;
      const amount = this.ctx.createGain();
      amount.gain.value = depth;
      lfo.connect(amount).connect(param);
      lfo.start();
    }
    const hush = this.ctx.createGain();
    src.connect(filter).connect(gain).connect(hush).connect(this.master);
    src.start();
    return (strength: number) => hush.gain.setTargetAtTime(strength, this.ctx.currentTime, 0.5);
  }

  private air(t: number, length: number) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.hiss;
    src.loop = true;
    src.start(t, Math.random() * 1.5);
    src.stop(t + length + 0.02);
    return src;
  }

  private wobble(param: AudioParam, t: number, length: number, speed: number, depth: number) {
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = speed;
    const amount = this.ctx.createGain();
    amount.gain.value = depth;
    lfo.connect(amount).connect(param);
    lfo.start(t);
    lfo.stop(t + length + 0.02);
  }
}
