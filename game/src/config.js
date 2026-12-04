// ASTRA KESTREL: Survey of the Far Belt — tuning constants, sector bodies and discovery text.
// All names, places and flavour text are original fiction written for this game.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 6400, height: 4200 };
export const SEED_DEFAULT = 1;

export const SHIP_TUNING = {
  thrustAccel: 240,
  turnRate: 3.4,
  drag: 0.995,
  brake: 0.94,
  hardBrake: 0.88,
  maxSpeed: 420,
  fuelMax: 100,
  fuelBurnPerSecond: 5.5,
  hullMax: 100,
  dockRadius: 90,
  dockSpeed: 55,
  scoopRadius: 320,
  scoopSpeed: 80,
  scoopRate: 3.2,
  scanRange: 115,
  scanSeconds: 1.2,
  oreCreditValue: 15,
  collisionDamageSpeed: 120,
};

export const SCORE = {
  perDiscovery: 150,
  perOre: 25,
  timePenaltyEverySeconds: 30,
  timePenalty: 5,
};

// The seven chart points of the Far Belt. Positions are the sector's fixed
// anchor layout; world.js adds a small seeded jitter so each seed differs a little.
export const BODIES = [
  {
    id: 'tidehome', name: 'Tidehome Station', kind: 'station', x: 0, y: 0, radius: 46,
    color: '#8fd0ff', accent: '#ffd27a',
    blurb: 'Home berth. Dock here to refuel, repair and sell ore.',
    discovery: 'Tidehome Station — home berth, lights warm, docking arms open. The survey begins here.',
  },
  {
    id: 'vell', name: 'Vell', kind: 'desert', x: -1500, y: -900, radius: 92,
    color: '#e0a458', accent: '#c97e2e',
    blurb: 'Desert world. Glass-tower ruins, 800 years old, uninhabited.',
    discovery: 'Vell — glass-tower ruins, 800 years old, uninhabited. Something built here and left in a hurry.',
  },
  {
    id: 'kethra', name: 'Kethra', kind: 'gas', x: 1700, y: -1100, radius: 132,
    color: '#c9a2e8', accent: '#7a5fc0',
    blurb: 'Ringed gas giant. Skim its upper clouds slowly to scoop fuel.',
    discovery: 'Kethra — banded gas giant. Its upper clouds are rich in burnable volatiles. Scoop fuel here.',
  },
  {
    id: 'ilya', name: 'Ilya', kind: 'ice', x: -1900, y: 1000, radius: 82,
    color: '#bfe8ff', accent: '#5fa8d8',
    blurb: 'Ice world. A warm ocean hides under the frozen shell.',
    discovery: 'Ilya — frozen shell, warm ocean beneath. Hydrothermal vents glow on the deep scan.',
  },
  {
    id: 'marrow', name: 'Marrow', kind: 'volcanic', x: 1500, y: 1200, radius: 86,
    color: '#e85a3c', accent: '#ffb347',
    blurb: 'Volcanic world. Rivers of lava, fresh ash, no landing zone.',
    discovery: 'Marrow — rivers of fresh lava under black ash. The crust is still cooling from a recent eruption.',
  },
  {
    id: 'ossan', name: 'Ossan', kind: 'moon', x: -600, y: 1700, radius: 46,
    color: '#b8b8c8', accent: '#7d7d94',
    blurb: 'Cratered moon. An old survey beacon still answers.',
    discovery: 'Ossan — cratered moon. An old survey beacon still answers, repeating a landing code from decades ago.',
  },
  {
    id: 'meridian', name: 'SS Meridian', kind: 'derelict', x: 2400, y: 300, radius: 42,
    color: '#9fe8c0', accent: '#3fae7a',
    blurb: 'Derelict colony ship. Source of the lost Signal.',
    discovery: 'SS Meridian — the lost Signal at last. Her logs end mid-sentence; the crew is simply gone.',
  },
];

export const CONTROLS = [
  ['W / Up', 'Thrust'],
  ['A D / Left Right', 'Turn'],
  ['S / Down', 'Brake   (Space = hard brake)'],
  ['Mouse click', 'Set nav target'],
  ['E (hold)', 'Scan when in range'],
  ['M', 'Mute sound'],
  ['P', 'Pause'],
  ['Enter', 'Launch / confirm'],
  ['R', 'Restart mission'],
];
