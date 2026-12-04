// The survey skiff Kestrel: position, velocity, heading, fuel and hull, plus the
// thrust / drift physics that make a route a decision.
import { SHIP_TUNING } from './config.js';
import { clamp } from './random.js';

export function createShip() {
  return {
    x: 70,
    y: 10,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP_TUNING.fuelMax,
    hull: SHIP_TUNING.hullMax,
    ore: 0,
    credits: 0,
    thrusting: false,
    shake: 0,
  };
}

export function speedOf(ship) {
  return Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
}

// One physics step. `keys` is the input state; returns true while thrusting.
export function updateShip(ship, keys, dt) {
  ship.thrusting = false;
  if (keys.left) ship.angle -= SHIP_TUNING.turnRate * dt;
  if (keys.right) ship.angle += SHIP_TUNING.turnRate * dt;
  if (keys.thrust && ship.fuel > 0) {
    const accel = SHIP_TUNING.thrustAccel;
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP_TUNING.fuelBurnPerSecond * dt);
    ship.thrusting = true;
    ship.shake = 1.6;
  }
  if (keys.brake) {
    ship.vx *= Math.pow(SHIP_TUNING.brake, dt * 60);
    ship.vy *= Math.pow(SHIP_TUNING.brake, dt * 60);
  }
  if (keys.hardBrake) {
    ship.vx *= Math.pow(SHIP_TUNING.hardBrake, dt * 60);
    ship.vy *= Math.pow(SHIP_TUNING.hardBrake, dt * 60);
  }
  const drag = Math.pow(SHIP_TUNING.drag, dt * 60);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = speedOf(ship);
  if (speed > SHIP_TUNING.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP_TUNING.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP_TUNING.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = clamp(ship.x, -3200, 3200);
  ship.y = clamp(ship.y, -2100, 2100);
  ship.shake = Math.max(0, ship.shake - dt * 6);
  return ship.thrusting;
}

export function damageHull(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
  return ship.hull;
}

export function refuel(ship, amount) {
  ship.fuel = Math.min(SHIP_TUNING.fuelMax, ship.fuel + amount);
}

export function repairHull(ship) {
  ship.hull = SHIP_TUNING.hullMax;
}
