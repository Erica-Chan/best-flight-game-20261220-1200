// Emberline Rescue — mission table and valley layout constants.
// A water-bomber sortie: scoop from the lake, douse every fire, land home.

export const VALLEY = {
  size: 6400, // metres, square, centred on the origin
  lake: { x: -1150, z: 350, rx: 820, rz: 520, name: 'Mirror Lake' },
  runway: { x: 1450, z: 1750, length: 980, width: 90, name: 'Pinefield Strip' },
  town: { x: 950, z: -750, name: 'Emberline Town' },
};

export const MISSIONS = [
  {
    id: 'calm',
    name: '1 · Calm Valley',
    brief: 'Four grass fires creep toward town. Learn the scoop, mind the stall.',
    wind: { x: 2, z: 0 },
    fuel: 100,
    threatRate: 0.22,
    fires: [
      { x: 250, z: -350 },
      { x: 1250, z: -250 },
      { x: -150, z: -1150 },
      { x: 700, z: 350 },
    ],
    sky: ['#7ec8f7', '#cfeefb', '#fdf3d8'],
    sun: '#fff3b0',
  },
  {
    id: 'ridge',
    name: '2 · Crosswind Ridge',
    brief: 'Five fires on the ridge and a west wind pushing every drop sideways.',
    wind: { x: 9, z: -3 },
    fuel: 92,
    threatRate: 0.34,
    fires: [
      { x: -250, z: -1450 },
      { x: 650, z: -1250 },
      { x: 1550, z: -950 },
      { x: 350, z: -150 },
      { x: 1350, z: 450 },
    ],
    sky: ['#6fb7ee', '#c4e6fa', '#ffe9c4'],
    sun: '#ffe9a3',
  },
  {
    id: 'storm',
    name: '3 · Ember Storm',
    brief: 'Six fires, gusting wind, low fuel. The town has minutes, not hours.',
    wind: { x: 13, z: 5 },
    fuel: 84,
    threatRate: 0.5,
    fires: [
      { x: -650, z: -1550 },
      { x: 250, z: -1350 },
      { x: 1150, z: -1450 },
      { x: 1750, z: -450 },
      { x: 50, z: 150 },
      { x: 1050, z: 750 },
    ],
    sky: ['#5f9fd8', '#bcd9ee', '#ffd9a8'],
    sun: '#ffd27a',
  },
];

export const PLANE = {
  stallSpeed: 30, // m/s, below this the nose drops
  rotateSpeed: 38, // m/s, pull up to leave the strip
  maxSpeed: 92,
  scoopMinSpeed: 34,
  scoopMaxSpeed: 78,
  scoopMaxAlt: 18,
  dropRadius: 300,
  tankCapacity: 100,
};

export const CONTROLS = [
  ['W / S', 'throttle up / down'],
  ['↑ / ↓', 'climb / descend'],
  ['← → or A D', 'bank and turn'],
  ['Mouse', 'steer (move to bank & pitch)'],
  ['Space or F', 'DROP WATER'],
  ['Shift', 'wheel brake on the strip'],
  ['P', 'pause'],
  ['R', 'restart sortie'],
  ['M', 'mission board'],
  ['1 2 3', 'pick mission'],
];
