// Emberline Rescue — boot, game loop, shot poses for the entry screenshots.
// ?shot=cover|title|drop|win poses a real frame of the running game.

import { createAudio } from './audio.js';
import { drawEnd, drawHud, drawPaused, drawTitle } from './hud.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { createGame, startSortie, step } from './sim.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
let game = createGame(0);
let lastFiresOut = 0;
let lastPhase = game.phase;

function view() {
  return {
    w: canvas.width,
    h: canvas.height,
    horizon: canvas.height * 0.46,
  };
}

function resize() {
  canvas.width = Math.min(1280, window.innerWidth);
  canvas.height = Math.round(canvas.width * (window.innerHeight / window.innerWidth));
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
}
window.addEventListener('resize', resize);
resize();
canvas.width = 1280;
canvas.height = 720;

function poseForShot(name) {
  game = startSortie(createGame(0));
  const p = game.plane;
  if (name === 'title') {
    game = createGame(0);
    Object.assign(game.plane, {
      x: -500, z: 900, alt: 210, heading: -0.5, speed: 64,
      throttle: 0.72, airborne: true, water: 100, pitch: 0.12,
    });
    return;
  }
  if (name === 'drop') {
    const fire = game.fires[0];
    Object.assign(p, {
      x: fire.x - 60, z: fire.z + 620, alt: 130, heading: 0.06, speed: 62,
      throttle: 0.7, airborne: true, water: 100, dropping: 1.0, pitch: -0.08,
    });
    game.fires[1].out = true;
    game.fires[1].intensity = 0;
    game.score = 1350;
    game.message = 'Hit! That fire is down to 42% — one more pass.';
    game.messageUntil = 99;
    game.time = 84;
    return;
  }
  if (name === 'win') {
    game.fires.forEach((fire) => { fire.out = true; fire.intensity = 0; });
    Object.assign(p, {
      x: 820, z: 2520, alt: 110, heading: 0.38, speed: 54,
      throttle: 0.42, airborne: true, water: 0, pitch: -0.12,
    });
    game.score = 5650;
    game.message = 'Last fire out! Bring her home to Pinefield Strip.';
    game.messageUntil = 99;
    game.time = 212;
    return;
  }
  // cover: full tank, banking over the lake toward the first smoke column
  Object.assign(p, {
    x: -420, z: 780, alt: 185, heading: -0.42, speed: 66,
    throttle: 0.78, airborne: true, water: 100, bank: -0.55, pitch: 0.14,
  });
  game.message = 'Tank full! Climb out and hunt the smoke columns.';
  game.messageUntil = 99;
  game.time = 47;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) poseForShot(shot);

function handleKeys(pressed) {
  if (pressed.has('1')) game = createGame(0);
  if (pressed.has('2')) game = createGame(1);
  if (pressed.has('3')) game = createGame(2);
  if (pressed.has('m')) game = createGame(game.missionIndex);
  if (pressed.has('enter') && game.phase !== 'flying' && game.phase !== 'paused') {
    audio.unlock();
    game = startSortie(game);
  }
  if (pressed.has('r') && game.phase !== 'title') game = startSortie(game);
  if (pressed.has('p')) {
    if (game.phase === 'flying') game.phase = 'paused';
    else if (game.phase === 'paused') game.phase = 'flying';
  }
}
canvas.addEventListener('click', () => {
  audio.unlock();
  if (game.phase === 'title' || game.phase === 'won' || game.phase === 'lost') {
    game = startSortie(game);
  }
});

let previous = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - previous) / 1000);
  previous = nowMs;
  if (!shot) {
    handleKeys(input.takePressed());
    const before = game.fires.filter((f) => f.out).length;
    const wasDropping = game.plane.dropping > 0;
    step(game, input.flight(), dt);
    if (!wasDropping && game.plane.dropping > 0) audio.drop();
    const after = game.fires.filter((f) => f.out).length;
    if (after > before) audio.fireOut();
    if (game.phase !== lastPhase) {
      if (game.phase === 'won') audio.win();
      if (game.phase === 'lost') audio.lose();
      lastPhase = game.phase;
    }
    lastFiresOut = after;
    audio.update(game);
  }
  const v = view();
  drawScene(ctx, game, v, nowMs / 1000);
  drawHud(ctx, game, v);
  if (game.phase === 'title') drawTitle(ctx, game, v);
  if (game.phase === 'won' || game.phase === 'lost') drawEnd(ctx, game, v);
  if (game.phase === 'paused') drawPaused(ctx, v);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Playtest hooks: the headless tests drive the real sim through these.
window.__emberline = {
  get game() { return game; },
  start(mission = 0) { game = startSortie(createGame(mission)); return game; },
  step(inputOverride, seconds) {
    const steps = Math.round(seconds * 60);
    for (let i = 0; i < steps; i += 1) step(game, inputOverride, 1 / 60);
    return game;
  },
};
