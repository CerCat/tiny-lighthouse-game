// The Clockwork Lighthouse — input, loop and glue.
//
// Wires the pure state/scenes modules to the canvas: hit-testing, Mara's
// walk-then-act, the lens-cabinet dials, the ship timer, keyboard play,
// and the ?shot= staging used for the screenshots (real game states, ship
// timer paused so the shot does not race the lose screen).

import { SCENES, tryCabinetCode } from './scenes.js';
import { HOTSPOTS, W, H, render } from './render.js';
import { giveItem, newState, say, useHint } from './state.js';
import { ensureAudio, sfx, toggleMute } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

// render.js needs hotspot rects for the hint highlight; scenes.js owns them.
for (const scene of Object.values(SCENES)) {
  for (const hs of scene.hotspots) HOTSPOTS[hs.id] = hs;
}

let S = newState();
let shotMode = false;
let pending = null; // { hotspot } — acted on when Mara arrives
let lastStep = 0;

const ui = {
  mouse: { x: 0, y: 0 },
  hover: null,
  nav: SCENES.shore.nav,
};

function toCanvas(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}

function inventorySlotAt(x, y) {
  if (y < 656 || y > 728) return -1;
  const i = Math.floor((x - 90) / 86);
  return i >= 0 && i < 6 ? i : -1;
}

function hintButtonAt(x, y) {
  return x >= W - 190 && x <= W - 112 && y >= 662 && y <= 722;
}

function navAt(x, y) {
  const nav = SCENES[S.scene].nav;
  if (nav.left && Math.hypot(x - 36, y - 300) <= 32) return 'left';
  if (nav.right && Math.hypot(x - (W - 36), y - 300) <= 32) return 'right';
  return null;
}

function hotspotAt(x, y) {
  for (const hs of SCENES[S.scene].hotspots) {
    const [hx, hy, hw, hh] = hs.rect;
    if (x >= hx && x <= hx + hw && y >= hy && y <= hy + hh) return hs;
  }
  return null;
}

function dialAt(x, y) {
  const px = (W - 560) / 2;
  const py = 150;
  for (let i = 0; i < 3; i++) {
    const dx = px + 90 + i * 130;
    const dy = py + 150;
    if (x >= dx && x <= dx + 100 && y >= dy && y <= dy + 110) return { kind: 'dial', index: i };
  }
  if (x >= px + 130 && x <= px + 270 && y >= py + 300 && y <= py + 354) return { kind: 'open' };
  if (x >= px + 290 && x <= px + 430 && y >= py + 300 && y <= py + 354) return { kind: 'close' };
  return null;
}

function updateHover(p) {
  ui.mouse = p;
  ui.hover = null;
  if (S.mode === 'dials') {
    ui.hover = dialAt(p.x, p.y);
    canvas.style.cursor = ui.hover ? 'pointer' : 'default';
    return;
  }
  if (S.mode !== 'playing') {
    canvas.style.cursor = 'pointer';
    return;
  }
  const slot = inventorySlotAt(p.x, p.y);
  if (slot >= 0 && S.inventory[slot]) {
    ui.hover = { kind: 'slot', index: slot };
    canvas.style.cursor = 'pointer';
    return;
  }
  if (hintButtonAt(p.x, p.y)) {
    ui.hover = { kind: 'hint' };
    canvas.style.cursor = 'pointer';
    return;
  }
  const navDir = navAt(p.x, p.y);
  if (navDir) {
    ui.hover = { kind: 'nav', dir: navDir };
    canvas.style.cursor = 'pointer';
    return;
  }
  const hs = hotspotAt(p.x, p.y);
  if (hs) {
    ui.hover = { kind: 'hotspot', rect: hs.rect, label: hs.label };
    canvas.style.cursor = 'pointer';
    return;
  }
  canvas.style.cursor = 'default';
}

function goScene(to) {
  S.scene = to;
  S.maraX = to === 'shore' ? 1050 : 200;
  S.maraTarget = S.maraX;
  S.hintHotspot = null;
  ui.nav = SCENES[to].nav;
  pending = null;
}

/** Run a hotspot's use function and apply its result. */
function applyUse(hs) {
  const before = S.inventory.length;
  const doorWas = S.flags.doorOpen;
  const result = hs.use(S);
  let text = '';
  let go = null;
  let dials = false;
  let win = false;
  if (typeof result === 'string') text = result;
  else if (result) {
    text = result.text || '';
    go = result.go || null;
    dials = !!result.dials;
    win = !!result.win;
  }
  if (text) say(S, text);
  if (S.inventory.length > before) sfx.pickup();
  else if (!doorWas && S.flags.doorOpen) sfx.unlock();
  else if (/Locked|stays shut|need/i.test(text)) sfx.error();
  else sfx.click();
  if (go) goScene(go);
  if (dials) S.mode = 'dials';
  if (win) {
    S.mode = 'won';
    S.wonAt = S.elapsed;
    sfx.win();
  }
}

function useHotspot(hs) {
  // Walk to it first; the action fires on arrival.
  const [x, , w] = hs.rect;
  S.maraTarget = Math.max(60, Math.min(W - 60, x + w / 2));
  S.maraFace = S.maraTarget >= S.maraX ? 1 : -1;
  pending = { hotspot: hs };
}

function navigate(dir) {
  const nav = SCENES[S.scene].nav[dir];
  if (!nav) return;
  if (nav.need && !S.flags[nav.need]) {
    say(S, nav.locked);
    sfx.error();
    return;
  }
  goScene(nav.to);
  sfx.step();
}

function clickAt(p) {
  ensureAudio();
  S.clicks += 1;
  S.hintHotspot = null;

  if (S.mode === 'title') {
    S.mode = 'playing';
    say(S, 'Rain on the roof, salt on the air. The lamp is dark — and a ship is coming.');
    return;
  }
  if (S.mode === 'won') {
    S = newState();
    S.mode = 'playing';
    say(S, 'Rain on the roof, salt on the air. The lamp is dark — and a ship is coming.');
    return;
  }
  if (S.mode === 'lost') {
    S.shipTime = 600;
    S.mode = 'playing';
    say(S, 'The lamp is still here. And so am I. Back to work.');
    return;
  }
  if (S.mode === 'dials') {
    const hit = dialAt(p.x, p.y);
    if (!hit) return;
    if (hit.kind === 'dial') {
      S.dials[hit.index] = (S.dials[hit.index] + 1) % 10;
      sfx.click();
    } else if (hit.kind === 'close') {
      S.mode = 'playing';
      sfx.click();
    } else if (hit.kind === 'open') {
      const ok = tryCabinetCode(S);
      if (ok) {
        S.mode = 'playing';
        sfx.unlock();
        sfx.pickup();
      } else {
        sfx.error();
      }
    }
    return;
  }

  // Playing.
  const slot = inventorySlotAt(p.x, p.y);
  if (slot >= 0) {
    const id = S.inventory[slot];
    if (id) {
      S.selected = S.selected === id ? null : id;
      sfx.click();
    }
    return;
  }
  if (hintButtonAt(p.x, p.y)) {
    useHint(S);
    sfx.click();
    return;
  }
  const navDir = navAt(p.x, p.y);
  if (navDir) {
    navigate(navDir);
    return;
  }
  const hs = hotspotAt(p.x, p.y);
  if (hs) {
    useHotspot(hs);
    return;
  }
  // Clicked bare ground: walk there.
  if (p.y < 640) {
    S.maraTarget = Math.max(60, Math.min(W - 60, p.x));
    S.maraFace = S.maraTarget >= S.maraX ? 1 : -1;
    pending = null;
    S.selected = null;
  }
}

function lookAt(p) {
  if (S.mode !== 'playing') return;
  const hs = hotspotAt(p.x, p.y);
  if (hs) {
    say(S, hs.look);
    sfx.click();
  }
}

canvas.addEventListener('click', (e) => clickAt(toCanvas(e)));
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  ensureAudio();
  lookAt(toCanvas(e));
});
canvas.addEventListener('mousemove', (e) => updateHover(toCanvas(e)));

let focusIndex = -1;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    if (S.mode !== 'playing') return;
    const list = SCENES[S.scene].hotspots;
    focusIndex = (focusIndex + 1) % list.length;
    const hs = list[focusIndex];
    const [x, y, w, h] = hs.rect;
    ui.hover = { kind: 'hotspot', rect: hs.rect, label: hs.label };
    ui.mouse = { x: x + w / 2, y: y + h / 2 };
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    ensureAudio();
    if (S.mode === 'playing' && focusIndex >= 0) {
      useHotspot(SCENES[S.scene].hotspots[focusIndex]);
      S.clicks += 1;
    } else {
      clickAt({ x: W / 2, y: H / 2 });
    }
  } else if (e.key >= '1' && e.key <= '6') {
    const id = S.inventory[Number(e.key) - 1];
    if (id) {
      S.selected = S.selected === id ? null : id;
      sfx.click();
    }
  } else if (e.key === 'h' || e.key === 'H') {
    if (S.mode === 'playing') {
      useHint(S);
      sfx.click();
    }
  } else if (e.key === 'm' || e.key === 'M') {
    ensureAudio();
    toggleMute();
  } else if (e.key === 'r' || e.key === 'R') {
    S = newState();
    S.mode = 'playing';
    say(S, 'Rain on the roof, salt on the air. The lamp is dark — and a ship is coming.');
  } else if (e.key === 'Escape' && S.mode === 'dials') {
    S.mode = 'playing';
  }
});

/** Staged states for the screenshots: real game states, timer paused. */
function applyShot(shot) {
  shotMode = true;
  S.dialogueAt = 999;
  if (shot === 'room') {
    S.mode = 'playing';
    S.scene = 'room';
    S.flags.doorOpen = true;
    S.maraX = 620;
    S.maraTarget = 620;
    giveItem(S, 'key');
    giveItem(S, 'oilcan');
    S.shipTime = 420;
    say(S, 'The keeper’s room. Dust, whale oil, and a desk drawer that sticks.');
    S.dialogueAt = 999;
  } else if (shot === 'dials') {
    S.mode = 'dials';
    S.scene = 'lamp';
    S.flags.doorOpen = true;
    S.flags.oilFilled = true;
    S.flags.lampOiled = true;
    S.maraX = 640;
    S.maraTarget = 640;
    giveItem(S, 'key');
    giveItem(S, 'oilcan');
    giveItem(S, 'matches');
    giveItem(S, 'note');
    S.dials = [4, 1, 0];
    S.shipTime = 300;
    say(S, 'Three dials, each 0 to 9. The keeper’s note knows the numbers.');
    S.dialogueAt = 999;
  } else if (shot === 'win') {
    S.mode = 'won';
    S.scene = 'lamp';
    S.flags.doorOpen = true;
    S.flags.oilFilled = true;
    S.flags.lampOiled = true;
    S.flags.cabinetOpen = true;
    S.flags.prismPlaced = true;
    S.flags.lampLit = true;
    S.maraX = 640;
    S.maraTarget = 640;
    giveItem(S, 'key');
    giveItem(S, 'oilcan');
    giveItem(S, 'matches');
    giveItem(S, 'note');
    S.elapsed = 372;
    S.clicks = 34;
    S.hintsUsed = 0;
    S.shipTime = 180;
    say(S, 'The match kisses the wick — light floods the lens, and a white beam sweeps out to sea!');
    S.dialogueAt = 999;
  }
  // 'start' (or anything else) keeps the title screen.
}

const params = new URLSearchParams(location.search);
if (params.get('shot')) applyShot(params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  // Mara walks.
  const dx = S.maraTarget - S.maraX;
  if (Math.abs(dx) > 4) {
    const step = Math.sign(dx) * 260 * dt;
    S.maraX += Math.abs(step) >= Math.abs(dx) ? dx : step;
    if (now - lastStep > 240) {
      lastStep = now;
      if (S.mode === 'playing') sfx.step();
    }
  } else if (pending) {
    const hs = pending.hotspot;
    pending = null;
    applyUse(hs);
  }

  // Dialogue typewriter.
  if (S.dialogueAt < S.dialogue.length) S.dialogueAt += dt;

  // Ship timer.
  if (S.mode === 'playing' && !shotMode) {
    S.elapsed += dt;
    S.shipTime -= dt;
    if (S.shipTime <= 0) {
      S.shipTime = 0;
      S.mode = 'lost';
      sfx.lose();
      say(S, 'The ship has turned back into the storm.');
    }
  }

  ui.nav = SCENES[S.scene].nav;
  render(ctx, S, ui, t);
  statusEl.textContent = S.dialogue;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
