// Gobble Run — the HUD and the menus, drawn on the same canvas as the
// game. Every screen is a set of rectangles and text: score and lives while
// running, and big buttons the mouse can click on the title and end screens.

import { VIEW, PLAYER, STAGE_LENGTHS, PALETTE } from './config.js';
import { STAGES } from './stages.js';

/** One clickable button. Returns its rectangle for hit-testing. */
export function drawButton(ctx, x, y, w, h, label, accent = false) {
  ctx.fillStyle = accent ? PALETTE.accent : '#fff3d6';
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return { x, y, w, h };
}

function heart(ctx, x, y, filled) {
  ctx.fillStyle = filled ? '#ff4d6b' : 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.moveTo(x, y + 8);
  ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 12, x, y - 4);
  ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 4, x, y + 8);
  ctx.fill();
}

/** The in-run HUD: score, distance, lives, stage, speed, combo, mute. */
export function drawHud(ctx, world, best, muted) {
  const t = world.turkey;
  const stage = STAGES[world.stageIndex] ?? STAGES[0];
  ctx.fillStyle = PALETTE.hudBg;
  ctx.beginPath();
  ctx.roundRect(14, 12, 460, 64, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`SCORE ${world.score}`, 30, 42);
  ctx.font = '18px sans-serif';
  ctx.fillText(`${Math.floor(world.distanceM)} m  ·  ${stage.name}`, 30, 66);
  ctx.textAlign = 'right';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`BEST ${Math.max(best, world.score)}`, 458, 42);

  // Lives as hearts, speed and mute, on their own dark panel so the text
  // stays readable against the sun and the clouds.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.beginPath();
  ctx.roundRect(1010, 12, 256, 108, 12);
  ctx.fill();
  for (let i = 0; i < PLAYER.maxLives; i++) {
    heart(ctx, 1230 - i * 30, 30, i < t.lives);
  }
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(world.speed * 0.072)} km/h`, 1252, 66);
  ctx.fillStyle = 'rgba(255, 243, 214, 0.7)';
  ctx.font = '16px sans-serif';
  ctx.fillText(muted ? 'M — sound off' : 'M — mute', 1252, 100);

  // Combo and shield, under the score — stroked dark so they read over
  // the pale sky as well as over the ground.
  ctx.textAlign = 'left';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(40, 20, 8, 0.8)';
  if (t.combo >= 2) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 20px sans-serif';
    ctx.strokeText(`COMBO x${t.combo}  ·  ${t.corn} corn`, 30, 100);
    ctx.fillText(`COMBO x${t.combo}  ·  ${t.corn} corn`, 30, 100);
  }
  if (t.shield > 0) {
    ctx.fillStyle = '#ffcf4d';
    ctx.font = 'bold 18px sans-serif';
    // Below the progress pill when the combo line is showing, else its slot.
    const shieldY = t.combo >= 2 ? 164 : 100;
    ctx.strokeText(`FEATHER SHIELD ${t.shield.toFixed(1)}s`, 30, shieldY);
    ctx.fillText(`FEATHER SHIELD ${t.shield.toFixed(1)}s`, 30, shieldY);
  }
  ctx.fillStyle = 'rgba(255, 243, 214, 0.7)';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? 'M — sound off' : 'M — mute', 1252, 100);

  // Stage progress: how far through this stage, on its own dark pill so the
  // label reads over the sky. The forest gate is only named once it is
  // actually close.
  const stageLength = STAGE_LENGTHS[world.stageIndex] ?? STAGE_LENGTHS[0];
  const progress = Math.min(1, world.stageDistanceM / stageLength);
  ctx.fillStyle = 'rgba(40, 20, 8, 0.55)';
  ctx.beginPath();
  ctx.roundRect(22, 106, 444, 40, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 214, 0.35)';
  ctx.beginPath();
  ctx.roundRect(30, 112, 428, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.roundRect(30, 112, Math.max(12, 428 * progress), 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  const gateClose = world.stageIndex >= 2 && stageLength - world.stageDistanceM < 60;
  ctx.fillText(gateClose ? 'FOREST GATE →' : `Stage ${world.stageIndex + 1} of 3`, 30, 142);

  // Stage banner.
  if (world.banner && world.bannerTimer > 0) {
    const alpha = Math.min(1, world.bannerTimer);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(40, 20, 8, 0.6)';
    ctx.beginPath();
    ctx.roundRect(340, 250, 600, 110, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.banner.text, 640, 296);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '19px sans-serif';
    ctx.fillText(world.banner.sub, 640, 330);
    ctx.globalAlpha = 1;
  }
}

/** Floating score pops ("COMBO x3!", "OUCH!"). */
export function drawPops(ctx, world) {
  ctx.textAlign = 'center';
  for (const pop of world.pops) {
    const alpha = Math.max(0, pop.life / pop.max);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = pop.color;
    ctx.strokeStyle = 'rgba(40, 20, 8, 0.8)';
    ctx.lineWidth = 4;
    const y = pop.y - (pop.max - pop.life) * 34;
    ctx.strokeText(pop.text, pop.x, y);
    ctx.fillText(pop.text, pop.x, y);
  }
  ctx.globalAlpha = 1;
}

export function drawTitle(ctx, best) {
  ctx.fillStyle = 'rgba(40, 20, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 84px sans-serif';
  ctx.strokeStyle = 'rgba(40, 20, 8, 0.7)';
  ctx.lineWidth = 8;
  ctx.strokeText('GOBBLE RUN', 640, 190);
  ctx.fillText('GOBBLE RUN', 640, 190);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('The Great Thanksgiving Escape', 640, 240);
  ctx.font = '20px sans-serif';
  ctx.fillText('Gobbles the turkey has one morning to outrun the farmer —', 640, 292);
  ctx.fillText('through the farmyard, the barn and the kitchen, to the forest gate.', 640, 320);
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('SPACE / ↑ / W jump    ↓ / S slide    ← → / A D move    P pause    M mute', 640, 380);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  ctx.fillText('Jump fences and hay, slide under beams, dodge the falling knives,', 640, 412);
  ctx.fillText('never stand on a fire jet when it blows — and do not let the farmer catch you.', 640, 438);
  const button = drawButton(ctx, 520, 480, 240, 64, '▶  START', true);
  if (best > 0) {
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Best escape: ${best}`, 640, 580);
  }
  return { start: button };
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(40, 20, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('PAUSED', 640, 320);
  ctx.font = '22px sans-serif';
  ctx.fillText('Press P to keep running — the farmer is waiting.', 640, 368);
  return { resume: drawButton(ctx, 520, 410, 240, 60, 'RESUME', true) };
}

export function drawCaught(ctx, world) {
  ctx.fillStyle = 'rgba(60, 10, 5, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b4a';
  ctx.font = 'bold 72px sans-serif';
  ctx.strokeStyle = 'rgba(40, 20, 8, 0.7)';
  ctx.lineWidth = 8;
  ctx.strokeText('CAUGHT!', 640, 210);
  ctx.fillText('CAUGHT!', 640, 210);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '24px sans-serif';
  ctx.fillText('The farmer grabs Gobbles by the wing. Thanksgiving dinner, after all.', 640, 268);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Score ${world.score}  ·  ${Math.floor(world.distanceM)} m  ·  ${world.turkey.corn} corn`, 640, 330);
  const again = drawButton(ctx, 470, 380, 340, 64, '↻  RUN AGAIN (R)', true);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
  ctx.fillText('Tip: a golden feather blinds the farmer — and mud is slower than jumping.', 640, 480);
  return { again };
}

export function drawEscaped(ctx, world) {
  ctx.fillStyle = 'rgba(20, 60, 20, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fe870';
  ctx.font = 'bold 72px sans-serif';
  ctx.strokeStyle = 'rgba(20, 40, 10, 0.7)';
  ctx.lineWidth = 8;
  ctx.strokeText('ESCAPED!', 640, 210);
  ctx.fillText('ESCAPED!', 640, 210);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '24px sans-serif';
  ctx.fillText('Gobbles slips through the forest gate. The farmer is still shouting.', 640, 268);
  ctx.fillText('Somewhere behind him, a pumpkin pie cools on a windowsill.', 640, 300);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Score ${world.score}  ·  ${Math.floor(world.distanceM)} m  ·  ${world.turkey.corn} corn`, 640, 360);
  const again = drawButton(ctx, 470, 410, 340, 64, '↻  RUN AGAIN (R)', true);
  return { again };
}
