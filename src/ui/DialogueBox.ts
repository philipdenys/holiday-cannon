import type { Conversation } from '../game/Conversation';
import type { Who } from '../game/conversations';
import { portrait } from './portraits';

const el = (tag: string, className: string, text = '') => {
  const e = document.createElement(tag);
  e.className = className;
  e.textContent = text;
  return e;
};
type Side = 'left' | 'right';

/** A conversation on screen: two portraits over a sheet of paper. Everything is picked with the crosshair, so mouse and phone work alike. */
export class DialogueBox {
  private root = document.getElementById('talk')!;
  private busts: Record<Side, HTMLElement> = { left: el('div', 'bust left'), right: el('div', 'bust right') };
  private name = el('div', 'name');
  private text = el('p', '');
  /** The whole line, for screen readers; the letters one by one would drive them mad. */
  private spoken = el('p', 'spoken');
  private more = el('div', 'more', '▾');
  private replies = el('div', 'replies');
  private skip = el('div', 'skip paper small', 'Skip');
  private guest: Who = 'Button';
  private line: unknown = null;
  private offered: unknown = null;
  private closing: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    const sheet = el('div', 'sheet');
    this.text.ariaHidden = 'true';
    this.spoken.ariaLive = 'polite';
    sheet.append(this.name, this.text, this.spoken, this.more, this.skip);
    this.root.append(this.busts.left, this.busts.right, this.replies, sheet);
  }

  open(talk: Conversation) {
    this.guest = talk.talk.lines.find((l) => l.who !== 'Tove')!.who;
    clearTimeout(this.closing);
    this.line = this.offered = null;
    this.busts.left.replaceChildren();
    this.busts.right.replaceChildren();
    this.replies.replaceChildren();
    this.root.hidden = false;
    this.root.classList.remove('closing');
    document.body.classList.add('talking');
  }

  close() {
    if (this.root.hidden) return;
    document.body.classList.remove('talking');
    this.root.classList.add('closing');
    this.closing = setTimeout(() => (this.root.hidden = true), 250);
  }

  update(talk: Conversation, aim: { x: number; y: number }) {
    const { line } = talk;
    if (line !== this.line) {
      this.line = line;
      // Whoever spoke to her last stays where they are while she answers.
      if (line.who !== 'Tove') this.guest = line.who;
      for (const [side, who] of [['left', this.guest], ['right', 'Tove']] as const) {
        const speaks = line.who === who;
        const bust = this.busts[side];
        bust.className = `bust ${side} ${who.toLowerCase()} ${speaks ? '' : 'quiet'}`;
        // Whoever listens keeps the face they had.
        if (speaks || !bust.firstChild) bust.replaceChildren(portrait(who, (speaks && line.mood) || 'neutral'));
      }
      this.name.textContent = line.who;
      this.name.classList.toggle('right', line.who === 'Tove');
      this.spoken.textContent = line.text;
    }
    this.root.classList.toggle('dark', talk.dark > 0);
    this.text.textContent = talk.text;
    this.more.hidden = !talk.complete || !!talk.replies;
    if (talk.replies !== this.offered) {
      this.offered = talk.replies;
      this.replies.replaceChildren(...(talk.replies ?? []).map((r, i) => {
        const label = el('div', 'reply', r.text);
        label.prepend(el('b', '', String(i + 1)));
        return label;
      }));
    }
    const at = this.at(aim);
    [...this.replies.children].forEach((r, i) => r.classList.toggle('aimed', i === at));
    this.skip.classList.toggle('aimed', at === 'skip');
  }

  /** What the crosshair points at: an answer, the skip label or nothing in particular. */
  at({ x, y }: { x: number; y: number }): number | 'skip' | null {
    const px = ((x + 1) / 2) * innerWidth;
    const py = ((1 - y) / 2) * innerHeight;
    // A phone is less steady than a mouse.
    const spare = 12;
    const over = (e: Element) => {
      const r = e.getBoundingClientRect();
      return px > r.left - spare && px < r.right + spare && py > r.top - spare && py < r.bottom + spare;
    };
    if (over(this.skip)) return 'skip';
    const reply = [...this.replies.children].findIndex(over);
    return reply < 0 ? null : reply;
  }
}
