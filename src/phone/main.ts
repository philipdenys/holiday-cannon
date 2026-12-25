import '@fontsource/patrick-hand/latin-400.css';
import '@fontsource/inter/latin-400.css';
import './style.css';
import { CONFIG } from '../game/config';
import { PhoneAim } from '../systems/phoneAim';

type Step = 'start' | 'centre' | 'play' | 'stopped';
const $ = (id: string) => document.getElementById(id)!;
const token = location.hash.slice(1);
const id = Math.random().toString(36).slice(2);
const aim = new PhoneAim(CONFIG.phone);

let step: Step = 'start';
let ws: WebSocket | null = null;
let online = false;
let failures = 0;
let lastReading = 0;

function draw() {
  const say = (title: string, text: string) => {
    $('title').textContent = title;
    $('text').textContent = text;
  };
  $('start').hidden = step !== 'start' || !online;
  $('keys').hidden = step !== 'play' || !online;
  if (step === 'stopped') return;
  if (!online) return say('Holiday Cannon', failures > 3 ? 'Can’t reach the game. Check that it is running and that this phone is on the same Wi-Fi.' : 'Connecting…');
  if (step === 'start') say('Holiday Cannon', 'Your phone is the cannon. Hold it like a remote control.');
  if (step === 'centre') say('Point at the middle of the screen', 'Then tap here.');
  if (step === 'play') say('Tap to fire', 'Aim off? Point at the middle of the screen and press Centre.');
}

function stop(title: string, text: string) {
  step = 'stopped';
  draw();
  $('title').textContent = title;
  $('text').textContent = text;
}

function connect() {
  if (step === 'stopped' || ws || document.hidden) return;
  const socket = (ws = new WebSocket(`wss://${location.host}/phone-relay?token=${encodeURIComponent(token)}&id=${id}`));
  socket.onopen = () => {
    online = true;
    failures = 0;
    draw();
  };
  socket.onclose = (e) => {
    if (ws !== socket) return;
    ws = null;
    online = false;
    if (e.code === 4003) return stop('Scan the code again', 'This one is from an earlier game.');
    if (e.code === 4001) return stop('Another phone is playing', 'Disconnect that one, then reload this page.');
    failures++;
    draw();
    setTimeout(connect, 1000);
  };
}

const send = (t: string, withAim = false) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(withAim ? { t, ...aim.aim } : { t }));
};

async function keepAwake() {
  try {
    await navigator.wakeLock?.request('screen');
  } catch {
    // Low power mode may refuse; the game works without it.
  }
}

function onReading(e: DeviceOrientationEvent) {
  if (e.alpha === null || e.beta === null) return;
  const now = performance.now();
  aim.update(e.alpha, e.beta, Math.min(0.1, (now - lastReading) / 1000));
  lastReading = now;
  // On a slow connection an old aim is worth nothing.
  if (step === 'play' && ws && ws.bufferedAmount < 256) send('aim', true);
}

$('start').addEventListener('click', async () => {
  // iPhones ask the player first, and only after a tap.
  const sensor = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
  try {
    if (sensor.requestPermission && (await sensor.requestPermission()) !== 'granted') throw new Error('refused');
  } catch {
    return stop('Motion access is off', 'The game needs it to know where you point. Close this tab, scan the code again and choose Allow.');
  }
  window.addEventListener('deviceorientation', onReading);
  void keepAwake();
  step = 'centre';
  draw();
});

/** The finger that fires. Another one may press a button meanwhile. */
let finger: number | null = null;
document.querySelector('main')!.addEventListener('pointerdown', (e) => {
  if (!online) return;
  if (step === 'centre') {
    if (aim.centre()) step = 'play';
    else $('text').textContent = 'No motion readings yet. Tap again in a moment.';
    if (step === 'play') draw();
    return;
  }
  if (step !== 'play') return;
  finger = e.pointerId;
  send('fire', true);
  document.body.classList.add('fired');
  setTimeout(() => document.body.classList.remove('fired'), 90);
});
for (const end of ['pointerup', 'pointercancel'] as const)
  window.addEventListener(end, (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    send('release');
  });
$('reload').addEventListener('pointerdown', () => send('reload'));
$('pause').addEventListener('pointerdown', () => send('pause'));
$('centre').addEventListener('pointerdown', () => {
  aim.centre();
  send('aim', true);
});

document.addEventListener('visibilitychange', () => {
  // Leaving the page pauses the game right away.
  if (document.hidden) return ws?.close();
  connect();
  if (step === 'play' || step === 'centre') void keepAwake();
});

connect();
draw();
