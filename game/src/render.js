// Emberline Rescue — chase-view rendering: sky, valley, fires, the bomber.
// Bright midday palette so every screenshot reads at thumbnail size.

import { VALLEY } from './config.js';
import { terrainHeight } from './sim.js';
import { CLOUDS, HOUSES, TREES, groundPolygon, project } from './world.js';

function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawSky(ctx, game, view) {
  const [top, mid, low] = game.mission.sky;
  const grad = ctx.createLinearGradient(0, 0, 0, view.horizon + 80);
  grad.addColorStop(0, top);
  grad.addColorStop(0.65, mid);
  grad.addColorStop(1, low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);

  // Sun with a warm halo, fixed to the north-east so turns read against it.
  const sunAngle = -game.plane.heading + 0.7;
  const sunX = view.w / 2 + Math.sin(sunAngle) * view.w * 0.62;
  const sunY = view.h * 0.14 + game.plane.pitch * 40;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255,244,190,0.95)');
  halo.addColorStop(0.25, 'rgba(255,232,160,0.45)');
  halo.addColorStop(1, 'rgba(255,232,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fillStyle = game.mission.sun;
  ctx.fill();

  for (const cloud of CLOUDS) {
    const pt = project(game, view, cloud.x, cloud.z, cloud.alt);
    if (!pt || pt.dist > 7000) continue;
    const s = cloud.scale * pt.scale * 0.55;
    if (s < 6) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const [ox, oy, r] of [[0, 0, 1], [-0.8, 0.16, 0.66], [0.85, 0.14, 0.72], [0.2, -0.3, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(pt.x + ox * s, pt.y + oy * s * 0.4, s * r, s * r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRidges(ctx, game, view) {
  // Two parallax ridge lines; snow caps on the far one.
  const layers = [
    { base: view.horizon - 6, amp: 120, color: '#7fa6c9', snow: true, speed: 260 },
    { base: view.horizon + 16, amp: 78, color: '#4e7d5a', snow: false, speed: 430 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(-40, view.horizon + 90);
    for (let x = -40; x <= view.w + 40; x += 36) {
      const t = (x + game.plane.heading * layer.speed) / 210;
      const y = layer.base - Math.abs(Math.sin(t)) * layer.amp
        - Math.sin(t * 2.7) * layer.amp * 0.22 + game.plane.pitch * 46;
      ctx.lineTo(x, y);
      if (layer.snow && Math.abs(Math.sin(t)) > 0.86) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.moveTo(x - 17, y + 22);
        ctx.lineTo(x, y - 2);
        ctx.lineTo(x + 17, y + 22);
        ctx.lineTo(x + 6, y + 13);
        ctx.lineTo(x, y + 19);
        ctx.lineTo(x - 7, y + 12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.lineTo(view.w + 40, view.horizon + 90);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
  }
}

function drawGround(ctx, game, view) {
  const grad = ctx.createLinearGradient(0, view.horizon, 0, view.h);
  grad.addColorStop(0, '#8fbf6d');
  grad.addColorStop(0.5, '#69a854');
  grad.addColorStop(1, '#4c8a44');
  ctx.fillStyle = grad;
  ctx.fillRect(0, view.horizon, view.w, view.h - view.horizon);

  // Mown-meadow checker patches, projected, far to near.
  const cell = 520;
  const p = game.plane;
  const cells = [];
  const cx0 = Math.floor((p.x - 3400) / cell);
  const cz0 = Math.floor((p.z - 3400) / cell);
  for (let i = 0; i < 14; i += 1) {
    for (let j = 0; j < 14; j += 1) {
      const x = (cx0 + i) * cell;
      const z = (cz0 + j) * cell;
      const d = Math.hypot(x + cell / 2 - p.x, z + cell / 2 - p.z);
      if (d < 3600) cells.push({ x, z, d, i: cx0 + i, j: cz0 + j });
    }
  }
  cells.sort((a, b) => b.d - a.d);
  for (const c of cells) {
    const pts = groundPolygon(game, view, [
      [c.x, c.z], [c.x + cell, c.z], [c.x + cell, c.z + cell], [c.x, c.z + cell],
    ]);
    if (!pts) continue;
    const high = terrainHeight(c.x + cell / 2, c.z + cell / 2);
    poly(ctx, pts, high > 90
      ? ((c.i + c.j) % 2 ? '#5d7f57' : '#688a5e')
      : ((c.i + c.j) % 2 ? 'rgba(255,244,180,0.10)' : 'rgba(20,70,30,0.10)'));
  }
}

function drawLakeAndStrip(ctx, game, view) {
  const { lake, runway } = VALLEY;
  const rim = [];
  const water = [];
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * Math.PI * 2;
    rim.push([lake.x + Math.cos(a) * lake.rx * 1.05, lake.z + Math.sin(a) * lake.rz * 1.08]);
    water.push([lake.x + Math.cos(a) * lake.rx, lake.z + Math.sin(a) * lake.rz]);
  }
  const rimPts = groundPolygon(game, view, rim);
  if (rimPts) poly(ctx, rimPts, '#d9c48f');
  const waterPts = groundPolygon(game, view, water);
  if (waterPts) {
    poly(ctx, waterPts, '#2e9fd8');
    const inner = groundPolygon(game, view, water.map(([x, z]) => [
      lake.x + (x - lake.x) * 0.72, lake.z + (z - lake.z) * 0.72,
    ]));
    if (inner) poly(ctx, inner, 'rgba(140,220,250,0.55)');
  }
  const label = project(game, view, lake.x, lake.z, 6);
  if (label && label.dist < 4200) {
    ctx.font = `700 ${Math.max(13, Math.min(26, label.scale * 26))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,60,90,0.85)';
    ctx.fillText('MIRROR LAKE — SCOOP HERE', label.x, label.y);
  }

  const hw = runway.width / 2;
  const hl = runway.length / 2;
  const strip = groundPolygon(game, view, [
    [runway.x - hw, runway.z - hl], [runway.x + hw, runway.z - hl],
    [runway.x + hw, runway.z + hl], [runway.x - hw, runway.z + hl],
  ]);
  if (strip) {
    poly(ctx, strip, '#3c4148');
    ctx.strokeStyle = '#f5f2e4';
    ctx.lineWidth = Math.max(2, strip[0].scale * 3);
    ctx.setLineDash([16, 14]);
    ctx.beginPath();
    ctx.moveTo((strip[0].x + strip[1].x) / 2, (strip[0].y + strip[1].y) / 2);
    ctx.lineTo((strip[2].x + strip[3].x) / 2, (strip[2].y + strip[3].y) / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawTownAndForest(ctx, game, view) {
  const drawn = [];
  for (const tree of TREES) {
    const base = project(game, view, tree.x, tree.z, terrainHeight(tree.x, tree.z));
    if (!base || base.dist > 3300 || base.x < -60 || base.x > view.w + 60) continue;
    drawn.push({ tree, base });
  }
  drawn.sort((a, b) => b.base.dist - a.base.dist);
  for (const { tree, base } of drawn.slice(0, 520)) {
    const h = tree.h * base.scale;
    if (h < 3) continue;
    const w = h * 0.42;
    ctx.fillStyle = tree.tone > 0.5 ? '#2e6b38' : '#37784a';
    ctx.beginPath();
    ctx.moveTo(base.x - w / 2, base.y);
    ctx.lineTo(base.x, base.y - h);
    ctx.lineTo(base.x + w / 2, base.y);
    ctx.closePath();
    ctx.fill();
  }

  const houses = HOUSES
    .map((house) => ({ house, base: project(game, view, house.x, house.z, 0) }))
    .filter((h) => h.base && h.base.dist < 3800)
    .sort((a, b) => b.base.dist - a.base.dist);
  for (const { house, base } of houses) {
    const w = house.w * base.scale;
    if (w < 4) continue;
    const h = w * 0.62;
    ctx.fillStyle = house.wall;
    ctx.fillRect(base.x - w / 2, base.y - h, w, h);
    ctx.fillStyle = house.roof;
    ctx.beginPath();
    ctx.moveTo(base.x - w * 0.62, base.y - h);
    ctx.lineTo(base.x, base.y - h * 1.65);
    ctx.lineTo(base.x + w * 0.62, base.y - h);
    ctx.closePath();
    ctx.fill();
  }
  const town = project(game, view, VALLEY.town.x, VALLEY.town.z, 30);
  if (town && town.dist < 4200) {
    ctx.font = `700 ${Math.max(12, Math.min(24, town.scale * 24))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(70,40,20,0.9)';
    ctx.fillText('EMBERLINE TOWN', town.x, town.y - 14);
  }
}

function drawFires(ctx, game, view, now) {
  const fires = game.fires
    .map((fire) => ({ fire, base: project(game, view, fire.x, fire.z, terrainHeight(fire.x, fire.z)) }))
    .filter((f) => f.base)
    .sort((a, b) => b.base.dist - a.base.dist);
  for (const { fire, base } of fires) {
    const s = base.scale;
    // Target ring on the ground, always legible.
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, Math.max(16, 150 * s), Math.max(6, 52 * s), 0, 0, Math.PI * 2);
    ctx.strokeStyle = fire.out ? 'rgba(70,200,120,0.9)' : 'rgba(255,80,40,0.95)';
    ctx.lineWidth = Math.max(2.5, 5 * s);
    ctx.setLineDash(fire.out ? [] : [12, 8]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (fire.out) {
      ctx.font = `800 ${Math.max(15, Math.min(30, 34 * s))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1d7a45';
      ctx.fillText('✓ OUT', base.x, base.y - Math.max(18, 60 * s));
      continue;
    }
    const strength = fire.intensity / 100;
    // Smoke column.
    for (let i = 0; i < 7; i += 1) {
      const rise = ((now * 0.14 + i / 7) % 1);
      const y = base.y - rise * 340 * s * strength;
      const x = base.x + Math.sin(now + i * 2.1) * 26 * s + rise * game.mission.wind.x * 6 * s;
      const r = (26 + rise * 74) * s * strength;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(4, r), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(70,64,60,${0.34 * (1 - rise)})`;
      ctx.fill();
    }
    // Layered flames, flickering.
    for (let i = -2; i <= 2; i += 1) {
      const flick = 0.82 + Math.sin(now * 11 + i * 1.7 + fire.id) * 0.22;
      const fh = 150 * s * strength * flick;
      const fw = 44 * s * strength;
      const fx = base.x + i * 52 * s * strength;
      for (const [scale, color] of [[1, '#e63c14'], [0.68, '#f97316'], [0.4, '#fbbf24']]) {
        ctx.beginPath();
        ctx.moveTo(fx - fw * scale, base.y);
        ctx.quadraticCurveTo(fx - fw * scale * 0.4, base.y - fh * scale * 0.6, fx, base.y - fh * scale);
        ctx.quadraticCurveTo(fx + fw * scale * 0.4, base.y - fh * scale * 0.6, fx + fw * scale, base.y);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    if (fire.steam > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.arc(base.x + (i - 2.5) * 40 * s, base.y - 60 * s - i * 14 * s,
          Math.max(6, 42 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.font = `800 ${Math.max(14, Math.min(28, 32 * s))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(120,20,0,0.9)';
    ctx.lineWidth = 4;
    const label = `🔥 FIRE ${Math.ceil(fire.intensity)}% · ${Math.round(base.dist)}m`;
    ctx.strokeText(label, base.x, base.y - Math.max(52, 190 * s * strength));
    ctx.fillText(label, base.x, base.y - Math.max(52, 190 * s * strength));
  }
}

// The bomber, drawn large from behind: yellow fuselage, red trim, pontoons.
export function drawBomber(ctx, game, view, now) {
  const p = game.plane;
  const cx = view.w / 2;
  const cy = view.h * 0.68 + Math.sin(now * 2.2) * 3 - p.pitch * 26;
  const s = Math.min(view.w, view.h) / 640;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * 0.42);
  ctx.scale(s, s);

  // Ground shadow cue when low.
  if (p.alt < 160) {
    ctx.beginPath();
    ctx.ellipse(0, 150 + p.alt * 0.4, 150, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(20,50,20,${0.30 * (1 - p.alt / 160)})`;
    ctx.fill();
  }

  // Water curtain while dropping, spray while scooping.
  if (p.dropping > 0) {
    const grad = ctx.createLinearGradient(0, 30, 0, 300);
    grad.addColorStop(0, 'rgba(120,210,250,0.85)');
    grad.addColorStop(1, 'rgba(120,210,250,0.05)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-52, 34);
    ctx.lineTo(52, 34);
    ctx.lineTo(120, 300);
    ctx.lineTo(-120, 300);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 26; i += 1) {
      const t = ((now * 2.4 + i / 26) % 1);
      ctx.fillRect(-90 + (i * 37) % 180, 40 + t * 250, 4, 16);
    }
  }
  if (p.scooping) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 58, 66);
      ctx.quadraticCurveTo(side * 150, 40, side * 205, 105);
      ctx.stroke();
    }
  }

  // Main wing with red tips and aileron shading.
  const wingGrad = ctx.createLinearGradient(-330, 0, 330, 0);
  wingGrad.addColorStop(0, '#d93a2b');
  wingGrad.addColorStop(0.14, '#f7b731');
  wingGrad.addColorStop(0.5, '#ffd34d');
  wingGrad.addColorStop(0.86, '#f7b731');
  wingGrad.addColorStop(1, '#d93a2b');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-332, 26);
  ctx.quadraticCurveTo(-180, -22, -58, -30);
  ctx.lineTo(58, -30);
  ctx.quadraticCurveTo(180, -22, 332, 26);
  ctx.quadraticCurveTo(180, 40, 58, 34);
  ctx.lineTo(-58, 34);
  ctx.quadraticCurveTo(-180, 40, -332, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,0,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Tailplane and tall red fin with a white stripe.
  ctx.fillStyle = '#f7b731';
  ctx.beginPath();
  ctx.moveTo(-118, 96);
  ctx.quadraticCurveTo(0, 78, 118, 96);
  ctx.quadraticCurveTo(0, 112, -118, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d93a2b';
  ctx.beginPath();
  ctx.moveTo(-13, 104);
  ctx.lineTo(-6, -2);
  ctx.quadraticCurveTo(0, -22, 10, -4);
  ctx.lineTo(16, 104);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff7e0';
  ctx.fillRect(-9, 34, 22, 13);

  // Fuselage hull, boat-bottomed for scooping.
  const hull = ctx.createLinearGradient(-64, 0, 64, 0);
  hull.addColorStop(0, '#e8940f');
  hull.addColorStop(0.5, '#ffd34d');
  hull.addColorStop(1, '#e8940f');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-56, -64);
  ctx.quadraticCurveTo(0, -92, 56, -64);
  ctx.quadraticCurveTo(66, 30, 40, 92);
  ctx.quadraticCurveTo(0, 118, -40, 92);
  ctx.quadraticCurveTo(-66, 30, -56, -64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,0,0.5)';
  ctx.stroke();
  ctx.fillStyle = '#d93a2b';
  ctx.fillRect(-58, 44, 116, 15);

  // Cockpit glass and twin engines with blurred props.
  ctx.fillStyle = '#173a52';
  ctx.beginPath();
  ctx.ellipse(0, -58, 38, 24, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(170,225,250,0.85)';
  ctx.beginPath();
  ctx.ellipse(-13, -68, 15, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.ellipse(side * 128, -6, 30, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7b731';
    ctx.beginPath();
    ctx.ellipse(side * 128, -22, 22, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    if (p.throttle > 0.04 || p.speed > 8) {
      ctx.save();
      ctx.translate(side * 128, -18);
      ctx.rotate(now * (14 + p.throttle * 30) * side);
      ctx.fillStyle = 'rgba(30,30,30,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Pontoon on struts.
    ctx.strokeStyle = '#6b7280';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(side * 96, 28);
    ctx.lineTo(side * 118, 78);
    ctx.stroke();
    ctx.fillStyle = '#d93a2b';
    ctx.beginPath();
    ctx.ellipse(side * 122, 88, 17, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawScene(ctx, game, view, now) {
  drawSky(ctx, game, view);
  drawRidges(ctx, game, view);
  drawGround(ctx, game, view);
  drawLakeAndStrip(ctx, game, view);
  drawTownAndForest(ctx, game, view);
  drawFires(ctx, game, view, now);
  drawBomber(ctx, game, view, now);
}
