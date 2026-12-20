// Emberline Rescue — the flight, scoop, drop and fire model.
// Pure and deterministic: no DOM, no canvas, so node can playtest it headless.

import { MISSIONS, PLANE, VALLEY } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function terrainHeight(x, z) {
  // Valley floor near the lake and town, rising ridges toward the rim.
  const rim = Math.max(Math.abs(x), Math.abs(z)) / (VALLEY.size / 2);
  const ridge = Math.max(0, rim - 0.70) ** 2 * 1700;
  const swell = Math.sin(x / 900) * Math.cos(z / 1100) * 14;
  const lakeDip = overLake(x, z) ? -6 : 0;
  return Math.max(0, ridge + Math.max(0, swell) + lakeDip);
}

export function overLake(x, z) {
  const { lake } = VALLEY;
  const dx = (x - lake.x) / lake.rx;
  const dz = (z - lake.z) / lake.rz;
  return dx * dx + dz * dz <= 1;
}

export function onRunway(x, z) {
  const { runway } = VALLEY;
  return Math.abs(x - runway.x) <= runway.width / 2
    && Math.abs(z - runway.z) <= runway.length / 2;
}

export function headingDeg(heading) {
  return ((heading * 180) / Math.PI % 360 + 360) % 360;
}

export function createGame(missionIndex = 0) {
  const mission = MISSIONS[missionIndex];
  return {
    phase: 'title', // title | flying | paused | won | lost
    missionIndex,
    mission,
    time: 0,
    message: '',
    messageUntil: 0,
    plane: {
      x: VALLEY.runway.x,
      z: VALLEY.runway.z + 380,
      alt: 0,
      heading: 0, // 0 = north (-z), clockwise
      speed: 0,
      throttle: 0,
      pitch: 0, // -1 descend .. 1 climb (smoothed)
      bank: 0, // -1 left .. 1 right (smoothed)
      vspeed: 0,
      airborne: false,
      water: 0,
      fuel: mission.fuel,
      hull: 100,
      dropping: 0, // seconds of water curtain left
      scooping: false,
      stalled: false,
    },
    fires: mission.fires.map((f, i) => ({
      id: i, x: f.x, z: f.z, intensity: 100, out: false, steam: 0,
    })),
    threat: 0, // 0..100, the town burns at 100
    drops: 0,
    scoops: 0,
    score: 0,
    grade: '',
    endReason: '',
    windGust: 0,
  };
}

export function startSortie(game) {
  const fresh = createGame(game.missionIndex);
  fresh.phase = 'flying';
  fresh.message = 'Throttle up (W) — rotate at 38 m/s, then scoop Mirror Lake';
  fresh.messageUntil = 6;
  return fresh;
}

function say(game, text, seconds = 4) {
  game.message = text;
  game.messageUntil = game.time + seconds;
}

export function firesLeft(game) {
  return game.fires.filter((f) => !f.out).length;
}

export function objective(game) {
  const p = game.plane;
  if (!p.airborne) return 'TAKE OFF — full throttle, rotate at 38 m/s';
  if (firesLeft(game) === 0) return 'ALL FIRES OUT — land back on Pinefield Strip';
  if (p.water < 25) return 'SCOOP — skim Mirror Lake low and slow to fill the tank';
  return `DROP — line up on a fire, press SPACE (${firesLeft(game)} burning)`;
}

// One physics tick. input: {throttle, pitch, bank, drop, brake} each -1..1 / bool.
export function step(game, input, dt) {
  if (game.phase !== 'flying') return game;
  const p = game.plane;
  const m = game.mission;
  game.time += dt;
  game.windGust = Math.sin(game.time * 0.7) * (game.missionIndex === 2 ? 5 : 1.5);
  const windX = m.wind.x + game.windGust;
  const windZ = m.wind.z;

  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  p.pitch += (clamp(input.pitch, -1, 1) - p.pitch) * Math.min(1, dt * 3.2);
  p.bank += (clamp(input.bank, -1, 1) - p.bank) * Math.min(1, dt * 2.6);

  const drag = p.scooping ? 14 : 0;
  const targetSpeed = p.throttle * PLANE.maxSpeed - p.pitch * 16 - drag;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * (p.airborne ? 0.35 : 0.8));
  if (input.brake && !p.airborne) p.speed = Math.max(0, p.speed - dt * 26);
  p.speed = clamp(p.speed, 0, PLANE.maxSpeed + 12);

  p.stalled = p.airborne && p.speed < PLANE.stallSpeed;
  if (p.airborne) {
    const turnRate = p.bank * clamp(52 / Math.max(p.speed, 24), 0.35, 1.15);
    p.heading = wrapAngle(p.heading + turnRate * dt);
    p.vspeed = p.pitch * p.speed * 0.34 - (p.stalled ? 13 : 0)
      - Math.abs(p.bank) * 3.2;
    p.alt += p.vspeed * dt;
  } else {
    p.vspeed = 0;
    if (p.speed >= PLANE.rotateSpeed && p.pitch > 0.25) {
      p.airborne = true;
      p.alt = 2;
      p.vspeed = 6;
      say(game, 'Airborne! Bank toward Mirror Lake and skim it to scoop.');
    }
  }

  const fx = Math.sin(p.heading);
  const fz = -Math.cos(p.heading);
  p.x += (fx * p.speed + windX * (p.airborne ? 0.55 : 0)) * dt;
  p.z += (fz * p.speed + windZ * (p.airborne ? 0.55 : 0)) * dt;
  const bound = VALLEY.size / 2 - 120;
  p.x = clamp(p.x, -bound, bound);
  p.z = clamp(p.z, -bound, bound);

  p.fuel = Math.max(0, p.fuel - dt * (0.07 + p.throttle * 0.20));
  if (p.fuel <= 0) p.throttle = 0;

  // Scooping: low, in the speed window, over the water.
  p.scooping = p.airborne && overLake(p.x, p.z)
    && p.alt <= PLANE.scoopMaxAlt
    && p.speed >= PLANE.scoopMinSpeed && p.speed <= PLANE.scoopMaxSpeed
    && p.water < PLANE.tankCapacity;
  if (p.scooping) {
    if (!game.wasScooping) game.scoops += 1;
    p.water = clamp(p.water + dt * 42, 0, PLANE.tankCapacity);
    if (p.water >= PLANE.tankCapacity) say(game, 'Tank full! Climb out and hunt the smoke columns.');
  }

  game.wasScooping = p.scooping;

  // Dropping: a curtain that lands ahead of the aircraft, pushed by wind.
  if (input.drop && p.airborne && p.water > 4 && p.dropping <= 0) {
    p.dropping = 1.15;
    game.drops += 1;
    const lead = p.speed * clamp(p.alt / 46, 0.4, 3.2);
    const gx = p.x + fx * lead + windX * 4;
    const gz = p.z + fz * lead + windZ * 4;
    let best = null;
    for (const fire of game.fires) {
      if (fire.out) continue;
      const d = Math.hypot(fire.x - gx, fire.z - gz);
      if (d < PLANE.dropRadius && (!best || d < best.d)) best = { fire, d };
    }
    const spent = p.water;
    p.water = 0;
    if (best) {
      const power = (1 - best.d / PLANE.dropRadius) * 0.75 + 0.45;
      best.fire.intensity -= spent * power * 1.35;
      best.fire.steam = 3;
      if (best.fire.intensity <= 0) {
        best.fire.intensity = 0;
        best.fire.out = true;
        game.score += 1000;
        say(game, firesLeft(game)
          ? `Fire out! ${firesLeft(game)} to go — back to the lake.`
          : 'Last fire out! Bring her home to Pinefield Strip.');
      } else {
        game.score += 350;
        say(game, `Hit! That fire is down to ${Math.ceil(best.fire.intensity)}% — one more pass.`);
      }
    } else {
      say(game, 'Missed — lead the fire: the water lands ahead of you, wind pushes it too.');
    }
  }
  p.dropping = Math.max(0, p.dropping - dt);

  // Fires creep, steam cools, the town threat climbs while anything burns.
  for (const fire of game.fires) {
    fire.steam = Math.max(0, fire.steam - dt);
    if (!fire.out) fire.intensity = clamp(fire.intensity + dt * 0.25, 0, 125);
  }
  if (firesLeft(game) > 0) {
    game.threat = clamp(game.threat + dt * m.threatRate
      * (0.5 + firesLeft(game) / game.fires.length), 0, 100);
  }

  // Ground contact: landing, ditching, or crashing.
  const ground = terrainHeight(p.x, p.z);
  if (p.airborne && p.alt <= ground + 1) {
    const aligned = Math.abs(wrapAngle(p.heading)) < 0.62
      || Math.abs(Math.abs(wrapAngle(p.heading)) - Math.PI) < 0.62;
    if (onRunway(p.x, p.z) && aligned && p.speed < 68 && p.vspeed > -12) {
      p.alt = 0;
      p.airborne = false;
      p.vspeed = 0;
      if (firesLeft(game) === 0) return finish(game, true, 'Every fire out and the bomber home safe.');
      say(game, 'Touchdown — but fires still burn. Throttle up and go again.');
    } else if (overLake(p.x, p.z) && p.speed < 70 && p.vspeed > -7) {
      p.alt = Math.max(p.alt, 4);
      p.vspeed = 2;
      p.hull -= dt * 30;
      say(game, 'Hull skimming the lake — climb, or slow into a proper scoop!');
    } else {
      p.hull -= 22 + Math.max(0, -p.vspeed - 6) * 3 + Math.max(0, p.speed - 68);
      p.alt = ground + 26;
      p.vspeed = 7;
      p.speed = Math.max(p.speed, 42);
      say(game, p.hull > 0 ? 'Hard impact! The airframe groans — climb away.' : 'The bomber breaks up on the ridge.');
    }
  }
  if (!p.airborne && !onRunway(p.x, p.z) && p.speed > 4) {
    p.hull -= dt * 16;
    p.speed = Math.max(0, p.speed - dt * 18);
  }

  if (p.hull <= 0) return finish(game, false, 'Hull lost. The valley keeps its bomber.');
  if (game.threat >= 100) return finish(game, false, 'The fire reached Emberline Town.');
  if (p.fuel <= 0 && !p.airborne) return finish(game, false, 'Out of fuel on the ground, fires still burning.');
  return game;
}

function finish(game, won, reason) {
  game.phase = won ? 'won' : 'lost';
  game.endReason = reason;
  const p = game.plane;
  game.score += Math.round(p.hull * 6 + p.fuel * 8 + (100 - game.threat) * 7);
  if (won) game.score += 1500;
  game.grade = !won ? '—'
    : game.score >= 8200 ? 'S · Valley Guardian'
      : game.score >= 6800 ? 'A · Fire Captain'
        : game.score >= 5200 ? 'B · Steady Hand' : 'C · Smoke Chaser';
  return game;
}

// A tiny autopilot the playtest uses to prove the loop can be flown:
// it steers toward a target point at a target altitude and speed.
export function autopilotInput(game, target) {
  const p = game.plane;
  const dx = target.x - p.x;
  const dz = target.z - p.z;
  const wanted = Math.atan2(dx, -dz);
  const err = wrapAngle(wanted - p.heading);
  return {
    throttle: clamp((((target.speed ?? 58) / PLANE.maxSpeed) - p.throttle) * 3, -1, 1),
    pitch: clamp(((target.alt ?? 140) - p.alt) / 90, -1, 1),
    bank: clamp(err * 1.6, -1, 1),
    drop: false,
    brake: false,
  };
}
