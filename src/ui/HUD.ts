import { CONFIG } from '../game/config';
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

  constructor() {
    for (let i = 0; i < CONFIG.cannon.magazine; i++) {
      const slot = document.createElement('i');
      this.slots.push(slot);
      $('ammo').append(slot);
    }
  }

  update(dt: number, round: Round, aim: { x: number; y: number }) {
    const playing = round.state === 'playing';
    document.body.classList.toggle('playing', playing);
    $('hud').hidden = !playing;
    if (!playing) return;
    $('score').textContent = String(round.score);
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
    $('crosshair').classList.toggle('busy', reloading);
    $('crosshair').style.transform = `translate(${((aim.x + 1) / 2) * innerWidth}px, ${((1 - aim.y) / 2) * innerHeight}px)`;
    this.lineTimer -= dt;
    if (this.lineTimer <= 0) $('line').hidden = true;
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

  say(text: string) {
    $('line').textContent = text;
    $('line').hidden = false;
    this.lineTimer = 2.4;
  }
}

/** Start, pause and results pages. */
export class Sheet {
  private el = $('sheet');

  private show(html: string, action: () => void) {
    this.el.innerHTML = html;
    const button = this.el.querySelector('button')!;
    button.addEventListener('click', action);
    button.focus();
  }

  hide() {
    this.el.innerHTML = '';
  }

  start(play: () => void) {
    this.show(
      `<div class="card"><h1>Holiday Cannon</h1><p class="tag">Everyone gets one. Eventually.</p>
      <p>Elves are raiding the mail route. Wait until one leans out from behind a tree, then send him a parcel.</p>
      <p>Get him before the postmark ring closes. Three escapes end the round. Shoot stolen gifts out of their arms for a bonus.</p>
      <p class="keys"><span><b>Mouse</b>aim</span><span><b>Click</b>fire</span><span><b>R</b>reload</span><span><b>P</b>pause</span><span><b>M</b>mute</span></p>
      <button>Start the round</button></div>`,
      play,
    );
  }

  pause(resume: () => void) {
    this.show('<div class="card"><h2>Paused</h2><button>Carry on</button></div>', resume);
  }

  results(round: Round, again: () => void) {
    const star = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3 7 7 .6-5.4 4.8L18.2 22 12 18l-6.2 4 1.6-7.6L2 9.6 9 9z"/></svg>';
    const stamps = [1, 2, 3].map((n) => `<span class="${round.stars >= n ? 'on' : ''}">${round.stars >= n ? star : ''}</span>`).join('');
    const rows = [
      ['Delivered', round.hits],
      ['Mail recovered', round.recovered],
      ['Got away', round.escapes],
      ['Parcels fired', round.shots],
      ['Accuracy', `${Math.round(round.accuracy * 100)}%`],
      ['Best streak', round.bestStreak],
      ['Score', round.score],
    ];
    this.show(
      `<div class="card"><h2>${round.failed ? 'Three got away' : 'Delivery ledger'}</h2><div class="stamps" role="img" aria-label="${round.stars} of 3 stars">${stamps}</div>
      <table class="ledger">${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>
      <button>Go again</button></div>`,
      again,
    );
  }
}
