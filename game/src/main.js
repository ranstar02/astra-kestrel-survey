// ASTRA KESTREL: Survey of the Far Belt — game loop and state machine.
// Screens: title → playing ⇄ paused → complete / gameover. The loop owns the
// mission clock, scanning, mining, docking, fuel scooping and the score.
import { SEED_DEFAULT, SHIP_TUNING, SCORE, VIEW } from './config.js';
import { buildWorld, bodyById, scannedCount } from './world.js';
import { createShip, damageHull, refuel, repairHull, speedOf, updateShip } from './ship.js';
import { createInput } from './input.js';
import { drawWorld, SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, screenToWorld } from './render.js';
import { drawComplete, drawGameOver, drawHint, drawLog, drawMinimap, drawPaused, drawTitle, drawTopBar } from './hud.js';
import { playAlarm, playDiscovery, playDock, playPickup, playScanPing, startThrustHum, stopThrustHum, toggleMute } from './audio.js';
import { stageShot } from './shots.js';
import { distance, formatClock } from './random.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '', 10) || SEED_DEFAULT;
const shotName = params.get('shot');

const game = {
  world: buildWorld(seed),
  ship: createShip(),
  camera: { x: 0, y: 0, scale: 0.19 },
  state: null,
  frozen: false,
};

function freshState() {
  return {
    screen: SCREEN_TITLE,
    clock: 0,
    score: 0,
    scanned: 0,
    log: [],
    hint: '',
    particles: [],
    muted: false,
    best: 0,
    time: 0,
    scanTarget: null,
    navTarget: null,
    docked: false,
    scooping: false,
  };
}
game.state = freshState();

const input = createInput(canvas, (sx, sy) => screenToWorld(game.camera, sx, sy));

function logDiscovery(state, text) {
  state.log.push({ t: state.clock, text });
  if (state.log.length > 40) state.log.shift();
}

function recomputeScore(state) {
  const timePenalty = Math.floor(state.clock / SCORE.timePenaltyEverySeconds) * SCORE.timePenalty;
  state.score = Math.max(0,
    state.scanned * SCORE.perDiscovery
    + game.ship.ore * SCORE.perOre
    + game.ship.credits
    - timePenalty);
}

function resetMission() {
  game.world = buildWorld(seed);
  game.ship = createShip();
  const best = game.state.best;
  game.state = freshState();
  game.state.best = best;
  game.camera = { x: 0, y: 0, scale: 0.19 };
  game.frozen = false;
}

function burst(state, x, y, count, color) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 30 + Math.random() * 90;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.9, maxLife: 0.9,
      color, size: 2 + Math.random() * 2,
    });
  }
}

function nearestScannable(state) {
  let bestBody = null;
  let bestDist = Infinity;
  for (const body of game.world.bodies) {
    if (body.scanned) continue;
    const dist = distance(game.ship.x, game.ship.y, body.x, body.y);
    const inRange = dist < body.radius + SHIP_TUNING.scanRange;
    if (inRange && dist < bestDist) {
      bestDist = dist;
      bestBody = body;
    }
  }
  return bestBody;
}

function updatePlaying(dt) {
  const { state, ship, world } = game;
  state.clock += dt;
  state.time += dt;
  const thrusting = updateShip(ship, input.keys, dt);
  if (thrusting) startThrustHum();
  else stopThrustHum();

  // Camera follows the ship.
  game.camera.scale = 1;
  game.camera.x += (ship.x - game.camera.x) * Math.min(1, dt * 4);
  game.camera.y += (ship.y - game.camera.y) * Math.min(1, dt * 4);

  // Particles.
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  // --- Scanning ---
  const target = nearestScannable(state);
  state.scanTarget = target;
  if (target) {
    if (input.keys.scan && ship.fuel > 0) {
      target.scanProgress += dt / SHIP_TUNING.scanSeconds;
      if (Math.random() < dt * 4) playScanPing();
      if (target.scanProgress >= 1) {
        target.scanned = true;
        target.scanProgress = 0;
        state.scanned = scannedCount(world);
        ship.credits += 40;
        logDiscovery(state, target.discovery);
        burst(state, target.x, target.y, 26, '#57c8ff');
        playDiscovery();
        recomputeScore(state);
      }
    } else {
      target.scanProgress = Math.max(0, target.scanProgress - dt * 1.5);
    }
  }

  // --- Kethra fuel scoop: slow flight through the giant's upper clouds ---
  const kethra = bodyById(world, 'kethra');
  const kethraDist = distance(ship.x, ship.y, kethra.x, kethra.y);
  state.scooping = kethraDist < kethra.radius + SHIP_TUNING.scoopRadius && speedOf(ship) < SHIP_TUNING.scoopSpeed;
  if (state.scooping && ship.fuel < SHIP_TUNING.fuelMax) refuel(ship, SHIP_TUNING.scoopRate * dt);

  // --- Docking at Tidehome: refuel, repair, sell ore, complete the survey ---
  const home = bodyById(world, 'tidehome');
  const homeDist = distance(ship.x, ship.y, home.x, home.y);
  state.docked = homeDist < SHIP_TUNING.dockRadius && speedOf(ship) < SHIP_TUNING.dockSpeed;
  if (state.docked) {
    let changed = false;
    if (ship.fuel < SHIP_TUNING.fuelMax) { ship.fuel = SHIP_TUNING.fuelMax; changed = true; }
    if (ship.hull < SHIP_TUNING.hullMax) { repairHull(ship); changed = true; }
    if (ship.ore > 0) {
      ship.credits += ship.ore * SHIP_TUNING.oreCreditValue;
      logDiscovery(state, `Sold ${ship.ore} ore at Tidehome (+${ship.ore * SHIP_TUNING.oreCreditValue} credits).`);
      ship.ore = 0;
      changed = true;
    }
    if (changed) playDock();
    recomputeScore(state);
    if (state.scanned === 7) {
      state.screen = SCREEN_COMPLETE;
      state.best = Math.max(state.best, state.score);
      stopThrustHum();
      return;
    }
  }

  // --- Asteroids: mine the small ones, bounce off (or break on) the big ones ---
  for (const asteroid of world.asteroids) {
    if (asteroid.mined) continue;
    asteroid.rotation += asteroid.spin * dt;
    asteroid.x += asteroid.drift * dt;
    const dist = distance(ship.x, ship.y, asteroid.x, asteroid.y);
    if (dist < asteroid.radius + 14) {
      if (!asteroid.big) {
        asteroid.mined = true;
        ship.ore += 1;
        logDiscovery(state, 'Mined ore from a belt rock (+1).');
        burst(state, asteroid.x, asteroid.y, 16, '#ffd27a');
        playPickup();
        recomputeScore(state);
      } else {
        const speed = speedOf(ship);
        const nx = (ship.x - asteroid.x) / (dist || 1);
        const ny = (ship.y - asteroid.y) / (dist || 1);
        ship.x = asteroid.x + nx * (asteroid.radius + 15);
        ship.y = asteroid.y + ny * (asteroid.radius + 15);
        const dot = ship.vx * nx + ship.vy * ny;
        if (dot < 0) {
          ship.vx -= 1.6 * dot * nx;
          ship.vy -= 1.6 * dot * ny;
        }
        if (speed > SHIP_TUNING.collisionDamageSpeed) {
          const damage = Math.round((speed - SHIP_TUNING.collisionDamageSpeed) / 8);
          damageHull(ship, damage);
          burst(state, ship.x, ship.y, 18, '#ff5a4a');
          playAlarm();
          logDiscovery(state, `Hull strike on a belt rock — ${damage} damage.`);
          if (ship.hull <= 0) {
            state.screen = SCREEN_OVER;
            stopThrustHum();
            return;
          }
        }
      }
    }
  }

  // --- Planets push the ship out instead of letting it clip through ---
  for (const body of world.bodies) {
    const dist = distance(ship.x, ship.y, body.x, body.y);
    if (dist < body.radius + 12 && dist > 0) {
      const nx = (ship.x - body.x) / dist;
      const ny = (ship.y - body.y) / dist;
      ship.x = body.x + nx * (body.radius + 13);
      ship.y = body.y + ny * (body.radius + 13);
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= 1.8 * dot * nx;
        ship.vy -= 1.8 * dot * ny;
      }
    }
  }

  // --- Context hint ---
  if (state.scanTarget) {
    state.hint = `In scan range of ${state.scanTarget.name} — hold E to scan`;
  } else if (state.docked) {
    state.hint = 'Docked at Tidehome — refuelled, repaired, ore sold';
  } else if (state.scooping) {
    state.hint = 'Scooping fuel from Kethra’s clouds…';
  } else if (ship.fuel <= 0) {
    state.hint = 'OUT OF FUEL — drifting. Reach Tidehome or Kethra';
  } else if (ship.fuel < 20) {
    state.hint = 'FUEL LOW — dock at Tidehome or scoop at Kethra';
  } else if (state.scanned === 7) {
    state.hint = 'Survey complete — return and dock at Tidehome';
  } else {
    state.hint = 'Click the star chart to set a nav target · hold E near a world to scan';
  }

  if (input.navTarget) state.navTarget = input.navTarget;
  recomputeScore(state);
}

function render() {
  const { state, world, ship } = game;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const hideLabels = state.screen === SCREEN_TITLE || state.screen === SCREEN_COMPLETE || state.screen === SCREEN_OVER;
  drawWorld(ctx, world, ship, game.camera, state.particles, state.navTarget, state.scanTarget, state.time, hideLabels);
  drawTopBar(ctx, { ...state, ship });
  if (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSED) {
    drawMinimap(ctx, world, ship, state.navTarget);
    drawLog(ctx, state);
    drawHint(ctx, state);
  }
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  else if (state.screen === SCREEN_PAUSED) drawPaused(ctx);
  else if (state.screen === SCREEN_COMPLETE) drawComplete(ctx, { ...state, ship });
  else if (state.screen === SCREEN_OVER) drawGameOver(ctx, { ...state, ship });
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `ASTRA KESTREL — chart ${state.scanned} of 7, fuel ${Math.round(ship.fuel)}, hull ${Math.round(ship.hull)}, ore ${ship.ore}, credits ${ship.credits}, clock ${formatClock(state.clock)}, score ${state.score}`;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.frozen) {
    const { state } = game;
    if (input.consume('KeyM')) {
      state.muted = toggleMute();
    }
    if (state.screen === SCREEN_TITLE) {
      state.time += dt;
      if (input.consume('Enter')) {
        state.screen = SCREEN_PLAY;
        game.camera.x = game.ship.x;
        game.camera.y = game.ship.y;
      }
    } else if (state.screen === SCREEN_PLAY) {
      if (input.consume('KeyP')) state.screen = SCREEN_PAUSED;
      else if (input.consume('KeyR')) resetMission();
      else updatePlaying(dt);
    } else if (state.screen === SCREEN_PAUSED) {
      if (input.consume('KeyP')) state.screen = SCREEN_PLAY;
      else if (input.consume('KeyR')) resetMission();
    } else if (input.consume('KeyR')) {
      resetMission();
    }
  }
  render();
  requestAnimationFrame(frame);
}

if (shotName) {
  stageShot(shotName, game);
  game.state.time = 3.2;
  recomputeScore(game.state);
} else {
  game.camera.x = 0;
  game.camera.y = 0;
  game.camera.scale = 0.19;
}
render();
requestAnimationFrame(frame);
