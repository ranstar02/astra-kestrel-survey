// All canvas drawing: the sector backdrop, the chart bodies, the asteroid belt,
// the Kestrel, particles and the scan / navigation overlays. All art is drawn
// here — no image assets anywhere in the game.
import { VIEW } from './config.js';
import { distance } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'playing';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_OVER = 'gameover';

export function worldToScreen(camera, wx, wy) {
  return {
    x: (wx - camera.x) * camera.scale + VIEW.width / 2,
    y: (wy - camera.y) * camera.scale + VIEW.height / 2,
  };
}

export function screenToWorld(camera, sx, sy) {
  return {
    x: (sx - VIEW.width / 2) / camera.scale + camera.x,
    y: (sy - VIEW.height / 2) / camera.scale + camera.y,
  };
}

function drawBackdrop(ctx, world, camera, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#050914');
  gradient.addColorStop(0.55, '#0a1024');
  gradient.addColorStop(1, '#120a24');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const nebula of world.nebulae) {
    const pos = worldToScreen(camera, nebula.x, nebula.y);
    const radius = nebula.radius * camera.scale;
    if (pos.x < -radius || pos.x > VIEW.width + radius || pos.y < -radius || pos.y > VIEW.height + radius) continue;
    const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, radius);
    glow.addColorStop(0, `rgba(${nebula.color}, 0.20)`);
    glow.addColorStop(1, `rgba(${nebula.color}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const star of world.stars) {
    const parallax = 0.35 + star.layer * 0.25;
    const sx = (star.x - camera.x * parallax) * camera.scale + VIEW.width / 2;
    const sy = (star.y - camera.y * parallax) * camera.scale + VIEW.height / 2;
    if (sx < -4 || sx > VIEW.width + 4 || sy < -4 || sy > VIEW.height + 4) continue;
    const alpha = 0.45 + 0.4 * Math.sin(time * 0.9 + star.twinkle);
    ctx.fillStyle = `rgba(235, 240, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
}

function drawPlanet(ctx, body, pos, radius, time, hideLabels) {
  const gradient = ctx.createRadialGradient(
    pos.x - radius * 0.35, pos.y - radius * 0.4, radius * 0.1,
    pos.x, pos.y, radius,
  );
  gradient.addColorStop(0, body.color);
  gradient.addColorStop(0.75, body.color);
  gradient.addColorStop(1, '#0a0a18');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (body.kind === 'gas') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.clip();
    for (const band of body.bands) {
      ctx.fillStyle = band.tone > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(20,10,40,0.22)';
      ctx.fillRect(pos.x - radius, pos.y + band.offset * radius - radius * 0.09, radius * 2, radius * 0.18);
    }
    ctx.restore();
    // Rings, drawn as two tilted ellipses.
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(220, 200, 255, 0.75)';
    ctx.lineWidth = Math.max(2, radius * 0.06);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.7, radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220, 200, 255, 0.35)';
    ctx.lineWidth = Math.max(4, radius * 0.12);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.95, radius * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (body.kind === 'volcanic') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 179, 71, 0.85)';
    ctx.lineWidth = Math.max(1.5, radius * 0.03);
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      const y0 = pos.y - radius * 0.6 + i * radius * 0.4;
      ctx.moveTo(pos.x - radius, y0);
      ctx.bezierCurveTo(pos.x - radius * 0.3, y0 + radius * 0.25, pos.x + radius * 0.3, y0 - radius * 0.2, pos.x + radius, y0 + radius * 0.15);
      ctx.stroke();
    }
    ctx.restore();
  } else if (body.kind === 'ice') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = Math.max(1.5, radius * 0.025);
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      const y0 = pos.y - radius * 0.7 + i * radius * 0.35;
      ctx.moveTo(pos.x - radius, y0);
      ctx.quadraticCurveTo(pos.x, y0 + radius * 0.18, pos.x + radius, y0 - radius * 0.08);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Craters / surface marks for desert, moon and station-adjacent worlds.
    for (const mark of body.marks) {
      const mx = pos.x + Math.cos(mark.angle) * mark.dist;
      const my = pos.y + Math.sin(mark.angle) * mark.dist;
      ctx.fillStyle = 'rgba(10, 10, 25, 0.35)';
      ctx.beginPath();
      ctx.arc(mx, my, mark.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Atmosphere rim.
  ctx.strokeStyle = body.scanned ? 'rgba(120, 255, 170, 0.9)' : 'rgba(180, 200, 255, 0.45)';
  ctx.lineWidth = body.scanned ? 3 : 1.5;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius + 2, 0, Math.PI * 2);
  ctx.stroke();

  // Name label (hidden under full-screen overlays, where it would cross the text).
  if (hideLabels) return;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = body.scanned ? '#8dffb0' : '#dfe8ff';
  const check = body.scanned ? ' ✓' : '';
  ctx.fillText(`${body.name.toUpperCase()}${check}`, pos.x, pos.y + radius + 22);
}

function drawStation(ctx, body, pos, radius, time, hideLabels) {
  const spin = time * 0.15;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(spin);
  ctx.strokeStyle = '#8fd0ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * radius * 0.62, Math.sin(a) * radius * 0.62, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(-spin);
  ctx.fillStyle = '#cfe8ff';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a1024';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TH', 0, 4);
  ctx.restore();
  if (!hideLabels) {
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = body.scanned ? '#8dffb0' : '#dfe8ff';
    ctx.fillText(`TIDEHOME STATION${body.scanned ? ' ✓' : ''}`, pos.x, pos.y + radius + 22);
  }
}

function drawDerelict(ctx, body, pos, radius, time, hideLabels) {
  const blink = Math.sin(time * 2.4) > 0.2;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(-0.5);
  ctx.fillStyle = '#5a6a72';
  ctx.fillRect(-radius, -radius * 0.28, radius * 2, radius * 0.56);
  ctx.fillStyle = '#7d8f98';
  ctx.fillRect(-radius * 0.55, -radius * 0.5, radius * 0.5, radius);
  ctx.fillStyle = '#3a464c';
  ctx.fillRect(radius * 0.55, -radius * 0.2, radius * 0.45, radius * 0.4);
  if (blink) {
    ctx.fillStyle = '#9fe8c0';
    ctx.beginPath();
    ctx.arc(radius * 0.2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = body.scanned ? 'rgba(120, 255, 170, 0.9)' : 'rgba(159, 232, 192, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, radius + 6, 0, Math.PI * 2);
  ctx.stroke();
  if (!hideLabels) {
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = body.scanned ? '#8dffb0' : '#dfe8ff';
    ctx.fillText(`SS MERIDIAN${body.scanned ? ' ✓' : ''}`, pos.x, pos.y + radius + 26);
  }
}

function drawAsteroid(ctx, asteroid, pos, radius) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(asteroid.rotation);
  ctx.fillStyle = `rgb(${Math.floor(120 * asteroid.shade)}, ${Math.floor(110 * asteroid.shade)}, ${Math.floor(105 * asteroid.shade)})`;
  ctx.beginPath();
  asteroid.vertices.forEach((vertex, i) => {
    const vx = Math.cos(vertex.angle) * vertex.dist * radius;
    const vy = Math.sin(vertex.angle) * vertex.dist * radius;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  });
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 210, 200, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (!asteroid.big) {
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1.5, radius * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShip(ctx, ship, pos, time) {
  ctx.save();
  ctx.translate(pos.x, pos.y);
  const shakeX = ship.shake > 0 ? (Math.random() - 0.5) * ship.shake : 0;
  const shakeY = ship.shake > 0 ? (Math.random() - 0.5) * ship.shake : 0;
  ctx.translate(shakeX, shakeY);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 14 + Math.random() * 12;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flicker, 0);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.lineTo(-14 - flicker, 0);
    ctx.lineTo(-13, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f0ff';
  ctx.strokeStyle = '#7a90c0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, camera, particles) {
  for (const particle of particles) {
    const pos = worldToScreen(camera, particle.x, particle.y);
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, world, ship, camera, particles, navTarget, scanTarget, time, hideLabels) {
  drawBackdrop(ctx, world, camera, time);

  for (const body of world.bodies) {
    const pos = worldToScreen(camera, body.x, body.y);
    const radius = body.radius * camera.scale;
    if (pos.x < -radius - 120 || pos.x > VIEW.width + radius + 120 || pos.y < -radius - 120 || pos.y > VIEW.height + radius + 120) continue;
    if (body.kind === 'station') drawStation(ctx, body, pos, radius, time, hideLabels);
    else if (body.kind === 'derelict') drawDerelict(ctx, body, pos, radius, time, hideLabels);
    else drawPlanet(ctx, body, pos, radius, time, hideLabels);
  }

  for (const asteroid of world.asteroids) {
    if (asteroid.mined) continue;
    const pos = worldToScreen(camera, asteroid.x, asteroid.y);
    const radius = asteroid.radius * camera.scale;
    if (pos.x < -radius - 10 || pos.x > VIEW.width + radius + 10 || pos.y < -radius - 10 || pos.y > VIEW.height + radius + 10) continue;
    drawAsteroid(ctx, asteroid, pos, radius);
  }

  // Navigation target line and marker.
  if (navTarget) {
    const shipPos = worldToScreen(camera, ship.x, ship.y);
    const targetPos = worldToScreen(camera, navTarget.x, navTarget.y);
    ctx.strokeStyle = 'rgba(255, 210, 122, 0.55)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(shipPos.x, shipPos.y);
    ctx.lineTo(targetPos.x, targetPos.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(targetPos.x, targetPos.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    const dist = Math.round(distance(ship.x, ship.y, navTarget.x, navTarget.y));
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd27a';
    ctx.fillText(`${dist} u`, targetPos.x, targetPos.y - 14);
  }

  // Scan range ring + progress ring around the body being scanned.
  if (scanTarget) {
    const pos = worldToScreen(camera, scanTarget.x, scanTarget.y);
    const radius = (scanTarget.radius + 115) * camera.scale;
    ctx.strokeStyle = 'rgba(87, 200, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (scanTarget.scanProgress > 0) {
      ctx.strokeStyle = '#57c8ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius * 0.55, -Math.PI / 2, -Math.PI / 2 + scanTarget.scanProgress * Math.PI * 2);
      ctx.stroke();
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bfe8ff';
      ctx.fillText(`SCANNING ${Math.round(scanTarget.scanProgress * 100)}%`, pos.x, pos.y - radius * 0.55 - 10);
    }
  }

  drawParticles(ctx, camera, particles);
  const shipPos = worldToScreen(camera, ship.x, ship.y);
  drawShip(ctx, ship, shipPos, time);
}
