// Emberline Rescue — the valley dressing and the chase-camera projection.
// Deterministic scatter (seeded) so screenshots and playtests agree.

import { VALLEY } from './config.js';
import { overLake, onRunway, terrainHeight } from './sim.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const TREES = (() => {
  const rand = seeded(20261220);
  const trees = [];
  for (let i = 0; i < 2600 && trees.length < 1500; i += 1) {
    const x = (rand() - 0.5) * (VALLEY.size - 500);
    const z = (rand() - 0.5) * (VALLEY.size - 500);
    if (overLake(x, z) || onRunway(x, z)) continue;
    if (Math.hypot(x - VALLEY.town.x, z - VALLEY.town.z) < 420) continue;
    trees.push({ x, z, h: 16 + rand() * 20, tone: rand() });
  }
  return trees;
})();

export const HOUSES = (() => {
  const rand = seeded(777);
  const houses = [];
  for (let i = 0; i < 46; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 60 + rand() * 300;
    houses.push({
      x: VALLEY.town.x + Math.cos(a) * r,
      z: VALLEY.town.z + Math.sin(a) * r * 0.8,
      w: 26 + rand() * 22,
      roof: ['#b5523c', '#8a4a34', '#c96f4a', '#7d5a43'][i % 4],
      wall: ['#f3e3c2', '#e8d3ae', '#f7ecd4', '#e2c9a0'][i % 4],
    });
  }
  return houses;
})();

export const CLOUDS = (() => {
  const rand = seeded(4242);
  return Array.from({ length: 26 }, () => ({
    x: (rand() - 0.5) * 9000,
    z: (rand() - 0.5) * 9000,
    alt: 420 + rand() * 320,
    scale: 130 + rand() * 240,
  }));
})();

// Project a world point into chase-camera screen space.
// Returns null behind the camera; scale shrinks with distance.
export function project(game, view, x, z, alt = 0) {
  const p = game.plane;
  const fx = Math.sin(p.heading);
  const fz = -Math.cos(p.heading);
  const rx = Math.cos(p.heading);
  const rz = Math.sin(p.heading);
  const dx = x - p.x;
  const dz = z - p.z;
  const forward = dx * fx + dz * fz + 60;
  if (forward < 24) return null;
  const right = dx * rx + dz * rz;
  const camAlt = p.alt + 26;
  const focal = view.h * 1.05;
  return {
    x: view.w / 2 + (right / forward) * focal - p.bank * view.w * 0.06,
    y: view.horizon + ((camAlt - alt) / forward) * focal
      + p.pitch * view.h * 0.10,
    scale: focal / forward,
    dist: forward,
  };
}

export function groundPolygon(game, view, corners) {
  const pts = corners.map(([x, z]) => project(game, view, x, z, terrainHeight(x, z)));
  if (pts.some((pt) => !pt)) return null;
  return pts;
}

export function bearingTo(game, x, z) {
  const p = game.plane;
  const wanted = Math.atan2(x - p.x, -(z - p.z));
  let err = wanted - p.heading;
  err = Math.atan2(Math.sin(err), Math.cos(err));
  return { err, dist: Math.hypot(x - p.x, z - p.z) };
}
