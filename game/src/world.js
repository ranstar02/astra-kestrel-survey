// Builds the Far Belt sector from a seed: the seven chart bodies (with a small
// seeded jitter around their anchor positions), the asteroid belt, the parallax
// starfield and the nebula clouds. Deterministic per seed.
import { BODIES, WORLD } from './config.js';
import { distance, mulberry32, range } from './random.js';

const BELT_INNER = 1050;
const BELT_OUTER = 2450;
const ASTEROID_COUNT = 110;
const STAR_COUNT = 340;

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const bodies = BODIES.map((def) => ({
    ...def,
    x: def.x + range(rng, -70, 70),
    y: def.y + range(rng, -70, 70),
    scanned: false,
    scanProgress: 0,
    // Decorative surface marks, seeded per body so they never move.
    marks: Array.from({ length: def.kind === 'gas' ? 0 : 9 }, () => ({
      angle: rng() * Math.PI * 2,
      dist: range(rng, 0.15, 0.85) * def.radius,
      size: range(rng, 3, 9),
    })),
    bands: def.kind === 'gas'
      ? Array.from({ length: 6 }, (_, i) => ({ offset: -0.8 + i * 0.32, tone: rng() }))
      : [],
  }));

  const asteroids = [];
  let guard = 0;
  while (asteroids.length < ASTEROID_COUNT && guard < 4000) {
    guard += 1;
    const angle = rng() * Math.PI * 2;
    const radius = range(rng, BELT_INNER, BELT_OUTER);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius * 0.72;
    if (Math.abs(x) > WORLD.width / 2 || Math.abs(y) > WORLD.height / 2) continue;
    let clear = true;
    for (const body of bodies) {
      if (distance(x, y, body.x, body.y) < body.radius + 130) { clear = false; break; }
    }
    if (!clear) continue;
    const big = rng() < 0.3;
    asteroids.push({
      x,
      y,
      radius: big ? range(rng, 16, 30) : range(rng, 6, 14),
      big,
      rotation: rng() * Math.PI * 2,
      spin: range(rng, -0.25, 0.25),
      vertices: Array.from({ length: 8 }, (_, i) => ({
        angle: (i / 8) * Math.PI * 2,
        dist: range(rng, 0.72, 1.08),
      })),
      shade: range(rng, 0.55, 0.95),
      mined: false,
      drift: range(rng, -4, 4),
    });
  }

  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: range(rng, -WORLD.width / 2, WORLD.width / 2),
      y: range(rng, -WORLD.height / 2, WORLD.height / 2),
      layer: i % 3,
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }

  const nebulae = [
    { x: -2200, y: -1400, radius: 900, color: '88, 60, 160' },
    { x: 2000, y: 1300, radius: 1000, color: '30, 90, 130' },
    { x: 400, y: -1800, radius: 700, color: '150, 60, 70' },
    { x: -800, y: 1500, radius: 800, color: '40, 110, 90' },
  ];

  return { seed, bodies, asteroids, stars, nebulae };
}

export function bodyById(world, id) {
  return world.bodies.find((body) => body.id === id);
}

export function scannedCount(world) {
  return world.bodies.filter((body) => body.scanned).length;
}
