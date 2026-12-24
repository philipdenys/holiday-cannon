const TICKS = 36;
/** Ring radius inside the 200-pixel drawing. */
const R = 70;

function ticks() {
  return Array.from({ length: TICKS }, (_, i) => `<path d="M0 ${-R - 11}v${i % 3 ? -10 : -16}" transform="rotate(${(i + 0.5) * (360 / TICKS)})"/>`).join('');
}

/** Countdown around the one target that is closest to getting away. */
export class PostmarkRing {
  private el = document.getElementById('ring')!;
  private svg: SVGSVGElement;
  private marks: SVGPathElement[];
  private transform = '';

  constructor() {
    // Each line is drawn twice: navy and wide underneath, cream on top, so it shows on snow and on trees.
    this.el.innerHTML = `<svg viewBox="-100 -100 200 200" hidden><g fill="none" stroke-linecap="square">
      <g class="ticks" stroke="#1d2747" stroke-width="7">${ticks()}</g><g class="ticks" stroke="#f4e9cf" stroke-width="3.5">${ticks()}</g>
      <circle r="${R}" stroke="#1d2747" stroke-width="13"/><circle r="${R}" stroke="#f4e9cf" stroke-width="8"/></g></svg>`;
    this.svg = this.el.querySelector('svg')!;
    this.marks = [...this.svg.querySelectorAll<SVGPathElement>('.ticks path')];
  }

  /** `x` and `y` run from -1 to 1, `size` is the target's half height in pixels, `left` falls from 1 to 0. */
  show(x: number, y: number, size: number, left: number) {
    this.svg.toggleAttribute('hidden', false);
    // Shrinks from roomy to snug as time runs out.
    const scale = (size * (1.05 + 0.6 * left)) / R;
    this.transform = `translate(${((x + 1) / 2) * innerWidth}px, ${((1 - y) / 2) * innerHeight}px) scale(${scale})`;
    this.svg.style.transform = this.transform;
    // Ticks vanish clockwise from the top.
    const gone = Math.floor((1 - left) * TICKS);
    this.marks.forEach((m, i) => (m.style.visibility = i % TICKS < gone ? 'hidden' : 'visible'));
  }

  hide() {
    this.svg.toggleAttribute('hidden', true);
  }

  /** Leaves a red copy behind that slams shut and fades. */
  stampShut() {
    const copy = this.svg.cloneNode(true) as SVGSVGElement;
    copy.toggleAttribute('hidden', false);
    copy.style.transform = this.transform;
    copy.classList.add('shut');
    copy.querySelectorAll('.ticks').forEach((t) => t.remove());
    copy.querySelectorAll('circle')[1].setAttribute('stroke', 'currentColor');
    copy.addEventListener('animationend', (e) => e.target === copy && copy.remove());
    this.el.append(copy);
  }
}
