// The HUD and the full-screen overlays: top resource bar, star-chart minimap,
// discovery log, contextual hints, and the title / pause / complete / game-over
// screens. Everything is drawn on the same canvas as the world.
import { CONTROLS, VIEW, WORLD } from './config.js';
import { clamp, formatClock } from './random.js';

function gauge(ctx, x, y, width, label, value, max, color, lowColor) {
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb2d8';
  ctx.fillText(label, x, y - 6);
  ctx.fillStyle = 'rgba(10, 16, 36, 0.85)';
  ctx.fillRect(x, y, width, 12);
  const ratio = clamp(value / max, 0, 1);
  ctx.fillStyle = ratio < 0.25 && lowColor ? lowColor : color;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (width - 2) * ratio), 10);
  ctx.strokeStyle = 'rgba(160, 180, 220, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width, 12);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`${Math.round(value)}`, x + width + 8, y + 11);
}

export function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, 48);
  ctx.fillStyle = 'rgba(120, 150, 220, 0.35)';
  ctx.fillRect(0, 48, VIEW.width, 1);
  gauge(ctx, 16, 22, 170, 'FUEL', state.ship.fuel, 100, '#57c8ff', '#ff5a4a');
  gauge(ctx, 240, 22, 170, 'HULL', state.ship.hull, 100, '#7ae8a0', '#ff5a4a');
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(`ORE ${state.ship.ore}`, 480, 30);
  ctx.fillStyle = '#8dffb0';
  ctx.fillText(`CREDITS ${state.ship.credits}`, 580, 30);
  ctx.fillStyle = '#e8f0ff';
  ctx.fillText(`CHART ${state.scanned} / 7`, 730, 30);
  ctx.fillStyle = '#9fb2d8';
  ctx.fillText(`CLOCK ${formatClock(state.clock)}`, 860, 30);
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(`SCORE ${state.score}`, 1010, 30);
  ctx.fillStyle = '#9fb2d8';
  ctx.font = '12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(state.muted ? 'M: SOUND OFF' : 'M: SOUND ON', VIEW.width - 16, 30);
}

export function drawMinimap(ctx, world, ship, navTarget) {
  const mapWidth = 230;
  const mapHeight = 150;
  const x0 = 16;
  const y0 = VIEW.height - mapHeight - 16;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.8)';
  ctx.fillRect(x0, y0, mapWidth, mapHeight);
  ctx.strokeStyle = 'rgba(160, 180, 220, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, mapWidth, mapHeight);
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb2d8';
  ctx.fillText('STAR CHART — FAR BELT', x0 + 8, y0 + 15);
  const scaleX = (mapWidth - 16) / WORLD.width;
  const scaleY = (mapHeight - 28) / WORLD.height;
  const toMap = (wx, wy) => ({
    x: x0 + 8 + (wx + WORLD.width / 2) * scaleX,
    y: y0 + 20 + (wy + WORLD.height / 2) * scaleY,
  });
  for (const body of world.bodies) {
    const pos = toMap(body.x, body.y);
    ctx.fillStyle = body.scanned ? '#7ae8a0' : '#ffd27a';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, body.id === 'tidehome' ? 4.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (body.id === 'tidehome') {
      ctx.strokeStyle = '#8fd0ff';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (navTarget) {
    const pos = toMap(navTarget.x, navTarget.y);
    ctx.strokeStyle = '#ffd27a';
    ctx.beginPath();
    ctx.moveTo(pos.x - 5, pos.y);
    ctx.lineTo(pos.x + 5, pos.y);
    ctx.moveTo(pos.x, pos.y - 5);
    ctx.lineTo(pos.x, pos.y + 5);
    ctx.stroke();
  }
  const shipPos = toMap(ship.x, ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(shipPos.x, shipPos.y - 5);
  ctx.lineTo(shipPos.x - 4, shipPos.y + 4);
  ctx.lineTo(shipPos.x + 4, shipPos.y + 4);
  ctx.closePath();
  ctx.fill();
}

function wrapLine(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars && current.length > 0) {
      lines.push(current);
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current.length > 0) lines.push(current);
  return lines;
}

export function drawLog(ctx, state) {
  const width = 400;
  const height = 150;
  const x0 = VIEW.width - width - 16;
  const y0 = VIEW.height - height - 16;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.8)';
  ctx.fillRect(x0, y0, width, height);
  ctx.strokeStyle = 'rgba(160, 180, 220, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, width, height);
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb2d8';
  ctx.fillText('DISCOVERY LOG', x0 + 10, y0 + 16);
  ctx.font = '12px monospace';
  const lines = [];
  for (const entry of state.log.slice(-4)) {
    for (const line of wrapLine(`[${formatClock(entry.t)}] ${entry.text}`, 52)) lines.push(line);
  }
  const shown = lines.slice(-6);
  shown.forEach((line, i) => {
    ctx.fillStyle = i >= shown.length - 2 ? '#e8f0ff' : '#9fb2d8';
    ctx.fillText(line, x0 + 10, y0 + 36 + i * 18);
  });
  if (shown.length === 0) {
    ctx.fillStyle = '#7a8ab0';
    ctx.fillText('No discoveries yet. Fly to a chart point and hold E.', x0 + 10, y0 + 36);
  }
}

export function drawHint(ctx, state) {
  if (!state.hint) return;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  const width = ctx.measureText(state.hint).width + 28;
  const x0 = (VIEW.width - width) / 2;
  const y0 = VIEW.height - 176;
  ctx.fillStyle = 'rgba(4, 8, 20, 0.82)';
  ctx.fillRect(x0, y0, width, 30);
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.6)';
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, width, 30);
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(state.hint, VIEW.width / 2, y0 + 20);
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(3, 6, 16, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function centreText(ctx, text, y, font, color) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW.width / 2, y);
}

export function drawTitle(ctx, state) {
  overlay(ctx, 0.62);
  centreText(ctx, 'ASTRA KESTREL', 190, 'bold 64px monospace', '#e8f0ff');
  centreText(ctx, '— SURVEY OF THE FAR BELT —', 232, 'bold 20px monospace', '#57c8ff');
  centreText(ctx, 'Pilot the survey skiff Kestrel. Chart all 7 points of the Far Belt,', 300, '16px monospace', '#c8d4f0');
  centreText(ctx, 'find the lost Signal of the SS Meridian, and bring her home to Tidehome.', 326, '16px monospace', '#c8d4f0');
  centreText(ctx, 'Fuel is scarce. Time is ticking. The belt rewards those who go further.', 352, '16px monospace', '#ffd27a');
  ctx.fillStyle = 'rgba(4, 8, 20, 0.88)';
  ctx.fillRect(VIEW.width / 2 - 270, 404, 540, 252);
  const startY = 420;
  CONTROLS.forEach((row, i) => {
    ctx.font = '15px monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fb2d8';
    ctx.fillText(row[0], VIEW.width / 2 - 12, startY + i * 24);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8f0ff';
    ctx.fillText(row[1], VIEW.width / 2 + 12, startY + i * 24);
  });
  centreText(ctx, 'PRESS ENTER TO LAUNCH', 680, 'bold 22px monospace', Math.floor(state.time * 2) % 2 === 0 ? '#8dffb0' : '#e8f0ff');
  if (state.best > 0) centreText(ctx, `BEST SCORE ${state.best}`, 716, '14px monospace', '#9fb2d8');
}

export function drawPaused(ctx) {
  overlay(ctx, 0.6);
  centreText(ctx, 'PAUSED', 360, 'bold 48px monospace', '#e8f0ff');
  centreText(ctx, 'Press P to resume — R to restart the mission', 410, '16px monospace', '#9fb2d8');
}

export function drawComplete(ctx, state) {
  overlay(ctx, 0.66);
  centreText(ctx, 'MISSION COMPLETE', 200, 'bold 52px monospace', '#8dffb0');
  centreText(ctx, 'All 7 chart points surveyed. The Kestrel is home.', 250, '18px monospace', '#e8f0ff');
  ctx.fillStyle = 'rgba(4, 8, 20, 0.72)';
  ctx.fillRect(VIEW.width / 2 - 290, 292, 580, 208);
  const rows = [
    ['MISSION TIME', formatClock(state.clock)],
    ['DISCOVERIES', `${state.scanned} / 7`],
    ['ORE MINED', `${state.ship.ore}`],
    ['CREDITS EARNED', `${state.ship.credits}`],
    ['FINAL SCORE', `${state.score}`],
  ];
  rows.forEach((row, i) => {
    const y = 320 + i * 34;
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fb2d8';
    ctx.fillText(row[0], VIEW.width / 2 - 20, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd27a';
    ctx.fillText(row[1], VIEW.width / 2 + 20, y);
  });
  centreText(ctx, 'Press R to fly the survey again', 540, '16px monospace', '#9fb2d8');
}

export function drawGameOver(ctx, state) {
  overlay(ctx, 0.66);
  centreText(ctx, 'HULL BREACH', 300, 'bold 56px monospace', '#ff5a4a');
  centreText(ctx, 'The Kestrel is lost to the belt. The survey ends here.', 352, '18px monospace', '#e8f0ff');
  centreText(ctx, `Chart ${state.scanned} / 7  ·  Score ${state.score}`, 400, '18px monospace', '#ffd27a');
  centreText(ctx, 'Press R to try again', 460, '16px monospace', '#9fb2d8');
}
