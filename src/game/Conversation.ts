import { CONFIG } from './config';
import type { Line, Reply, Talk } from './conversations';
import { browserStore } from './Progress';

/** One conversation, line by line. Knows nothing about rendering, sound or input devices. */
export class Conversation {
  private queue: Talk['lines'];
  private shown = 0;
  /** Seconds since the last thing changed that a hasty press could skip. */
  private still = 0;
  /** Seconds the lights stay out before the line begins. */
  dark = 0;
  /** Tove's possible answers, once the line before them can be read in full. */
  replies: Reply[] | null = null;
  done = false;

  /** `instant` shows whole lines at once, for players who prefer less motion. */
  constructor(readonly talk: Talk, private instant = false) {
    this.queue = [...talk.lines];
    this.begin();
  }

  get line(): Line {
    return this.queue[0];
  }

  /** The part of the line that can be read so far. */
  get text() {
    return this.line.text.slice(0, Math.floor(this.shown));
  }

  get complete() {
    return this.shown >= this.line.text.length;
  }

  /** How many words have begun, for the voice. */
  get words() {
    return this.text.split(' ').filter(Boolean).length;
  }

  update(dt: number) {
    if (this.done) return;
    this.still += dt;
    if (this.dark > 0) this.dark = Math.max(0, this.dark - dt);
    else if (!this.complete) this.reveal(this.instant ? Infinity : this.shown + dt * CONFIG.talk.letters);
  }

  /** Finishes the line, or goes on to the next one. While Tove has to answer, only a `choice` does something. */
  press(choice: number | null = null) {
    if (this.done || this.still < CONFIG.talk.guard) return;
    if (this.dark > 0) return void (this.dark = 0);
    if (!this.complete) return this.reveal(Infinity);
    if (!this.replies) return this.next([]);
    const reply = choice === null ? undefined : this.replies[choice];
    if (reply) this.next(reply.then);
  }

  skip() {
    this.done = true;
  }

  private reveal(letters: number) {
    this.shown = Math.min(letters, this.line.text.length);
    if (!this.complete) return;
    this.replies = this.queue[0].replies ?? null;
    // Whoever pressed to finish the line has not read the answers yet.
    if (this.replies) this.still = 0;
  }

  private next(first: Line[]) {
    this.replies = null;
    // The last line stays, so there is something to show while it closes.
    if (this.queue.length + first.length === 1) return this.skip();
    this.queue.splice(0, 1, ...first);
    this.begin();
  }

  private begin() {
    this.shown = 0;
    this.dark = this.line.lightsOut ? CONFIG.talk.dark : 0;
    if (this.dark) this.still = 0;
  }
}

const KEY = 'holiday-cannon-talks';

/** Conversations already heard, remembered by the browser. Without a store everything is new, every time. */
export class HeardTalks {
  private heard = new Set<string>();

  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null = browserStore()) {
    try {
      const saved: unknown = JSON.parse(store?.getItem(KEY) ?? '[]');
      if (Array.isArray(saved)) this.heard = new Set(saved.filter((id) => typeof id === 'string'));
    } catch {
      // Unreadable: they are told again.
    }
  }

  has(talk: { id: string }) {
    return this.heard.has(talk.id);
  }

  add(talk: { id: string }) {
    if (!this.store) return;
    this.heard.add(talk.id);
    try {
      this.store.setItem(KEY, JSON.stringify([...this.heard]));
    } catch {
      // Storage may be full or blocked; it is told again next time.
    }
  }
}
