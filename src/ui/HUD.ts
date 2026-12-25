import { CONFIG, type Wave } from '../game/config';
import type { Progress } from '../game/Progress';
import type { Round } from '../game/Round';

const $ = (id: string) => document.getElementById(id)!;
const clock = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;

/** A red postmark with wavy cancellation lines. */
const POSTMARK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M4 9q2-1.5 4 0t4 0 4 0 4 0M3 12.5q2.2-1.5 4.5 0t4.5 0 4.5 0 4.5 0M4 16q2-1.5 4 0t4 0 4 0 4 0"/></svg>';

export class HUD {
  private slots: HTMLElement[] = [];
  private lineTimer = 0;
  private combo = 1;
  private escapes = -1;
  private buttons = '';

  constructor() {
    for (let i = 0; i < CONFIG.cannon.magazine; i++) {
      const slot = document.createElement('i');
      this.slots.push(slot);
      $('ammo').append(slot);
    }
  }

  update(dt: number, round: Round, aim: { x: number; y: number }, boss?: { left: number; groups: number[] }) {
    const playing = round.state === 'playing';
    if (round.state !== 'paused') {
      this.lineTimer -= dt;
      if (this.lineTimer <= 0) $('line').hidden = true;
    }
    const talking = round.state === 'talking';
    document.body.classList.toggle('playing', playing);
    $('hud').hidden = !playing && !talking;
    if (!playing && !talking) return;
    $('score').textContent = String(round.score);
    $('wave').textContent = round.wave.boss || round.wave.ride ? round.wave.title : `Wave ${round.wave.name}`;
    this.showButtons(boss);
    $('escapes').hidden = !!round.wave.boss || !!round.wave.ride;
    $('time').parentElement!.hidden = !!round.wave.ride;
    $('time').textContent = clock(round.timeLeft);
    const combo = round.multiplier;
    $('combo').textContent = `x${combo}`;
    if (combo > this.combo) this.bump($('combo-label'));
    this.combo = combo;
    if (round.escapes !== this.escapes) {
      this.escapes = round.escapes;
      $('escapes').innerHTML = Array.from({ length: CONFIG.round.maxEscapes }, (_, i) => `<span>${i < round.escapes ? POSTMARK : ''}</span>`).join('');
      $('escapes').ariaLabel = `${round.escapes} of ${CONFIG.round.maxEscapes} got away`;
    }
    this.slots.forEach((s, i) => s.classList.toggle('empty', i >= round.ammo));
    const reloading = round.reloadLeft > 0;
    $('reload').hidden = !reloading;
    $('reload-bar').style.width = `${(1 - round.reloadLeft / CONFIG.cannon.reload) * 100}%`;
    $('crosshair').classList.toggle('busy', reloading && playing);
    $('crosshair').style.transform = `translate(${((aim.x + 1) / 2) * innerWidth}px, ${((1 - aim.y) / 2) * innerHeight}px)`;
  }

  /** Brass buttons, one per hit the boss can still take, grouped by phase. */
  private showButtons(boss?: { left: number; groups: number[] }) {
    $('buttons').hidden = !boss;
    if (!boss || `${boss.left}/${boss.groups}` === this.buttons) return;
    const { left, groups } = boss;
    this.buttons = `${left}/${groups}`;
    const total = groups.reduce((sum, n) => sum + n, 0);
    let next = 0;
    const button = (i: number) => `<i class="${i < total - left ? 'off' : ''}"></i>`;
    $('buttons').innerHTML = groups.map((hits) => `<span>${Array.from({ length: hits }, () => button(next++)).join('')}</span>`).join('');
    $('buttons').ariaLabel = `${left} of ${total} hits left`;
  }

  private bump(el: HTMLElement) {
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  /** Text at a point on screen, given as -1 to 1 on both axes. */
  popup(text: string, x: number, y: number, kind: '' | 'miss' | 'away' = '') {
    const el = document.createElement('div');
    el.className = `popup ${kind}`;
    el.textContent = text;
    el.style.left = `${((x + 1) / 2) * 100}%`;
    el.style.top = `${((1 - y) / 2) * 100}%`;
    el.addEventListener('animationend', () => el.remove());
    $('popups').append(el);
  }

  hush() {
    this.lineTimer = 0;
    $('line').hidden = true;
  }

  /** Shows that a scene can be ended. */
  set skippable(on: boolean) {
    $('skip').hidden = !on;
  }

  /** The title card of the ending: only the dark, or with its text. */
  set title(now: 'off' | 'dark' | 'told') {
    $('title').hidden = now === 'off';
    $('title').classList.toggle('told', now === 'told');
  }

  /** A line at the top of the screen, with the speaker's name in front when someone says it. */
  say(text: string, seconds: number, who?: string) {
    const name = document.createElement('b');
    name.textContent = who ?? '';
    $('line').replaceChildren(...(who ? [name, `“${text}”`] : [text]));
    $('line').hidden = false;
    this.lineTimer = seconds;
  }
}

const label = (w: Wave) => (w.ride ? w.title : w.boss ? `Boss: ${w.title}` : `${w.name} ${w.title}`);
const STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 7 7 .6-5.4 4.8L18.2 22 12 18l-6.2 4 1.6-7.6L2 9.6 9 9z"/></svg>';

/** Start, pause and results pages. */
export class Sheet {
  private el = $('sheet');
  private main: HTMLButtonElement | undefined;
  private shown = 0;

  /** Buttons run the actions in the order they appear. */
  private show(html: string, actions: (() => void)[], focus = -1, wide = false) {
    this.el.innerHTML = `<div class="card ${wide ? 'wide' : ''}">${html}</div>`;
    const shown = (this.shown = performance.now());
    const buttons = [...this.el.querySelectorAll('button')];
    buttons.forEach((b, i) =>
      b.addEventListener('click', () => {
        // A last shot fired as the page appears must not press a button.
        if (performance.now() - shown > 350) actions[i]();
      }),
    );
    const main = buttons.filter((b) => !b.disabled && !b.classList.contains('plain'));
    this.main = buttons[focus] ?? main.at(-1) ?? buttons[0];
    this.main.focus();
  }

  /** Presses the chosen button for a player who is not at the keyboard. False when no page is open. */
  press() {
    if (!this.el.firstChild) return false;
    // Longer than for a click: someone still firing must not skip the results.
    if (performance.now() - this.shown < 1000) return true;
    const chosen = document.activeElement;
    (chosen instanceof HTMLButtonElement && this.el.contains(chosen) ? chosen : this.main)?.click();
    return true;
  }

  hide() {
    this.el.innerHTML = '';
  }

  /** `pick` is the name of a wave to start on. `opening` shows the first scene again. */
  start(progress: Progress, play: (wave: number) => void, pick: string | null = null, ride = () => {}, opening?: () => void) {
    const { barn } = CONFIG;
    const after = CONFIG.waves.findIndex((w) => w.name === barn.before);
    const names = CONFIG.waves.map((w) => w.name);
    const waves = CONFIG.waves.map((w, i) => {
      const open = progress.isOpen(i);
      const { stars } = progress.best[i];
      const right = open ? `<span class="got" role="img" aria-label="${stars} of 3 stars">${[1, 2, 3].map((n) => (n <= stars ? STAR : STAR.replace('<svg', '<svg class="off"'))).join('')}</span>` : '<span>Locked</span>';
      return `<button ${open ? '' : 'disabled'}><span>${label(w)}</span>${right}</button>`;
    });
    // The barn has no stars of its own and opens together with the wave behind it.
    waves[after] = `<button ${progress.isOpen(after) ? '' : 'disabled'}><span>${label(barn.wave)}</span><span>${progress.isOpen(after) ? 'Bonus' : 'Locked'}</span></button>${waves[after]}`;
    names.splice(after, 0, barn.wave.name);
    const actions = CONFIG.waves.map((_, i) => () => play(i));
    actions.splice(after, 0, ride);
    const regions = CONFIG.regions.map((r, i) => `<section><h2>${r.name}</h2>${waves.filter((_, w) => CONFIG.waves[w].region === i).join('')}</section>`);
    this.show(
      `<h1>Holiday Cannon</h1><p class="tag">Everyone gets one. Eventually.</p>
      <p>Elves are raiding the mail route. Wait until one leans out from behind a tree, then send him a parcel.</p>
      <p>Get him before the postmark ring closes. Three escapes end the wave. Shoot stolen gifts out of their arms for a bonus, or shoot a snowy branch to bury whoever is below.</p>
      <p>Leave the animals alone. Hit one and your combo is gone; a raccoon also costs you time.</p>
      <p class="keys"><span><b>Mouse</b>aim</span><span><b>Click</b>fire</span><span><b>R</b>reload</span><span><b>P</b>pause</span><span><b>M</b>mute</span></p>
      <div class="waves">${regions.join('')}</div>${opening ? '<button class="plain small">Opening</button>' : ''}`,
      opening ? [...actions, opening] : actions,
      names.indexOf(pick ?? ''),
      true,
    );
  }

  pause(resume: () => void, quit: () => void) {
    this.show('<h2>Paused</h2><div class="actions"><button>Carry on</button><button class="plain">All waves</button></div>', [resume, quit]);
  }

  results(round: Round, newBest: boolean, next: Wave | undefined, go: { next: () => void; again: () => void; menu: () => void; morning?: () => void }) {
    const stamps = [1, 2, 3].map((n) => `<span class="${round.stars >= n ? 'on' : ''}">${round.stars >= n ? STAR : ''}</span>`).join('');
    const rows = [
      ['Delivered', round.hits],
      ...(round.wave.boss ? [['Time left', clock(round.timeLeft)]] : round.wave.willing ? [['Went without', round.escapes], ...(round.wave.franks ? [['Franks jammed', round.jams]] : [])] : [['Mail recovered', round.recovered], ['Got away', round.escapes]]),
      ['Accuracy', `${Math.round(round.accuracy * 100)}%`],
      ['Best streak', round.bestStreak],
      [newBest ? 'Score, your best yet' : 'Score', round.score],
    ];
    const title = round.wave.boss
      ? round.failed ? round.wave.lost : `${round.wave.title} delivered`
      : round.failed ? round.wave.lost ?? 'Three got away' : `Wave ${round.wave.name} delivered`;
    const buttons = round.failed
      ? '<button>Try again</button><button class="plain">All waves</button>'
      : go.morning
      ? '<button>Morning</button><button class="plain">Play again</button><button class="plain">All waves</button>'
      : `${next ? `<button>${next.boss ? '' : 'Next: '}${label(next)}</button>` : ''}<button class="${next ? 'plain' : ''}">Play again</button><button class="plain">All waves</button>`;
    this.show(
      `<h2>${title}</h2>${!round.failed && round.wave.note ? `<p class="note">${round.wave.note}</p>` : ''}
      <div class="stamps" role="img" aria-label="${round.stars} of 3 stars">${stamps}</div>
      <table class="ledger">${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>
      <div class="actions">${buttons}</div>`,
      !round.failed && go.morning ? [go.morning, go.again, go.menu] : round.failed || !next ? [go.again, go.menu] : [go.next, go.again, go.menu],
    );
  }
}
