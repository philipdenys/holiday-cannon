import { CONFIG } from '../game/config';
import type { Who } from '../game/conversations';
import { Synth, VOWELS } from './synth';

const VOLUME = 0.8;
/** Loudness per sound. Cues the player must react to are the loudest after the cannon. */
const LEVELS = {
  doors: 2.6, hay: 4.6, snort: 0.79, rustle: 3, scratch: 5, cardboard: 5.1, topple: 3.7, brace: 0.46, squeak: 1.5, clang: 0.97, clunk: 1.6, jam: 1.1, squeal: 0.5, announce: 0.44, jingle: 1, chatter: 0.37, syllable: 0.4, giggle: 1, laugh: 0.45, gasp: 1, hail: 1, chitter: 0.88, hoot: 0.88, snuffle: 0.88, thump: 1.8, yelp: 0.51, snatch: 0.62, radio: 0.44, creak: 1.4, flump: 4.7, harrumph: 0.83, slide: 0.96, deflate: 1.3, fire: 2.3, hit: 1.2,
  tear: 1.1, delight: 0.37, miss: 6.5, stamp: 2.8, recover: 1, express: 1, bells: 0.67, dry: 0.98, reload: 1, finish: 0.85, hum: 0.5, power: 1.6, title: 0.6,
};

export type Cue = keyof typeof LEVELS;

const GLOCKENSPIEL = [[1, 1], [2.76, 0.35], [5.4, 0.12]];
const SLEIGH_BELL = [[1, 1], [1.52, 0.7], [2.34, 0.5], [3.1, 0.3]];
const WOOD = [[1, 1], [2.4, 0.4], [4.1, 0.15]];
/** A major pentatonic scale, so every combination sounds friendly. */
const SCALE = [784, 880, 988, 1175, 1319, 1568];
const { ee, eh, ah, oh, oo } = VOWELS;

/** `size` is that of the throat, `swing` how much the pitch moves about. */
const VOICES: Record<Who, { pitch: number; size: number; swing: number; length: number; pan: number }> = {
  Button: { pitch: 390, size: 1.25, swing: 0.16, length: 0.12, pan: -0.4 },
  Tove: { pitch: 215, size: 1.05, swing: 0.04, length: 0.13, pan: 0.4 },
  Odile: { pitch: 190, size: 0.98, swing: 0.09, length: 0.15, pan: -0.4 },
  Hobb: { pitch: 128, size: 0.9, swing: 0.05, length: 0.12, pan: -0.4 },
  Thimble: { pitch: 275, size: 1.15, swing: 0.07, length: 0.13, pan: -0.4 },
  Brindle: { pitch: 165, size: 1.1, swing: 0.22, length: 0.17, pan: -0.4 },
  Inspector: { pitch: 300, size: 0.85, swing: 0.2, length: 0.15, pan: -0.4 },
};

const vary = (amount: number) => 1 + (Math.random() * 2 - 1) * amount;

/** Every sound in the game, made on the spot. No audio files. Positions run from -1, left, to 1, right. */
export class Sound {
  private synth: Synth | null = null;
  /** 0 is a night without wind. */
  wind: (strength: number) => void = () => {};
  /** Hears about every sound, also while they are switched off. */
  onCue: (cue: Cue, pan: number) => void = () => {};
  private level = 1;

  constructor(private createContext: () => BaseAudioContext = () => new AudioContext()) {}

  /** Browsers only allow sound after a click, so call this from one. */
  unlock() {
    if (!this.synth) {
      this.synth = new Synth(this.createContext(), VOLUME * this.level);
      this.wind = this.synth.wind(0.03);
    }
    const { ctx } = this.synth;
    if (ctx instanceof AudioContext) void ctx.resume();
  }

  /** From 0, off, to 1. */
  set volume(level: number) {
    this.level = level;
    if (this.synth) this.synth.volume = VOLUME * level;
  }

  private play(name: Cue, pan: number, echo: number, make: (s: Synth, out: AudioNode) => void) {
    this.onCue(name, pan);
    if (this.synth) make(this.synth, this.synth.strip(LEVELS[name], pan, echo));
  }

  // --- Elves ---

  /** "Hee-hee-hee!" The warning before an elf shows himself, heard from his side. */
  giggle(pan: number) {
    this.play('giggle', pan, 0.3, (s, out) => {
      const pitch = 540 * vary(0.12);
      const count = Math.random() < 0.5 ? 3 : 4;
      for (let i = 0; i < count; i++) {
        const p = pitch * (1.12 - i * 0.07) * vary(0.02);
        s.noise(out, i * 0.105, 0.035, { freq: 3600, vol: 0.12 });
        s.voice(out, i * 0.105 + 0.02, 0.085, { pitch: [p, p * 1.18, p * 0.92], vowel: ee, size: 1.2, vol: 0.9, breath: 0.2, attack: 0.012 });
      }
    });
  }

  /** Eight high ha's that run down, and a squeal for breath. */
  laugh(pan: number) {
    this.play('laugh', pan, 0.3, (s, out) => {
      const pitch = 560 * vary(0.08);
      for (let i = 0; i < 8; i++) {
        const p = pitch * (1.25 - i * 0.055) * vary(0.02);
        s.noise(out, i * 0.125, 0.04, { freq: 3000, vol: 0.14 });
        s.voice(out, i * 0.125 + 0.02, 0.095, { pitch: [p * 1.1, p * 1.2, p * 0.85], vowel: i % 4 === 3 ? ee : ah, size: 1.2, vol: 0.9, breath: 0.25, attack: 0.012 });
      }
      s.voice(out, 1.05, 0.16, { pitch: [pitch * 1.1, pitch * 1.7], vowel: ee, size: 1.2, vol: 0.4, breath: 0.6, attack: 0.06 });
    });
  }

  /** "Hh-uh!" A sharp breath in: the same warning as the giggle, from someone who is afraid. */
  gasp(pan: number) {
    this.play('gasp', pan, 0.3, (s, out) => {
      const p = 430 * vary(0.1);
      s.noise(out, 0, 0.2, { freq: [1700, 3000], q: 1.1, vol: 0.6, attack: 0.09 });
      s.voice(out, 0.06, 0.16, { pitch: [p, p * 1.5], vowel: eh, to: ah, size: 1.2, vol: 0.6, breath: 0.6, attack: 0.06 });
      s.voice(out, 0.3, 0.12, { pitch: [p * 1.25, p * 0.9], vowel: oo, size: 1.2, vol: 0.55, breath: 0.4, vibrato: 0.05 });
    });
  }

  /** "Yoo-hoo!" The same warning, from someone who wants to be seen. */
  hail(pan: number) {
    this.play('hail', pan, 0.35, (s, out) => {
      const p = 470 * vary(0.12);
      s.voice(out, 0, 0.17, { pitch: [p, p * 1.35], vowel: ee, to: oo, size: 1.2, vol: 0.95, breath: 0.15, attack: 0.02 });
      s.voice(out, 0.2, 0.32, { pitch: [p * 1.5, p * 1.55, p * 1.12], vowel: oo, to: oh, size: 1.2, vol: 1, breath: 0.15, attack: 0.03, vibrato: 0.03 });
    });
  }

  /** Three quick rising bells: a Skitter is about to show himself. */
  jingle(pan: number) {
    this.play('jingle', pan, 0.3, (s, out) => {
      [0, 0.07, 0.14, 0.24].forEach((at, i) => s.ring(out, at, [2093, 2349, 2794, 3136][i] * vary(0.01), SLEIGH_BELL, 0.2, 0.5));
    });
  }

  /** "Eee-urr": the rusty handle of a Wick's lantern, just before he looks out. */
  squeak(pan: number) {
    this.play('squeak', pan, 0.3, (s, out) => {
      const p = 1250 * vary(0.05);
      s.tone(out, 0, 0.26, [p, p * 1.45, p * 1.3], 0.5, 'triangle', 0.05, 0.05);
      s.noise(out, 0.02, 0.24, { freq: [2600, 3600], q: 6, vol: 0.5, attack: 0.08 });
      s.tone(out, 0.36, 0.34, [p * 1.2, p * 0.78], 0.45, 'triangle', 0.06, 0.05);
      s.noise(out, 0.38, 0.3, { freq: [3200, 2000], q: 6, vol: 0.4, attack: 0.1 });
    });
  }

  /** A parcel knocks against a street lantern, which creaks to and fro. */
  clang(pan: number) {
    this.play('clang', pan, 0.35, (s, out) => {
      s.noise(out, 0, 0.05, { freq: 2200, vol: 0.5 });
      s.ring(out, 0, 620 * vary(0.03), SLEIGH_BELL, 0.9, 0.6);
      [0.35, 0.8, 1.25].forEach((at, i) => s.tone(out, at, 0.2, i % 2 ? [900, 700] : [700, 900], 0.12 - i * 0.03, 'triangle', 0.05, 0.05));
    });
  }

  /** Two iron feet: clunk-clunk. A Frank is on the march. */
  clunk(pan: number) {
    this.play('clunk', pan, 0.2, (s, out) => {
      [0, 0.16].forEach((at, i) => {
        s.tone(out, at, 0.1, i ? [150, 70] : [190, 85], 0.8);
        s.ring(out, at, i ? 330 : 410, [[1, 1], [2.7, 0.5], [4.6, 0.2]], 0.09, 0.45);
        s.noise(out, at, 0.04, { type: 'lowpass', freq: 1600, vol: 0.4 });
      });
    });
  }

  /** Paper goes into the works: a crunch, a spring that lets go, and a bell nobody rang. */
  jam(pan: number) {
    this.play('jam', pan, 0.3, (s, out) => {
      for (let i = 0; i < 4; i++) s.noise(out, i * 0.05, 0.05, { freq: 1500 + i * 400, q: 1.5, vol: 0.6 });
      for (let i = 0; i < 6; i++) s.tone(out, 0.2 + i * 0.075, 0.09, i % 2 ? [260, 420] : [420, 260], 0.45 * (1 - i / 8), 'triangle', 0.005);
      s.ring(out, 0.24, 1568, GLOCKENSPIEL, 0.8, 0.5);
    });
  }

  /** The loudspeakers howl for a moment, and click off. */
  squeal() {
    this.play('squeal', 0, 0.45, (s, out) => {
      s.tone(out, 0, 0.42, [900, 1750, 1500], 0.3, 'sine', 0.1, 0.04);
      s.noise(out, 0.45, 0.05, { freq: 1500, vol: 0.9 });
    });
  }

  /** Hobb over the loudspeakers in the yard: thin, clipped, and it echoes off the walls. */
  announce(words: number) {
    this.play('announce', 0, 0.6, (s, out) => {
      const thin = s.ctx.createBiquadFilter();
      thin.type = 'bandpass';
      thin.frequency.value = 1100;
      thin.Q.value = 0.6;
      thin.connect(out);
      const mouth = [eh, ah, ee, oh, eh];
      for (let i = 0; i < words; i++) {
        const p = VOICES.Hobb.pitch * vary(0.07);
        s.voice(thin, i * 0.17, 0.12, { pitch: [p, p * 0.94], vowel: mouth[i % 5], to: mouth[(i + 2) % 5], size: VOICES.Hobb.size, vol: 1, breath: 0.15 });
      }
    });
  }

  /** "Pff-hnk": a Hatstand trying not to laugh. It comes from where he really is. */
  snort(pan: number) {
    this.play('snort', pan, 0.25, (s, out) => {
      const p = 300 * vary(0.08);
      s.noise(out, 0, 0.1, { freq: 1800, q: 1.2, vol: 0.5, attack: 0.02 });
      s.voice(out, 0.09, 0.09, { pitch: [p, p * 0.7], vowel: oo, size: 1.15, vol: 0.9, breath: 0.6 });
      s.noise(out, 0.22, 0.08, { freq: 1500, q: 1.2, vol: 0.45, attack: 0.02 });
      s.voice(out, 0.29, 0.13, { pitch: [p * 1.2, p * 0.75], vowel: oo, to: eh, size: 1.15, vol: 1, breath: 0.6 });
    });
  }

  /** "Crrk-crrrk": cardboard under too much weight. A Stacker is about to move. */
  cardboard(pan: number) {
    this.play('cardboard', pan, 0.3, (s, out) => {
      for (const [start, count] of [[0, 9], [0.3, 13]]) {
        for (let i = 0; i < count; i++) {
          const at = start + i * 0.024 * vary(0.25);
          s.noise(out, at, 0.028, { freq: 1150 + i * 70 + Math.random() * 250, q: 2.5, vol: 0.6 + 0.4 * Math.random(), attack: 0.003 });
          s.tone(out, at, 0.02, [420 + i * 14, 300], 0.2, 'triangle');
        }
      }
    });
  }

  /** A whole tower of parcels comes down, one after the other. */
  topple(pan: number) {
    this.play('topple', pan, 0.4, (s, out) => {
      [0.05, 0.17, 0.27, 0.42].forEach((at, i) => {
        s.tone(out, at, 0.13, [290 - i * 30, 110], 0.45);
        s.noise(out, at, 0.08, { freq: 900 - i * 90, q: 0.8, vol: 1 });
        s.noise(out, at + 0.03, 0.05, { freq: 2600, q: 1.2, vol: 0.4 });
      });
    });
  }

  /** Hundreds of paper labels shaken at once. */
  rustle(pan: number) {
    this.play('rustle', pan, 0.2, (s, out) => {
      for (let i = 0; i < 14; i++) s.noise(out, i * 0.05 + Math.random() * 0.03, 0.05, { freq: 3400 + Math.random() * 2600, q: 1.3, vol: (0.7 - i * 0.04) * (0.5 + Math.random() * 0.5), attack: 0.008 });
    });
  }

  /** A pen on paper, one letter long. */
  scratch() {
    this.play('scratch', 0, 0.1, (s, out) => {
      const f = 2600 * vary(0.25);
      s.noise(out, 0, 0.07, { freq: [f, f * 1.4], q: 2.5, vol: 0.5, attack: 0.02 });
      if (Math.random() < 0.6) s.noise(out, 0.08, 0.05, { freq: [f * 1.3, f * 0.9], q: 2.5, vol: 0.35, attack: 0.015 });
    });
  }

  /** Big old barn doors: a groan of hinges, then both leaves bang against the wall. */
  doors(pan: number) {
    this.play('doors', pan, 0.5, (s, out) => {
      s.tone(out, 0, 0.42, [170, 230, 140], 0.16, 'sawtooth', 0.08, 0.06);
      s.noise(out, 0.02, 0.4, { freq: [700, 1100], q: 7, vol: 0.5, attack: 0.08 });
      for (const at of [0.44, 0.53]) {
        s.tone(out, at, 0.22, [120, 52], 0.9);
        s.noise(out, at, 0.1, { type: 'lowpass', freq: 1400, vol: 0.7 });
      }
    });
  }

  /** A parcel thuds into a bale of hay. */
  hay(pan: number) {
    this.play('hay', pan, 0.15, (s, out) => {
      s.tone(out, 0, 0.12, [110, 60], 0.5);
      for (let i = 0; i < 7; i++) s.noise(out, i * 0.03, 0.05, { freq: 2300 + Math.random() * 1500, q: 1, vol: 0.5 - i * 0.05, attack: 0.006 });
    });
  }

  /** Button talks: small, quick and never quite a whisper. */
  chatter(words: number, who: 'Button' | 'Thimble' = 'Button') {
    const { pitch, size } = VOICES[who];
    // Thimble calls from somewhere among the trees.
    const [pan, echo] = who === 'Button' ? [-0.4, 0.05] : [0.5, 0.5];
    this.play('chatter', pan, echo, (s, out) => {
      const mouth = [ee, ah, oh, eh, oo];
      for (let i = 0; i < words; i++) {
        const p = pitch * vary(0.14);
        s.voice(out, i * 0.15 * vary(0.05), 0.12, { pitch: [p, p * vary(0.2)], vowel: mouth[Math.floor(Math.random() * 5)], to: mouth[Math.floor(Math.random() * 5)], size, vol: 0.8, breath: 0.25 });
      }
    });
  }

  /** One word in a conversation: everyone has a pitch and a temper of their own. */
  syllable(who: Who) {
    const { pitch, size, swing, length, pan } = VOICES[who];
    this.play('syllable', pan, 0.05, (s, out) => {
      const mouth = [ee, ah, oh, eh, oo];
      const any = () => mouth[Math.floor(Math.random() * 5)];
      const p = pitch * vary(swing);
      s.voice(out, 0, length, { pitch: [p, p * vary(swing)], vowel: any(), to: any(), size, vol: 0.8, breath: 0.2 });
    });
  }

  /** "Waah!" An elf chased out of hiding, or falling over. */
  yelp(pan: number) {
    this.play('yelp', pan, 0.3, (s, out) => {
      const p = 480 * vary(0.08);
      s.voice(out, 0, 0.34, { pitch: [p, p * 2, p * 1.3], vowel: oo, to: ah, size: 1.2, vol: 1, breath: 0.12 });
    });
  }

  /** He opens his present: "Ooooh!" and a happy squeak. */
  delight() {
    this.play('delight', 0, 0.3, (s, out) => {
      const p = 420 * vary(0.1);
      s.voice(out, 0, 0.42, { pitch: [p, p * 1.65, p * 1.4], vowel: oo, to: oh, size: 1.2, vol: 1, breath: 0.12, attack: 0.05, vibrato: 0.02 });
      s.voice(out, 0.46, 0.09, { pitch: [p * 1.8, p * 2.1], vowel: ee, size: 1.2, vol: 0.7 });
      s.voice(out, 0.58, 0.16, { pitch: [p * 2, p * 2.4, p * 1.9], vowel: ee, size: 1.2, vol: 0.7 });
    });
  }

  /** Wrapping paper torn open. */
  tear() {
    this.play('tear', 0, 0.12, (s, out) => {
      for (let i = 0; i < 9; i++) s.noise(out, i * 0.028 + Math.random() * 0.012, 0.04, { freq: 2400 + i * 260, q: 1.4, vol: 0.4 + Math.random() * 0.5 });
      s.noise(out, 0.02, 0.28, { type: 'highpass', freq: [2500, 5200], vol: 0.25, attack: 0.05 });
    });
  }

  // --- The cannon, Auntie: she wheezes, hiccups and sulks when empty ---

  /** A deep pop with a puff of air. The emptier she is, the higher her hiccup. */
  fire(left: number = CONFIG.cannon.magazine) {
    this.play('fire', 0, 0.35, (s, out) => {
      s.tone(out, 0, 0.26, [170 * vary(0.04), 46], 1, 'sine', 0.003);
      s.tone(out, 0, 0.14, [430, 120], 0.6, 'triangle', 0.002);
      s.noise(out, 0, 0.16, { type: 'lowpass', freq: [3200, 400], vol: 1 });
      const p = 215 * (1 + (CONFIG.cannon.magazine - left) * 0.13);
      s.voice(out, 0.13, 0.1, { pitch: [p, p * 1.7], vowel: oh, to: ee, vol: 0.4, breath: 0.35 });
    });
  }

  /** Empty: a sulky "hmph". */
  dry() {
    this.play('dry', 0, 0.1, (s, out) => {
      s.ring(out, 0, 240, WOOD, 0.08, 0.5);
      s.voice(out, 0.03, 0.17, { pitch: [190, 135], vowel: oh, to: oo, vol: 0.7, breath: 0.5 });
    });
  }

  /** A long breath in while five parcels drop into place, then a satisfied clunk just as she is ready. `speed` below 1 is a slower game. */
  reload(speed = 1) {
    this.play('reload', 0, 0.15, (s, out) => {
      const { magazine } = CONFIG.cannon;
      const reload = CONFIG.cannon.reload / speed;
      s.noise(out, 0, reload * 0.86, { freq: [420, 1500], q: 3, vol: 0.45, attack: 0.7 });
      s.voice(out, 0.05, reload * 0.8, { pitch: [150, 260], vowel: oo, to: ee, vol: 0.12, breath: 0.8, attack: 0.6, vibrato: 0.05 });
      for (let i = 0; i < magazine; i++) {
        const at = 0.18 + (i * (reload - 0.45)) / magazine;
        s.ring(out, at, 170 + i * 18, WOOD, 0.09, 0.7);
        s.noise(out, at, 0.05, { type: 'lowpass', freq: 1500, vol: 0.4 });
      }
      s.ring(out, reload - 0.08, 330, WOOD, 0.13, 0.9);
      s.ring(out, reload - 0.02, 1180, GLOCKENSPIEL, 0.3, 0.16);
    });
  }

  // --- What a parcel does ---

  /** Delivered: a soft thud, paper, and a chime that climbs with the combo. */
  hit(streak = 1) {
    this.play('hit', 0, 0.35, (s, out) => {
      s.tone(out, 0, 0.12, [210, 80], 0.7);
      s.noise(out, 0, 0.09, { freq: 1900, vol: 0.5 });
      const from = Math.min(streak, 4) - 1;
      [0, 1, 2].forEach((i) => s.ring(out, 0.03 + i * 0.065, SCALE[from + i], GLOCKENSPIEL, 0.55, 0.42));
    });
  }

  /** Into the snow, or into the branches of a tree. */
  miss(tree = false) {
    this.play('miss', 0, 0.1, (s, out) => {
      s.noise(out, 0, 0.16, { type: 'lowpass', freq: [900, 200], vol: 1 });
      if (tree) for (let i = 0; i < 6; i++) s.noise(out, 0.03 + i * 0.035, 0.05, { freq: 3000 + Math.random() * 2000, q: 2, vol: 0.35 });
    });
  }

  /** Stolen mail comes back: a quick run up the chimes. */
  recover() {
    this.play('recover', 0, 0.35, (s, out) => {
      s.noise(out, 0, 0.3, { freq: [700, 3200], vol: 0.25, attack: 0.15 });
      [2, 3, 5].forEach((n, i) => s.ring(out, i * 0.07, SCALE[n], GLOCKENSPIEL, 0.4, 0.45));
    });
  }

  /** The bell on the Express counter: once for a golden parcel in sight or a reward that is over, twice as it begins. */
  express(pan: number, times = 1) {
    this.play('express', pan, 0.3, (s, out) => {
      for (let i = 0; i < times; i++) s.ring(out, i * 0.16, 2093, GLOCKENSPIEL, 0.9, 0.6);
    });
  }

  /** A big machine that is still on. */
  hum(seconds: number, vol = 1) {
    this.play('hum', 0, 0.2, (s, out) => {
      s.tone(out, 0, seconds, [55, 56], 0.3 * vol, 'triangle', 0.4, 0.01);
      s.tone(out, 0, seconds, [110, 111], 0.09 * vol, 'sawtooth', 0.4, 0.01);
    });
  }

  /** The lever goes down, and everything in there comes to rest. */
  powerDown() {
    this.play('power', 0, 0.5, (s, out) => {
      s.tone(out, 0, 0.3, [120, 40], 1, 'sine', 0.002);
      s.ring(out, 0, 190, WOOD, 0.25, 0.9);
      s.noise(out, 0, 0.08, { type: 'lowpass', freq: 1200, vol: 0.8 });
      s.tone(out, 0.1, 2.2, [56, 22], 0.45, 'triangle', 0.02);
      s.tone(out, 0.1, 1.9, [112, 30], 0.12, 'sawtooth', 0.02);
    });
  }

  /** Four notes on the glockenspiel, for the title. The last one is home. */
  title() {
    this.play('title', 0, 0.6, (s, out) => [784, 988, 1175, 1568].forEach((f, i) => s.ring(out, i * 0.28, f, GLOCKENSPIEL, 1.6, 0.8)));
  }

  /** The ring stamps shut: wood, brass and a full stop. */
  stamp() {
    this.play('stamp', 0, 0.4, (s, out) => {
      s.noise(out, 0, 0.03, { freq: 2600, vol: 0.5 });
      s.tone(out, 0.02, 0.22, [130, 44], 0.7, 'sine', 0.002);
      s.ring(out, 0.02, 290, WOOD, 0.16, 0.8);
      s.ring(out, 0.02, 523, [[1, 1], [1.41, 0.7], [2.2, 0.4]], 0.35, 0.14);
    });
  }

  // --- Snow and animals ---

  /** A branch bends, creaks and lets go of its snow. */
  creak(pan: number) {
    this.play('creak', pan, 0.2, (s, out) => {
      for (let i = 0; i < 9; i++) s.ring(out, i * 0.016 * vary(0.2), 380 + i * 35, WOOD, 0.03, 0.5);
      s.noise(out, 0.1, 0.24, { freq: [3200, 700], vol: 0.6, attack: 0.05 });
    });
  }

  /** The snow lands. */
  flump(pan: number) {
    this.play('flump', pan, 0.2, (s, out) => {
      s.tone(out, 0, 0.2, [130, 48], 0.5);
      s.noise(out, 0, 0.32, { type: 'lowpass', freq: [1300, 180], vol: 1 });
      for (let i = 0; i < 5; i++) s.noise(out, 0.12 + i * 0.05 * vary(0.3), 0.05, { type: 'lowpass', freq: 1800, vol: 0.3 });
    });
  }

  /** A raccoon's low, dry chitter, nothing like a giggle. */
  chitter(pan: number) {
    this.play('chitter', pan, 0.2, (s, out) => {
      for (let i = 0; i < 11; i++) {
        const p = (i < 6 ? 150 : 190) * vary(0.06);
        s.voice(out, i * 0.042 + (i > 5 ? 0.09 : 0), 0.034, { pitch: p, vowel: eh, size: 0.9, vol: 1, breath: 0.4, attack: 0.004 });
      }
    });
  }

  /** Hare's feet: pairs of soft thumps with a crunch of snow. */
  thump(pan: number) {
    this.play('thump', pan, 0.15, (s, out) => {
      for (const at of [0, 0.09, 0.3, 0.39]) {
        s.tone(out, at, 0.09, [170, 70], 0.7);
        s.noise(out, at, 0.07, { freq: 1100, q: 0.7, vol: 0.8 });
      }
    });
  }

  /** An owl: two soft, low notes, the second one longer. */
  hoot(pan: number) {
    this.play('hoot', pan, 0.2, (s, out) => {
      for (const [at, long] of [[0, 0.16], [0.26, 0.42]]) {
        s.tone(out, at, long, [350, 318], 0.6, 'sine', 0.04);
        s.noise(out, at, long, { freq: 420, q: 3, vol: 0.25, attack: 0.04 });
      }
    });
  }

  /** A badger's nose in the snow: short snorts, and a grumble to finish. */
  snuffle(pan: number) {
    this.play('snuffle', pan, 0.2, (s, out) => {
      for (const at of [0, 0.13, 0.24, 0.42]) s.noise(out, at, 0.08, { freq: [700, 380], q: 1.2, vol: 0.9, attack: 0.015 });
      s.voice(out, 0.56, 0.22, { pitch: 88, vowel: ah, size: 1.3, vol: 0.8, breath: 0.5, attack: 0.03 });
    });
  }

  /** The raccoon makes off with a parcel: a grab of paper and a smug churr. */
  snatch() {
    this.play('snatch', 0, 0.2, (s, out) => {
      s.noise(out, 0, 0.12, { freq: [3500, 1500], vol: 0.6 });
      for (let i = 0; i < 9; i++) s.voice(out, 0.13 + i * 0.036, 0.032, { pitch: 230 - i * 9, vowel: ah, size: 0.9, vol: 1, breath: 0.3, attack: 0.004 });
    });
  }

  /** Sleigh bells while the sledge glides, with the runners hissing underneath. */
  bells(seconds: number) {
    this.play('bells', 0, 0.3, (s, out) => {
      s.noise(out, 0, seconds, { freq: [500, 1100, 500], q: 0.5, vol: 0.12, attack: 0.8 });
      for (let i = 0; i * 0.22 < seconds - 0.4; i++) {
        const loud = i % 2 ? 0.5 : 1;
        for (let k = 0; k < 3; k++) s.ring(out, i * 0.22 + Math.random() * 0.025, 2300 * vary(0.12), SLEIGH_BELL, 0.16, 0.14 * loud);
      }
    });
  }

  // --- People ---

  /** Odile on the radio: a click, a few syllables per line, static underneath. */
  radio(words: number) {
    this.play('radio', 0, 0, (s, out) => {
      // An old speaker: no lows, no highs.
      const thin = s.ctx.createBiquadFilter();
      thin.type = 'highpass';
      thin.frequency.value = 480;
      const dull = s.ctx.createBiquadFilter();
      dull.type = 'lowpass';
      dull.frequency.value = 2400;
      thin.connect(dull).connect(out);
      const beat = 0.17;
      const end = 0.1 + words * beat;
      s.noise(thin, 0, 0.04, { freq: 1800, vol: 1 });
      s.noise(thin, 0, end + 0.12, { freq: 1500, q: 0.4, vol: 0.09, attack: 0.02 });
      const mouth = [ah, eh, oh, ee, eh, oo];
      for (let i = 0; i < words; i++) {
        // Her voice drifts down through a sentence.
        const p = 205 * (1.12 - (0.28 * i) / words) * vary(0.07);
        s.voice(thin, 0.1 + i * beat * vary(0.05), beat * (0.7 + Math.random() * 0.35), {
          pitch: [p, p * vary(0.1)], vowel: mouth[Math.floor(Math.random() * 6)], to: mouth[Math.floor(Math.random() * 6)], vol: 0.9, breath: 0.12, attack: 0.025,
        });
      }
      s.noise(thin, end + 0.08, 0.05, { freq: 1500, vol: 0.9 });
    });
  }

  /** The inspector clears his throat: "ha-harrumph". The coat took the parcel. */
  harrumph(pan: number) {
    this.play('harrumph', pan, 0.25, (s, out) => {
      s.voice(out, 0, 0.1, { pitch: [125, 110], vowel: ah, size: 0.85, vol: 0.8, breath: 0.45 });
      s.voice(out, 0.14, 0.36, { pitch: [105, 145, 88], vowel: ah, to: oo, size: 0.85, vol: 1, breath: 0.3, attack: 0.04, vibrato: 0.09 });
    });
  }

  /** Captain Brindle: "Brrr-ACE!" */
  brace(pan: number) {
    this.play('brace', pan, 0.35, (s, out) => {
      s.voice(out, 0, 0.12, { pitch: [210, 250], vowel: oo, to: eh, size: 1.05, vol: 0.7, breath: 0.35, vibrato: 0.12 });
      s.voice(out, 0.12, 0.5, { pitch: [330, 400, 290], vowel: eh, to: ee, size: 1.05, vol: 1, breath: 0.25, attack: 0.02 });
    });
  }

  /** An elf slides down out of the coat, like a slide whistle, and lands. */
  slide(pan: number) {
    this.play('slide', pan, 0.3, (s, out) => {
      s.tone(out, 0, 0.5, [1500, 1250, 420], 0.5, 'sine', 0.12, 0.03);
      s.noise(out, 0, 0.5, { freq: [3000, 900], q: 3, vol: 0.2, attack: 0.05 });
      s.tone(out, 0.5, 0.16, [130, 50], 1);
      s.noise(out, 0.5, 0.16, { type: 'lowpass', freq: [1200, 250], vol: 0.8 });
    });
  }

  /** The coat runs out of air, flapping as it goes. */
  deflate() {
    this.play('deflate', 0, 0.25, (s, out) => {
      s.noise(out, 0, 1, { freq: [1700, 350], q: 1.5, vol: 0.6, attack: 0.05 });
      for (let i = 0; i < 22; i++) s.voice(out, i * 0.04 * (1 + i * 0.008), 0.035, { pitch: 150 - i * 4, vowel: oh, to: oo, vol: 0.7 * (1 - i / 28), breath: 0.3, attack: 0.004 });
    });
  }

  /** The ledger opens: a little tune, longer for more stars. Two falling notes when it is lost. */
  finish(stars: number) {
    this.play('finish', 0, 0.4, (s, out) => {
      if (!stars) {
        [440, 349].forEach((f, i) => s.ring(out, i * 0.26, f, GLOCKENSPIEL, 0.8, 0.5));
        return;
      }
      const tune = [0, 2, 3, 5].slice(0, stars + 1);
      tune.forEach((n, i) => s.ring(out, i * 0.13, SCALE[n], GLOCKENSPIEL, 0.7, 0.45));
      for (const n of [0, 2, 3]) s.ring(out, tune.length * 0.13 + 0.06, SCALE[n], GLOCKENSPIEL, 1.1, 0.3);
    });
  }
}
