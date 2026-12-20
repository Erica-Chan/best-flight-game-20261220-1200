// Emberline Rescue — instruments, objective banner, minimap and screens.
// Big lit numbers first: ALT / SPD / HDG must read in a thumbnail.

import { MISSIONS, VALLEY } from './config.js';
import { firesLeft, headingDeg, objective } from './sim.js';

const FONT = 'system-ui, "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(10,26,38,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,77,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function instrument(ctx, x, y, label, value, unit, warn = false) {
  panel(ctx, x, y, 132, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText(label, x + 12, y + 22);
  ctx.fillStyle = warn ? '#ff6b4a' : '#ffffff';
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(value, x + 12, y + 58);
  ctx.fillStyle = '#bfe3f5';
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText(unit, x + 92, y + 58);
}

function bar(ctx, x, y, w, label, frac, color, text) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * Math.min(1, frac)), 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 5);
}

function drawCompass(ctx, game, view) {
  const cx = view.w / 2;
  panel(ctx, cx - 190, 14, 380, 44, 0.6);
  const hdg = headingDeg(game.plane.heading);
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((Math.round(hdg / 15) * 15 + d) % 360 + 360) % 360;
    const x = cx + (d - (hdg % 15)) * 3.1;
    if (x < cx - 178 || x > cx + 178) continue;
    const name = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[deg];
    ctx.fillStyle = name ? '#ffd34d' : '#bfe3f5';
    ctx.font = `800 ${name ? 18 : 13}px ${FONT}`;
    ctx.fillText(name ?? String(deg).padStart(3, '0'), x, 42);
  }
  ctx.fillStyle = '#ff6b4a';
  ctx.beginPath();
  ctx.moveTo(cx - 8, 16);
  ctx.lineTo(cx + 8, 16);
  ctx.lineTo(cx, 28);
  ctx.closePath();
  ctx.fill();
}

function drawMinimap(ctx, game, view) {
  const size = 178;
  const x0 = 18;
  const y0 = view.h - size - 18;
  panel(ctx, x0 - 6, y0 - 6, size + 12, size + 12, 0.66);
  const toMap = (x, z) => [
    x0 + ((x + VALLEY.size / 2) / VALLEY.size) * size,
    y0 + ((z + VALLEY.size / 2) / VALLEY.size) * size,
  ];
  ctx.fillStyle = '#69a854';
  ctx.fillRect(x0, y0, size, size);
  const [lx, ly] = toMap(VALLEY.lake.x, VALLEY.lake.z);
  ctx.fillStyle = '#2e9fd8';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 23, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  const [rx, ry] = toMap(VALLEY.runway.x, VALLEY.runway.z);
  ctx.fillStyle = '#3c4148';
  ctx.fillRect(rx - 3, ry - 14, 6, 28);
  const [tx, ty] = toMap(VALLEY.town.x, VALLEY.town.z);
  ctx.fillStyle = '#f3e3c2';
  ctx.beginPath();
  ctx.arc(tx, ty, 7, 0, Math.PI * 2);
  ctx.fill();
  for (const fire of game.fires) {
    const [fx, fy] = toMap(fire.x, fire.z);
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(fire.out ? '✓' : '🔥', fx, fy + 5);
  }
  const [px, py] = toMap(game.plane.x, game.plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(game.plane.heading);
  ctx.fillStyle = '#ffd34d';
  ctx.strokeStyle = '#7a4a00';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(8, 9);
  ctx.lineTo(0, 4);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('VALLEY MAP', x0 + 4, y0 + 15);
}

export function drawHud(ctx, game, view) {
  const p = game.plane;
  instrument(ctx, 18, 18, 'ALTITUDE', String(Math.max(0, Math.round(p.alt))), 'm',
    p.airborne && p.alt < 26);
  instrument(ctx, 162, 18, 'SPEED', String(Math.round(p.speed)), 'm/s', p.stalled);
  instrument(ctx, 306, 18, 'HEADING', String(Math.round(headingDeg(p.heading))).padStart(3, '0'), '°');
  drawCompass(ctx, game, view);

  const rx = view.w - 252;
  panel(ctx, rx, 18, 234, 222);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText(`🔥 FIRES LEFT  ${firesLeft(game)} / ${game.fires.length}`, rx + 14, 46);
  bar(ctx, rx + 14, 74, 206, '💧 WATER TANK', p.water / 100, '#38bdf8',
    `${Math.round(p.water)}%`);
  bar(ctx, rx + 14, 116, 206, '⛽ FUEL', p.fuel / 100,
    p.fuel < 22 ? '#ff6b4a' : '#f7b731', `${Math.round(p.fuel)}%`);
  bar(ctx, rx + 14, 158, 206, '🏠 TOWN THREAT', game.threat / 100,
    game.threat > 70 ? '#ff3b30' : '#f97316', `${Math.round(game.threat)}%`);
  ctx.fillStyle = '#bfe3f5';
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`Hull ${Math.max(0, Math.round(p.hull))}% · Wind ${Math.round(game.mission.wind.x + game.windGust)} m/s E`, rx + 14, 202);
  ctx.fillText(`Score ${game.score}`, rx + 14, 226);

  // Objective banner, centre-top under the compass.
  const text = objective(game);
  ctx.font = `800 21px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  panel(ctx, view.w / 2 - w / 2, 70, w, 42, 0.78);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a3';
  ctx.fillText(text, view.w / 2, 98);

  if (game.message && game.time < game.messageUntil) {
    ctx.font = `700 19px ${FONT}`;
    const mw = ctx.measureText(game.message).width + 40;
    panel(ctx, view.w / 2 - mw / 2, view.h - 74, mw, 40, 0.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(game.message, view.w / 2, view.h - 48);
  }

  const warnings = [];
  if (p.stalled) warnings.push('⚠ STALL — nose down, add throttle');
  if (p.scooping) warnings.push('💧 SCOOPING — hold her steady…');
  if (p.airborne && p.water > 90 && firesLeft(game)) warnings.push('TANK FULL — SPACE over a fire to DROP');
  if (p.fuel < 18 && p.airborne) warnings.push('⚠ LOW FUEL');
  ctx.textAlign = 'center';
  warnings.forEach((warning, i) => {
    ctx.font = `800 24px ${FONT}`;
    ctx.fillStyle = '#ffdf6b';
    ctx.strokeStyle = 'rgba(90,20,0,0.85)';
    ctx.lineWidth = 5;
    ctx.strokeText(warning, view.w / 2, 150 + i * 32);
    ctx.fillText(warning, view.w / 2, 150 + i * 32);
  });

  // Throttle lever, bottom-right.
  const tx = view.w - 92;
  const ty = view.h - 212;
  panel(ctx, tx, ty, 64, 194, 0.66);
  ctx.fillStyle = '#ffd34d';
  ctx.font = `800 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('THR', tx + 32, ty + 22);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(tx + 22, ty + 34, 20, 128);
  ctx.fillStyle = '#f7b731';
  ctx.fillRect(tx + 22, ty + 34 + 128 * (1 - p.throttle), 20, 128 * p.throttle);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillText(`${Math.round(p.throttle * 100)}%`, tx + 32, ty + 184);

  drawMinimap(ctx, game, view);
}

function centrePanel(ctx, view, w, h) {
  panel(ctx, view.w / 2 - w / 2, view.h / 2 - h / 2, w, h, 0.86);
  return [view.w / 2, view.h / 2 - h / 2];
}

export function drawTitle(ctx, game, view) {
  const [cx, top] = centrePanel(ctx, view, 780, 560);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = `900 58px ${FONT}`;
  ctx.fillText('EMBERLINE RESCUE', cx, top + 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 23px ${FONT}`;
  ctx.fillText('Water-bomber pilot: scoop the lake, douse the fires, save the town.', cx, top + 112);
  ctx.font = `600 19px ${FONT}`;
  ctx.fillStyle = '#bfe3f5';
  ctx.fillText('Take off · skim Mirror Lake to fill the tank · SPACE drops the curtain · land home', cx, top + 144);

  MISSIONS.forEach((mission, i) => {
    const y = top + 178 + i * 62;
    const selected = i === game.missionIndex;
    ctx.fillStyle = selected ? 'rgba(247,183,49,0.92)' : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(cx - 330, y, 660, 52, 10);
    ctx.fill();
    ctx.fillStyle = selected ? '#3a2400' : '#ffffff';
    ctx.font = `800 21px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${mission.name}  —  ${mission.fires.length} fires`, cx - 310, y + 24);
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(mission.brief, cx - 310, y + 44);
    ctx.textAlign = 'center';
  });

  ctx.fillStyle = '#bfe3f5';
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('W/S throttle · ↑/↓ pitch · ←/→ bank · mouse steers', cx, top + 390);
  ctx.fillText('SPACE drop water · Shift brake · P pause · R restart', cx, top + 414);
  ctx.fillStyle = '#7ee2a0';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillText('Press ENTER or click to fly', cx, top + 456);
  ctx.fillStyle = '#bfe3f5';
  ctx.font = `600 16px ${FONT}`;
  ctx.fillText('Keys 1–3 pick a mission · M returns here · stall below 30 m/s · lead your drops', cx, top + 492);
}

export function drawEnd(ctx, game, view) {
  const won = game.phase === 'won';
  const [cx, top] = centrePanel(ctx, view, 720, 470);
  ctx.textAlign = 'center';
  ctx.font = '64px sans-serif';
  ctx.fillText(won ? '🏆' : '🔥', cx, top + 86);
  ctx.fillStyle = won ? '#7ee2a0' : '#ff8a66';
  ctx.font = `900 46px ${FONT}`;
  ctx.fillText(won ? 'TOWN SAVED!' : 'SORTIE LOST', cx, top + 146);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText(game.endReason, cx, top + 184);
  const p = game.plane;
  const rows = [
    ['Fires doused', `${game.fires.length - (won ? 0 : firesLeft(game))} / ${game.fires.length}`],
    ['Drops / scoops', `${game.drops} / ${game.scoops}`],
    ['Hull · fuel left', `${Math.max(0, Math.round(p.hull))}% · ${Math.round(p.fuel)}%`],
    ['Town threat', `${Math.round(game.threat)}%`],
    ['Time', `${Math.floor(game.time / 60)}:${String(Math.floor(game.time % 60)).padStart(2, '0')}`],
    ['SCORE', String(game.score)],
    ['GRADE', game.grade],
  ];
  rows.forEach(([label, value], i) => {
    const y = top + 228 + i * 30;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#bfe3f5';
    ctx.font = `700 19px ${FONT}`;
    ctx.fillText(label, cx - 18, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = i >= 5 ? '#ffd34d' : '#ffffff';
    ctx.font = `800 21px ${FONT}`;
    ctx.fillText(value, cx + 18, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7ee2a0';
  ctx.font = `900 24px ${FONT}`;
  ctx.fillText('ENTER fly again · M mission board', cx, top + 452);
}

export function drawPaused(ctx, view) {
  const [cx, top] = centrePanel(ctx, view, 460, 210);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd34d';
  ctx.font = `900 42px ${FONT}`;
  ctx.fillText('PAUSED', cx, top + 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('P resume · R restart · M mission board', cx, top + 122);
  ctx.fillText('W/S throttle · arrows fly · SPACE drop water', cx, top + 154);
}
