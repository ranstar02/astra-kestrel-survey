// Deterministic screenshot scenes behind ?shot=start|play|mine|end (with ?seed=N).
// Each scene sets the real game state directly — the same seed always gives the
// same frame — then the renderer draws it frozen, so a screenshot is exactly
// what a player sees at that moment of a real mission.
import { SHIP_TUNING } from './config.js';
import { bodyById } from './world.js';
import { formatClock } from './random.js';

function markScanned(state, world, id, atSeconds) {
  const body = bodyById(world, id);
  if (!body || body.scanned) return;
  body.scanned = true;
  body.scanProgress = 0;
  state.scanned += 1;
  state.log.push({ t: atSeconds, text: body.discovery });
}

function burst(state, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * (40 + (i % 5) * 18),
      vy: Math.sin(angle) * (40 + (i % 5) * 18),
      life: 1.2, maxLife: 1.2,
      color, size: 2.5,
    });
  }
}

/**
 * Set the game to the named scene and return the screen to draw. The game is
 * frozen afterwards: the frame a screenshot takes is this exact state.
 */
export function stageShot(name, game) {
  const { state, world, ship } = game;
  if (name === 'play') {
    const kethra = bodyById(world, 'kethra');
    const meridian = bodyById(world, 'meridian');
    markScanned(state, world, 'vell', 132);
    markScanned(state, world, 'ilya', 318);
    markScanned(state, world, 'ossan', 441);
    ship.x = kethra.x - kethra.radius - 190;
    ship.y = kethra.y + 60;
    ship.vx = 42;
    ship.vy = -12;
    ship.angle = Math.atan2(kethra.y - ship.y, kethra.x - ship.x);
    ship.fuel = 62;
    ship.hull = 88;
    ship.ore = 4;
    ship.credits = 120;
    state.clock = 504;
    state.navTarget = { x: meridian.x, y: meridian.y };
    state.scanTarget = kethra;
    kethra.scanProgress = 0.62;
    state.hint = 'Scanning Kethra — hold E…';
    state.screen = 'playing';
    game.camera.x = ship.x;
    game.camera.y = ship.y;
    game.camera.scale = 1;
    game.frozen = true;
    return;
  }
  if (name === 'mine') {
    const marrow = bodyById(world, 'marrow');
    markScanned(state, world, 'vell', 96);
    markScanned(state, world, 'marrow', 402);
    state.log.push({ t: 455, text: 'Mined ore from a belt rock (+1). Belt yields are rich here.' });
    ship.x = 1150;
    ship.y = -620;
    ship.vx = 55;
    ship.vy = 30;
    ship.angle = 0.5;
    ship.fuel = 47;
    ship.hull = 91;
    ship.ore = 9;
    ship.credits = 75;
    state.clock = 455;
    state.navTarget = { x: marrow.x, y: marrow.y };
    state.hint = 'Belt rock mined — ore +1. Small rocks are safe to fly through.';
    burst(state, ship.x + 90, ship.y - 40, 14, '#ffd27a');
    burst(state, ship.x - 60, ship.y + 70, 10, '#e8a458');
    state.screen = 'playing';
    game.camera.x = ship.x;
    game.camera.y = ship.y;
    game.camera.scale = 1;
    game.frozen = true;
    return;
  }
  if (name === 'end') {
    for (const body of world.bodies) markScanned(state, world, body.id, 300 + world.bodies.indexOf(body) * 90);
    ship.x = 70;
    ship.y = 10;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.fuel = 100;
    ship.hull = 100;
    ship.ore = 0;
    ship.credits = 280 + 9 * SHIP_TUNING.oreCreditValue;
    state.clock = 877;
    state.screen = 'complete';
    game.camera.x = 0;
    game.camera.y = 0;
    game.camera.scale = 0.19;
    game.frozen = true;
    return;
  }
  // Default: start / title.
  ship.x = 70;
  ship.y = 10;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = -Math.PI / 2;
  ship.fuel = 100;
  ship.hull = 100;
  state.clock = 0;
  state.screen = 'title';
  game.camera.x = 0;
  game.camera.y = 0;
  game.camera.scale = 0.19;
  game.frozen = true;
}
