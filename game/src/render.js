// The Clockwork Lighthouse — all canvas painting.
//
// The scene is painted fresh every frame from the state: sky, sea, rooms,
// props, Mara, the inventory strip, the dialogue bar and the overlays
// (title, lens-cabinet dials, win, lose). No image files are used; the
// "painted" look comes from layered gradients and soft shapes.

import { ITEMS, stars } from './state.js';

export const W = 1280;
export const H = 800;
const SCENE_H = 640;
const INV_Y = 648;
const INV_H = 88;
const DLG_Y = 744;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [p, c] of stops) g.addColorStop(p, c);
  return g;
}

/** Deterministic rain: 90 drops, seeded once. */
const RAIN = Array.from({ length: 90 }, (_, i) => {
  const s = (i * 2654435761) % 1000 / 1000;
  const s2 = (i * 40503) % 1000 / 1000;
  return { x: s * W, y: s2 * SCENE_H, len: 14 + s2 * 14, sp: 420 + s * 260 };
});

function paintRain(ctx, t) {
  ctx.strokeStyle = 'rgba(180, 200, 230, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const d of RAIN) {
    const y = (d.y + t * d.sp) % (SCENE_H + 40) - 20;
    ctx.moveTo(d.x, y);
    ctx.lineTo(d.x - 3, y + d.len);
  }
  ctx.stroke();
  // Occasional distant lightning: a brief pale wash.
  if ((t % 17) < 0.14) {
    ctx.fillStyle = `rgba(220, 230, 255, ${0.10 * (1 - (t % 17) / 0.14)})`;
    ctx.fillRect(0, 0, W, SCENE_H);
  }
}

function paintSea(ctx, t, horizonY) {
  ctx.fillStyle = grad(ctx, 0, horizonY, 0, SCENE_H, [[0, '#2c4258'], [1, '#16222f']]);
  ctx.fillRect(0, horizonY, W, SCENE_H - horizonY);
  ctx.strokeStyle = 'rgba(200, 220, 240, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = horizonY + 26 + i * 34;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const yy = y + Math.sin(x / 90 + t * 1.4 + i * 1.7) * 5;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function paintLighthouse(ctx, x, top, w, baseY, lit) {
  // Tapered tower.
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath();
  ctx.moveTo(x + 14, baseY);
  ctx.lineTo(x + 26, top + 90);
  ctx.lineTo(x + w - 26, top + 90);
  ctx.lineTo(x + w - 14, baseY);
  ctx.closePath();
  ctx.fill();
  // Two dark bands.
  ctx.fillStyle = '#3a3f4a';
  ctx.fillRect(x + 20, top + 150, w - 40, 26);
  ctx.fillRect(x + 17, top + 260, w - 34, 26);
  // Gallery + lamp room.
  ctx.fillStyle = '#23262e';
  ctx.fillRect(x + 8, top + 40, w - 16, 52);
  ctx.fillStyle = lit ? '#ffe9a8' : '#31404f';
  ctx.fillRect(x + 20, top + 48, w - 40, 36);
  // Roof.
  ctx.fillStyle = '#8c2f26';
  ctx.beginPath();
  ctx.moveTo(x - 4, top + 42);
  ctx.lineTo(x + w / 2, top - 6);
  ctx.lineTo(x + w + 4, top + 42);
  ctx.closePath();
  ctx.fill();
  if (lit) {
    const glow = ctx.createRadialGradient(x + w / 2, top + 66, 8, x + w / 2, top + 66, 190);
    glow.addColorStop(0, 'rgba(255, 230, 150, 0.55)');
    glow.addColorStop(1, 'rgba(255, 230, 150, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 160, top - 140, w + 320, 400);
  }
}

function drawMara(ctx, x, groundY, face, walk, t, lampGlow) {
  const bob = walk ? Math.sin(t * 14) * 2.5 : Math.sin(t * 2) * 1;
  const y = groundY + bob;
  ctx.save();
  ctx.translate(x, y);
  // Cloak.
  ctx.fillStyle = '#2e4a4a';
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.quadraticCurveTo(-26, -70, -24, -6);
  ctx.quadraticCurveTo(-24, 2, -14, 2);
  ctx.lineTo(14, 2);
  ctx.quadraticCurveTo(24, 2, 24, -6);
  ctx.quadraticCurveTo(26, -70, 0, -78);
  ctx.fill();
  // Hood + face shadow.
  ctx.fillStyle = '#24403f';
  ctx.beginPath();
  ctx.arc(0, -76, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath();
  ctx.arc(face * 4, -76, 8, 0, Math.PI * 2);
  ctx.fill();
  // Hand lantern.
  const lx = face * 26;
  ctx.strokeStyle = '#6b5a34';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(face * 14, -46);
  ctx.lineTo(lx, -34);
  ctx.stroke();
  ctx.fillStyle = '#3a2f18';
  rr(ctx, lx - 6, -34, 12, 16, 3);
  ctx.fill();
  if (lampGlow) {
    const glow = ctx.createRadialGradient(lx, -26, 2, lx, -26, 46);
    glow.addColorStop(0, 'rgba(255, 210, 120, 0.5)');
    glow.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 46, -72, 92, 92);
    ctx.fillStyle = '#ffe6a0';
    ctx.beginPath();
    ctx.arc(lx, -26, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ---------------- scene painters ---------------- */

function paintShore(ctx, S, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 400, [[0, '#1c2735'], [0.7, '#4a5a6a'], [1, '#8a7f66']]);
  ctx.fillRect(0, 0, W, 400);
  // Clouds.
  ctx.fillStyle = 'rgba(220, 225, 235, 0.16)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * 6) % (W + 300)) - 150;
    ctx.beginPath();
    ctx.ellipse(cx, 70 + i * 42, 120, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  paintSea(ctx, t, 330);
  // Sand.
  ctx.fillStyle = grad(ctx, 0, 470, 0, SCENE_H, [[0, '#8a7a5c'], [1, '#5d4f38']]);
  ctx.fillRect(0, 470, W, SCENE_H - 470);
  // Lighthouse.
  paintLighthouse(ctx, 620, 70, 150, 560, S.flags.lampLit);
  // Door.
  ctx.fillStyle = S.flags.doorOpen ? '#1a1210' : '#4a3220';
  rr(ctx, 668, 420, 54, 140, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(712, 492, 4, 0, Math.PI * 2);
  ctx.fill();
  // Rowboat.
  ctx.fillStyle = '#6e4a2f';
  ctx.beginPath();
  ctx.moveTo(90, 500);
  ctx.quadraticCurveTo(200, 540, 310, 500);
  ctx.lineTo(300, 530);
  ctx.quadraticCurveTo(200, 566, 100, 530);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5f3a';
  ctx.fillRect(120, 492, 160, 10);
  // Crate.
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(340, 500, 110, 70);
  ctx.strokeStyle = '#5d4225';
  ctx.lineWidth = 3;
  ctx.strokeRect(340, 500, 110, 70);
  ctx.beginPath();
  ctx.moveTo(340, 500);
  ctx.lineTo(450, 570);
  ctx.moveTo(450, 500);
  ctx.lineTo(340, 570);
  ctx.stroke();
  // Rain barrel.
  ctx.fillStyle = '#4a3a28';
  rr(ctx, 820, 480, 90, 90, 8);
  ctx.fill();
  ctx.fillStyle = '#2c4a5e';
  ctx.fillRect(826, 484, 78, 12);
  // Gull.
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(1020, 168, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1044, 160, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.moveTo(1050, 160);
  ctx.lineTo(1060, 163);
  ctx.lineTo(1050, 166);
  ctx.fill();
  // Signpost.
  ctx.fillStyle = '#5d4225';
  ctx.fillRect(1130, 430, 10, 130);
  ctx.fillStyle = '#7a5a34';
  rr(ctx, 1080, 420, 110, 34, 4);
  ctx.fill();
  ctx.fillStyle = '#e8e2d2';
  ctx.font = 'bold 15px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText('GREYHOOK', 1135, 442);
  ctx.textAlign = 'left';
  paintRain(ctx, t);
}

function paintRoom(ctx, S, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, SCENE_H, [[0, '#3a2f26'], [1, '#241c15']]);
  ctx.fillRect(0, 0, W, SCENE_H);
  // Stone wall blocks.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 380; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  // Wooden floor.
  ctx.fillStyle = '#4a3624';
  ctx.fillRect(0, 520, W, SCENE_H - 520);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  for (let x = 0; x < W; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, 520);
    ctx.lineTo(x, SCENE_H);
    ctx.stroke();
  }
  // Desk + drawer.
  ctx.fillStyle = '#5d4225';
  ctx.fillRect(180, 480, 200, 16);
  ctx.fillRect(190, 496, 12, 84);
  ctx.fillRect(358, 496, 12, 84);
  ctx.fillStyle = '#6e4f2e';
  rr(ctx, 200, 380, 160, 100, 6);
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(280, 430, 7, 0, Math.PI * 2);
  ctx.fill();
  // Portrait.
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(450, 180, 120, 150);
  ctx.fillStyle = '#6e5138';
  ctx.fillRect(458, 188, 104, 134);
  // Shoulders and coat.
  ctx.fillStyle = '#2e3440';
  ctx.beginPath();
  ctx.moveTo(478, 322);
  ctx.quadraticCurveTo(510, 272, 542, 322);
  ctx.closePath();
  ctx.fill();
  // White collar.
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath();
  ctx.moveTo(502, 292);
  ctx.lineTo(510, 304);
  ctx.lineTo(518, 292);
  ctx.closePath();
  ctx.fill();
  // Face.
  ctx.fillStyle = '#e8c9a0';
  ctx.beginPath();
  ctx.arc(510, 238, 20, 0, Math.PI * 2);
  ctx.fill();
  // Grey hair and beard.
  ctx.fillStyle = '#c9c9c9';
  ctx.beginPath();
  ctx.arc(510, 230, 20, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(510, 256, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Oil drum.
  ctx.fillStyle = '#37424e';
  rr(ctx, 520, 430, 130, 150, 10);
  ctx.fill();
  ctx.fillStyle = '#2c343d';
  ctx.fillRect(520, 470, 130, 10);
  ctx.fillRect(520, 520, 130, 10);
  ctx.fillStyle = '#c9a227';
  ctx.font = 'bold 16px Georgia';
  ctx.fillText('OIL', 572, 510);
  // Fireplace.
  ctx.fillStyle = '#5d5a52';
  ctx.fillRect(820, 380, 180, 200);
  ctx.fillStyle = '#1a1210';
  rr(ctx, 850, 440, 120, 140, 8);
  ctx.fill();
  if (S.flags.fireLit) {
    const flick = 0.75 + Math.sin(t * 9) * 0.12 + Math.sin(t * 23) * 0.08;
    const glow = ctx.createRadialGradient(910, 500, 8, 910, 500, 150);
    glow.addColorStop(0, `rgba(255, 170, 60, ${0.5 * flick})`);
    glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(760, 350, 300, 280);
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.moveTo(880, 560);
    ctx.quadraticCurveTo(890, 500 - flick * 30, 910, 480 - flick * 26);
    ctx.quadraticCurveTo(930, 500 - flick * 30, 940, 560);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#4a3624';
    ctx.fillRect(872, 520, 76, 40);
  }
  // Kettle.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(745, 530, 26, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(719, 530, 52, 10);
  // Stairs arch.
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.moveTo(1100, 600);
  ctx.lineTo(1100, 340);
  ctx.quadraticCurveTo(1165, 280, 1230, 340);
  ctx.lineTo(1230, 600);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 150, 0.12)';
  ctx.beginPath();
  ctx.moveTo(1120, 600);
  ctx.lineTo(1120, 360);
  ctx.quadraticCurveTo(1165, 310, 1210, 360);
  ctx.lineTo(1210, 600);
  ctx.closePath();
  ctx.fill();
  // Dust motes.
  ctx.fillStyle = 'rgba(255, 230, 180, 0.35)';
  for (let i = 0; i < 14; i++) {
    const x = (i * 173 + t * 8) % W;
    const y = 120 + ((i * 97) % 380) + Math.sin(t + i) * 8;
    ctx.fillRect(x, y, 2, 2);
  }
}

function paintLamp(ctx, S, t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, SCENE_H, [[0, '#101623'], [1, '#232a38']]);
  ctx.fillRect(0, 0, W, SCENE_H);
  // Windows with the storm outside.
  for (const wx of [120, 980]) {
    ctx.fillStyle = '#0c1420';
    rr(ctx, wx, 110, 180, 170, 10);
    ctx.fill();
    ctx.fillStyle = '#31404f';
    ctx.fillRect(wx + 8, 118, 164, 154);
    ctx.fillStyle = '#4a6a84';
    ctx.beginPath();
    ctx.moveTo(wx + 20, 260);
    ctx.quadraticCurveTo(wx + 90, 210, wx + 160, 260);
    ctx.lineTo(wx + 160, 272);
    ctx.lineTo(wx + 20, 272);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0c1420';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wx + 90, 118);
    ctx.lineTo(wx + 90, 272);
    ctx.moveTo(wx + 8, 195);
    ctx.lineTo(wx + 172, 195);
    ctx.stroke();
  }
  // Floor: brass-ringed circle.
  ctx.fillStyle = '#2c2620';
  ctx.beginPath();
  ctx.ellipse(640, 600, 420, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6f3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(640, 600, 420, 40, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Lens cabinet.
  ctx.fillStyle = '#6e5a26';
  rr(ctx, 180, 320, 170, 220, 8);
  ctx.fill();
  ctx.strokeStyle = '#4a3d18';
  ctx.lineWidth = 3;
  ctx.strokeRect(196, 336, 138, 188);
  if (S.flags.cabinetOpen) {
    ctx.fillStyle = '#1a1210';
    ctx.fillRect(196, 336, 138, 188);
  } else {
    ctx.fillStyle = '#c9a227';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(226 + i * 44, 400, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1a1210';
    ctx.font = 'bold 20px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(S.dials.join(' '), 265, 468);
    ctx.textAlign = 'left';
  }
  // Logbook stand.
  ctx.fillStyle = '#5d4225';
  ctx.fillRect(470, 540, 16, 60);
  ctx.fillRect(430, 520, 100, 12);
  ctx.fillStyle = '#e8e2d2';
  ctx.save();
  ctx.translate(480, 520);
  ctx.rotate(-0.06);
  ctx.fillRect(-46, -26, 92, 30);
  ctx.strokeStyle = '#8a7f66';
  ctx.strokeRect(-46, -26, 92, 30);
  ctx.restore();
  // The great lamp.
  ctx.fillStyle = '#8a6f3a';
  ctx.fillRect(600, 520, 80, 30);
  ctx.fillStyle = '#3a3f4a';
  rr(ctx, 576, 300, 128, 220, 10);
  ctx.fill();
  ctx.fillStyle = S.flags.lampLit ? '#ffe9a8' : '#31404f';
  rr(ctx, 592, 320, 96, 160, 8);
  ctx.fill();
  if (S.flags.lampLit) {
    const glow = ctx.createRadialGradient(640, 400, 10, 640, 400, 260);
    glow.addColorStop(0, 'rgba(255, 230, 150, 0.6)');
    glow.addColorStop(1, 'rgba(255, 230, 150, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(340, 100, 600, 500);
  }
  // Lens housing.
  ctx.fillStyle = '#8a6f3a';
  rr(ctx, 880, 300, 180, 200, 10);
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.moveTo(920, 330);
  ctx.lineTo(1020, 330);
  ctx.lineTo(970, 460);
  ctx.closePath();
  ctx.fill();
  if (S.flags.prismPlaced) {
    ctx.fillStyle = 'rgba(200, 230, 255, 0.75)';
    ctx.beginPath();
    ctx.moveTo(930, 340);
    ctx.lineTo(1010, 340);
    ctx.lineTo(970, 450);
    ctx.closePath();
    ctx.fill();
  }
  // The beam, once the lamp is lit.
  if (S.flags.lampLit) {
    const ang = -0.5 + Math.sin(t * 0.45) * 0.55;
    ctx.save();
    ctx.translate(640, 400);
    ctx.rotate(ang);
    const beam = ctx.createLinearGradient(0, 0, 620, 0);
    beam.addColorStop(0, 'rgba(255, 240, 180, 0.55)');
    beam.addColorStop(1, 'rgba(255, 240, 180, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(620, -110);
    ctx.lineTo(620, 110);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/* ---------------- inventory icons ---------------- */

function drawIcon(ctx, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s / 40, s / 40);
  ctx.lineWidth = 2.5;
  if (id === 'key') {
    ctx.strokeStyle = '#d8b13a';
    ctx.fillStyle = '#e8c94a';
    ctx.beginPath();
    ctx.arc(-6, -8, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(12, 8);
    ctx.lineTo(8, 12);
    ctx.lineTo(4, 8);
    ctx.lineTo(0, 12);
    ctx.lineTo(-4, 8);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'oilcan' || id === 'oilcan_full') {
    ctx.fillStyle = '#5a6a7a';
    rr(ctx, -12, -6, 22, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#5a6a7a';
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.lineTo(18, -12);
    ctx.stroke();
    if (id === 'oilcan_full') {
      ctx.fillStyle = '#d8a13a';
      ctx.fillRect(-9, 2, 16, 6);
    }
  } else if (id === 'matches') {
    ctx.fillStyle = '#8c2f26';
    rr(ctx, -12, -8, 24, 16, 3);
    ctx.fill();
    ctx.strokeStyle = '#e8e2d2';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(-6, 5);
    ctx.lineTo(2, 5);
    ctx.stroke();
  } else if (id === 'note') {
    ctx.fillStyle = '#efe8d2';
    ctx.save();
    ctx.rotate(-0.12);
    ctx.fillRect(-11, -13, 22, 26);
    ctx.strokeStyle = '#7a7f66';
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(7, -5);
    ctx.moveTo(-7, 1);
    ctx.lineTo(7, 1);
    ctx.moveTo(-7, 7);
    ctx.lineTo(3, 7);
    ctx.stroke();
    ctx.restore();
  } else if (id === 'prism') {
    ctx.fillStyle = 'rgba(180, 220, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(14, 10);
    ctx.lineTo(-14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ff9a9a';
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.lineTo(14, 10);
    ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- main render ---------------- */

export function render(ctx, S, ui, t) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, W, H);

  if (S.mode === 'title') {
    paintShore(ctx, S, t);
    ctx.fillStyle = 'rgba(8, 10, 16, 0.55)';
    ctx.fillRect(0, 0, W, SCENE_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2e9c9';
    ctx.font = 'bold 64px Georgia';
    ctx.fillText('The Clockwork Lighthouse', W / 2, 250);
    ctx.fillStyle = '#c9b98a';
    ctx.font = 'italic 26px Georgia';
    ctx.fillText('A point and click adventure in three rooms and one long night.', W / 2, 300);
    ctx.fillStyle = '#e8e2d2';
    ctx.font = '24px Georgia';
    ctx.fillText('The lamp is dark. A ship is coming. You are the keeper now.', W / 2, 360);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px Georgia';
    ctx.fillText('— Click to begin —', W / 2, 440);
    ctx.fillStyle = '#8a93a5';
    ctx.font = '17px Verdana';
    ctx.fillText('Click hotspots to look and use. Click an inventory object, then a hotspot, to use it on something.', W / 2, 500);
    ctx.fillText('Tab cycles hotspots · Enter uses one · H hints · M mutes · R restarts', W / 2, 528);
    ctx.textAlign = 'left';
    drawInventory(ctx, S, ui, t);
    return;
  }

  // Scene.
  if (S.scene === 'shore') paintShore(ctx, S, t);
  else if (S.scene === 'room') paintRoom(ctx, S, t);
  else paintLamp(ctx, S, t);

  // Nav arrows.
  drawNav(ctx, S, ui);

  // Hover outline + label.
  if (ui.hover && ui.hover.kind === 'hotspot') {
    const [x, y, w, h] = ui.hover.rect;
    ctx.strokeStyle = 'rgba(255, 220, 120, 0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    rr(ctx, x - 6, y - 6, w + 12, h + 12, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 18px Georgia';
    const label = ui.hover.label;
    const tw = ctx.measureText(label).width;
    const lx = Math.max(12, Math.min(W - tw - 24, ui.mouse.x + 14));
    const ly = Math.max(12, ui.mouse.y - 30);
    ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
    rr(ctx, lx - 6, ly - 20, tw + 12, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(label, lx, ly + 2);
  }

  // Hint pulse.
  if (S.hintHotspot && S.hintHotspot.scene === S.scene) {
    const hs = hotspotById(S.hintHotspot.id);
    if (hs) {
      const [x, y, w, h] = hs.rect;
      const p = 0.5 + Math.sin(t * 5) * 0.5;
      ctx.strokeStyle = `rgba(255, 200, 60, ${0.4 + p * 0.5})`;
      ctx.lineWidth = 4;
      rr(ctx, x - 10 - p * 6, y - 10 - p * 6, w + 20 + p * 12, h + 20 + p * 12, 12);
      ctx.stroke();
    }
  }

  // Mara.
  const ground = S.scene === 'shore' ? 560 : S.scene === 'room' ? 600 : 610;
  const walking = Math.abs(S.maraTarget - S.maraX) > 4;
  drawMara(ctx, S.maraX, ground, S.maraFace, walking, t, S.mode === 'playing');

  // Ship timer.
  drawShipTimer(ctx, S);

  drawInventory(ctx, S, ui, t);
  drawDialogue(ctx, S, t);

  if (S.mode === 'dials') drawDials(ctx, S, ui, t);
  if (S.mode === 'won') drawWin(ctx, S, t);
  if (S.mode === 'lost') drawLose(ctx, S, t);
}

function hotspotById(id) {
  // Imported lazily to avoid a cycle: scenes.js does not import render.js.
  return HOTSPOTS[id] || null;
}
// Filled in by main.js after import (render needs the rects, scenes owns them).
export const HOTSPOTS = {};

function drawNav(ctx, S, ui) {
  const y = 300;
  const draw = (x, dir, active) => {
    ctx.fillStyle = active ? 'rgba(255, 220, 120, 0.25)' : 'rgba(10, 14, 20, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 226, 210, 0.8)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#e8e2d2';
    ctx.font = 'bold 30px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText(dir, x, y + 10);
    ctx.textAlign = 'left';
  };
  const nav = ui.nav || { left: null, right: null };
  if (nav.left) draw(36, '‹', ui.hover && ui.hover.kind === 'nav' && ui.hover.dir === 'left');
  if (nav.right) draw(W - 36, '›', ui.hover && ui.hover.kind === 'nav' && ui.hover.dir === 'right');
}

function drawShipTimer(ctx, S) {
  const frac = Math.max(0, S.shipTime / 600);
  const x = W - 300;
  const y = 18;
  ctx.fillStyle = 'rgba(10, 14, 20, 0.55)';
  rr(ctx, x - 12, y - 6, 280, 46, 8);
  ctx.fill();
  // Tiny ship.
  ctx.fillStyle = '#c9d4e0';
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 22);
  ctx.lineTo(x + 34, y + 22);
  ctx.lineTo(x + 30, y + 30);
  ctx.lineTo(x + 12, y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + 18, y + 8, 3, 14);
  // Bar.
  ctx.fillStyle = '#2c343d';
  rr(ctx, x + 48, y + 12, 180, 12, 6);
  ctx.fill();
  ctx.fillStyle = frac > 0.35 ? '#7fb069' : frac > 0.15 ? '#d8a13a' : '#c94f38';
  if (frac > 0) {
    rr(ctx, x + 48, y + 12, 180 * frac, 12, 6);
    ctx.fill();
  }
  ctx.fillStyle = '#d8d3c3';
  ctx.font = '15px Verdana';
  const mins = Math.ceil(S.shipTime / 60);
  ctx.fillText(`The ship waits · ${mins}m`, x + 48, y + 34);
}

function drawInventory(ctx, S, ui, t) {
  ctx.fillStyle = '#141821';
  ctx.fillRect(0, INV_Y, W, INV_H);
  ctx.strokeStyle = '#2a2f3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, INV_Y);
  ctx.lineTo(W, INV_Y);
  ctx.stroke();
  ctx.fillStyle = '#7d8598';
  ctx.font = 'bold 14px Verdana';
  ctx.fillText('PACK', 16, INV_Y + 24);
  const slotW = 76;
  const gap = 10;
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * (slotW + gap);
    const y = INV_Y + 8;
    const id = S.inventory[i];
    const selected = id && S.selected === id;
    ctx.fillStyle = selected ? '#3a2f14' : '#1e242f';
    rr(ctx, x, y, slotW, 72, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e8c94a' : '#333a47';
    ctx.lineWidth = selected ? 3 : 2;
    ctx.stroke();
    if (id) {
      drawIcon(ctx, id, x + slotW / 2, y + 30, 44);
      ctx.fillStyle = '#c9c4b2';
      ctx.font = '12px Verdana';
      ctx.textAlign = 'center';
      ctx.fillText(ITEMS[id].name, x + slotW / 2, y + 62);
      ctx.textAlign = 'left';
    }
  }
  // Hint + mute buttons.
  const bx = W - 190;
  ctx.fillStyle = '#1e242f';
  rr(ctx, bx, INV_Y + 14, 78, 60, 8);
  ctx.fill();
  ctx.strokeStyle = '#333a47';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#e8c94a';
  ctx.font = 'bold 22px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText('?', bx + 39, INV_Y + 52);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7d8598';
  ctx.font = '12px Verdana';
  ctx.textAlign = 'center';
  ctx.fillText('Hint (H)', bx + 39, INV_Y + 70);
  ctx.textAlign = 'left';
}

function drawDialogue(ctx, S, t) {
  ctx.fillStyle = 'rgba(10, 12, 18, 0.9)';
  ctx.fillRect(0, DLG_Y, W, H - DLG_Y);
  ctx.fillStyle = '#e8e0c8';
  ctx.font = 'italic 21px Georgia';
  const shown = Math.floor(S.dialogueAt * 45);
  ctx.fillText(S.dialogue.slice(0, shown), 24, DLG_Y + 34, W - 48);
}

function drawDials(ctx, S, ui, t) {
  ctx.fillStyle = 'rgba(5, 7, 12, 0.7)';
  ctx.fillRect(0, 0, W, H);
  const pw = 560;
  const ph = 430;
  const px = (W - pw) / 2;
  const py = 150;
  ctx.fillStyle = '#f2ecdc';
  rr(ctx, px, py, pw, ph, 14);
  ctx.fill();
  ctx.fillStyle = '#2c2620';
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px Georgia';
  ctx.fillText('Lens Cabinet', W / 2, py + 52);
  ctx.fillStyle = '#5d5648';
  ctx.font = 'italic 18px Georgia';
  ctx.fillText('Three dials, each 0 to 9. Click a dial to turn it.', W / 2, py + 86);
  ctx.fillStyle = '#5d5648';
  ctx.font = '17px Georgia';
  ctx.fillText('The keeper’s note says: 4 gulls, 1 boat, 3 stars.', W / 2, py + 112);
  for (let i = 0; i < 3; i++) {
    const dx = px + 90 + i * 130;
    const dy = py + 150;
    const hov = ui.hover && ui.hover.kind === 'dial' && ui.hover.index === i;
    ctx.fillStyle = hov ? '#ffe9a8' : '#ffffff';
    rr(ctx, dx, dy, 100, 110, 10);
    ctx.fill();
    ctx.strokeStyle = '#8a7f66';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#2c2620';
    ctx.font = 'bold 64px Georgia';
    ctx.fillText(String(S.dials[i]), dx + 50, dy + 78);
  }
  // Open button.
  ctx.fillStyle = '#1a73e8';
  rr(ctx, px + 130, py + 300, 140, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Georgia';
  ctx.fillText('Open', px + 200, py + 336);
  // Close button.
  ctx.fillStyle = '#5d5648';
  rr(ctx, px + 290, py + 300, 140, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('Close', px + 360, py + 336);
  ctx.textAlign = 'left';
}

function drawWin(ctx, S, t) {
  ctx.fillStyle = 'rgba(8, 10, 16, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 56px Georgia';
  ctx.fillText('The Light Lives!', W / 2, 250);
  ctx.fillStyle = '#f2e9c9';
  ctx.font = 'italic 24px Georgia';
  ctx.fillText('The beam sweeps out to sea — and the ship answers with three blasts of her horn.', W / 2, 300);
  ctx.fillStyle = '#e8e2d2';
  ctx.font = '22px Georgia';
  const mins = Math.floor(S.elapsed / 60);
  const secs = Math.floor(S.elapsed % 60);
  ctx.fillText(`Solved in ${mins}:${String(secs).padStart(2, '0')} · ${S.clicks} clicks · ${S.hintsUsed} hints`, W / 2, 360);
  ctx.fillStyle = '#e8c94a';
  ctx.font = '44px Georgia';
  ctx.fillText('★'.repeat(stars(S)), W / 2, 420);
  ctx.fillStyle = '#8a93a5';
  ctx.font = '20px Georgia';
  ctx.fillText('Click to play again', W / 2, 480);
  ctx.textAlign = 'left';
}

function drawLose(ctx, S, t) {
  ctx.fillStyle = 'rgba(8, 10, 16, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8a13a';
  ctx.font = 'bold 48px Georgia';
  ctx.fillText('The Ship Has Turned Back', W / 2, 280);
  ctx.fillStyle = '#e8e2d2';
  ctx.font = 'italic 24px Georgia';
  ctx.fillText('Her lights fade into the storm. But the lamp is still here — and so are you.', W / 2, 330);
  ctx.fillStyle = '#f2e9c9';
  ctx.font = '22px Georgia';
  ctx.fillText('Click to keep trying — you keep everything you have found.', W / 2, 400);
  ctx.textAlign = 'left';
}
