// Gobble Run — drawing the whole frame. The renderer owns the canvas:
// it fits the 1280x720 logical view into the window, shakes the screen on
// a hit, and paints one screen at a time (title, play, pause, caught,
// escaped). The simulation never touches the canvas, so the same world
// renders identically in the live game and in a screenshot.

import { VIEW, STAGE_LENGTHS, PALETTE } from './config.js';
import { drawScenery, drawTurkey, drawFarmer, drawObstacle, drawPickup, drawLeaves, drawSpeech } from './art.js';
import { drawHud, drawPops, drawTitle, drawPaused, drawCaught, drawEscaped } from './hud.js';

export function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

function drawWorld(ctx, world) {
  drawScenery(ctx, world);
  drawForestGate(ctx, world);
  for (const o of world.obstacles) drawObstacle(ctx, o, world);
  for (const p of world.pickups) {
    if (!p.taken) drawPickup(ctx, p, world);
  }
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  drawLeaves(ctx, world);
  // The turkey's own panic, shouted at the sky.
  if (world.status === 'playing' && world.farmer.gap < 120 && world.time % 3 < 1.4) {
    drawSpeech(ctx, world.turkey.x - 60, world.turkey.y - 130, 'GOBBLE!');
  }
}

/**
 * Paint one frame. Returns the button rectangles of the screen drawn, so
 * the main loop can hit-test clicks against them.
 */
export function render(ctx, screen, world, best, muted) {
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  if (screen === 'title') {
    drawWorld(ctx, world);
    const buttons = drawTitle(ctx, best);
    ctx.restore();
    return buttons;
  }
  if (screen === 'playing' || screen === 'paused') {
    drawWorld(ctx, world);
    drawPops(ctx, world);
    drawHud(ctx, world, best, muted);
    if (screen === 'paused') {
      const buttons = drawPaused(ctx);
      ctx.restore();
      return buttons;
    }
    ctx.restore();
    return {};
  }
  if (screen === 'caught') {
    drawWorld(ctx, world);
    const buttons = drawCaught(ctx, world);
    ctx.restore();
    return buttons;
  }
  // escaped
  drawWorld(ctx, world);
  const buttons = drawEscaped(ctx, world);
  ctx.restore();
  return buttons;
}

/** The forest gate the turkey runs through when it escapes. It slides in
 * from the right edge during the last stretch of the kitchen stage, so the
 * player can see freedom approaching, and stands open once the bird is out. */
export function drawForestGate(ctx, world) {
  let gateX = null;
  if (world.status === 'escaped') {
    gateX = VIEW.width - 130;
  } else if (world.stageIndex === 2) {
    const remaining = STAGE_LENGTHS[2] - world.stageDistanceM;
    if (remaining < 60) gateX = VIEW.width - 130 + (remaining / 60) * 220;
  }
  if (gateX === null) return;
  ctx.fillStyle = '#2d5a27';
  ctx.fillRect(gateX, VIEW.groundY - 190, 130, 190);
  ctx.fillStyle = '#3a7a33';
  ctx.beginPath();
  ctx.arc(gateX + 65, VIEW.groundY - 190, 66, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST', gateX + 65, VIEW.groundY - 100);
  ctx.fillText('GATE', gateX + 65, VIEW.groundY - 72);
}
