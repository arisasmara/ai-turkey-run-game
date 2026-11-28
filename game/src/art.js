// Gobble Run — every picture is drawn in code. No image files: the turkey,
// the farmer, the farm, the barn and the kitchen are all canvas paths, so
// the game loads nothing over the network and looks the same everywhere.

import { VIEW, PLAYER, PALETTE } from './config.js';
import { STAGES } from './stages.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** The autumn sky, sun, hills and trees for a stage, scrolled by distance. */
export function drawScenery(ctx, world) {
  const stage = STAGES[world.stageIndex] ?? STAGES[0];
  const scroll = world.distanceM * VIEW.pxPerMetre;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, stage.sky[0]);
  grad.addColorStop(0.62, stage.sky[1]);
  grad.addColorStop(0.62, PALETTE.ground);
  grad.addColorStop(1, PALETTE.groundDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Low autumn sun.
  ctx.fillStyle = '#fff0b8';
  ellipse(ctx, 1120, 110, 46, 46);
  ctx.fillStyle = 'rgba(255, 240, 184, 0.35)';
  ellipse(ctx, 1120, 110, 70, 70);

  // Clouds drift at a fifth of the world's speed.
  ctx.fillStyle = 'rgba(255, 244, 214, 0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 340 - scroll * 0.2) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + hash(i) * 90;
    ellipse(ctx, cx, cy, 62, 20);
    ellipse(ctx, cx + 40, cy + 6, 44, 16);
    ellipse(ctx, cx - 42, cy + 8, 40, 14);
  }

  // Distant hills.
  ctx.fillStyle = 'rgba(140, 82, 32, 0.5)';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, 470 - Math.sin((x + scroll * 0.4) * 0.006) * 34 - 18);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.fill();

  // Autumn trees, placed by a hash so they never jump around.
  for (let i = -1; i < 9; i++) {
    const wx = i * 190 - (scroll % 190);
    const seed = Math.floor((scroll + i * 190) / 190);
    const h = hash(seed);
    const tx = wx + h * 60;
    const th = 120 + h * 60;
    ctx.strokeStyle = '#6e451f';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(tx, VIEW.groundY);
    ctx.lineTo(tx, VIEW.groundY - th * 0.55);
    ctx.stroke();
    ctx.fillStyle = PALETTE.leaf[Math.floor(h * PALETTE.leaf.length) % PALETTE.leaf.length];
    ellipse(ctx, tx - 22, VIEW.groundY - th * 0.72, 34, 26);
    ellipse(ctx, tx + 24, VIEW.groundY - th * 0.66, 30, 24);
    ellipse(ctx, tx, VIEW.groundY - th * 0.88, 34, 28);
  }

  // Stage scenery: farmhouse, barn, then the kitchen windows glowing.
  if (world.stageIndex === 0) drawFarmhouse(ctx, scroll);
  else if (world.stageIndex === 1) drawBarn(ctx, scroll);
  else drawKitchen(ctx, scroll);

  // Ground: dirt with a grass lip and tufts.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 10);
  ctx.fillStyle = PALETTE.groundDark;
  for (let i = 0; i < 26; i++) {
    const gx = ((i * 97 - scroll) % 1400 + 1400) % 1400 - 60;
    ctx.fillRect(gx, VIEW.groundY + 22 + hash(i) * 60, 26, 5);
  }
}

function drawFarmhouse(ctx, scroll) {
  const x = 900 - (scroll * 0.5) % 1600;
  if (x < -260 || x > VIEW.width + 60) return;
  ctx.fillStyle = '#f2e3c2';
  ctx.fillRect(x, 430, 220, 190);
  ctx.fillStyle = '#a8432a';
  ctx.beginPath();
  ctx.moveTo(x - 14, 432);
  ctx.lineTo(x + 110, 350);
  ctx.lineTo(x + 234, 432);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(x + 92, 520, 40, 100);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(x + 22, 470, 44, 44);
  ctx.fillRect(x + 154, 470, 44, 44);
}

function drawBarn(ctx, scroll) {
  const x = 880 - (scroll * 0.5) % 1700;
  if (x < -320 || x > VIEW.width + 60) return;
  ctx.fillStyle = '#a83a26';
  ctx.fillRect(x, 400, 260, 220);
  ctx.fillStyle = '#7c2a1a';
  ctx.beginPath();
  ctx.moveTo(x - 10, 402);
  ctx.lineTo(x + 130, 330);
  ctx.lineTo(x + 270, 402);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2e3c2';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 130, 420);
  ctx.lineTo(x + 130, 620);
  ctx.moveTo(x + 60, 490);
  ctx.lineTo(x + 200, 490);
  ctx.stroke();
}

function drawKitchen(ctx, scroll) {
  const x = 860 - (scroll * 0.5) % 1600;
  if (x < -300 || x > VIEW.width + 60) return;
  ctx.fillStyle = '#8a6a4a';
  ctx.fillRect(x, 380, 280, 240);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(x + 30, 420, 70, 60);
  ctx.fillRect(x + 180, 420, 70, 60);
  ctx.fillStyle = '#5a5a66';
  ctx.fillRect(x + 110, 500, 60, 120);
  ctx.fillStyle = '#ff7a1a';
  ellipse(ctx, x + 140, 500, 26, 14);
}

/** The turkey: a panicked bird, mid-stride, feathers fanned. */
export function drawTurkey(ctx, world) {
  const t = world.turkey;
  const x = t.x;
  const cycle = t.runCycle;
  const blink = t.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  const slide = t.sliding;
  const bodyH = slide ? 30 : 44;

  ctx.save();
  // The origin is the turkey's feet: the ground when grounded, the feet's
  // height in the air while jumping.
  ctx.translate(x, t.grounded ? VIEW.groundY : t.y + PLAYER.height);

  // Tail feathers, fanned behind.
  ctx.fillStyle = PALETTE.turkeyWing;
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(-26, -18);
    ctx.rotate(-0.5 + i * 0.32);
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c98a3a';
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.translate(-30, -16);
    ctx.rotate(-0.4 + i * 0.4);
    ctx.beginPath();
    ctx.ellipse(0, -22, 6, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs, running.
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legSwing = t.grounded ? Math.sin(cycle * Math.PI * 2) * 14 : 8;
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(-6 + legSwing, 0);
  ctx.moveTo(8, -6);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ellipse(ctx, 0, -bodyH / 2 - 4, 34, bodyH / 2 + 8);
  // Wing.
  ctx.fillStyle = PALETTE.turkeyWing;
  ctx.beginPath();
  ctx.ellipse(-4, -20, 20, 13, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Head, beak, wattle, wide panicked eye.
  const headY = slide ? -30 : -58;
  ctx.fillStyle = PALETTE.turkeyHead;
  ellipse(ctx, 26, headY, 15, 14);
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(38, headY - 4);
  ctx.lineTo(54, headY + 2);
  ctx.lineTo(38, headY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ellipse(ctx, 34, headY + 12, 5, 8);
  ctx.fillStyle = '#fff';
  ellipse(ctx, 30, headY - 4, 5, 6);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 31, headY - 4, 2.6, 3.4);
  // Sweat drops when the farmer is close.
  if (world.farmer.gap < 170) {
    ctx.fillStyle = '#9fd8ff';
    const drop = (world.time * 2) % 1;
    ellipse(ctx, 14, headY - 22 - drop * 14, 3.4, 4.6);
    ellipse(ctx, 40, headY - 18 - ((world.time * 2 + 0.5) % 1) * 12, 3, 4);
  }
  // Shield shimmer.
  if (t.shield > 0) {
    ctx.strokeStyle = 'rgba(255, 207, 77, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -26, 52, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** The farmer: straw hat, overalls, angry face, legs pumping behind. */
export function drawFarmer(ctx, world) {
  const f = world.farmer;
  const x = world.turkey.x - f.gap;
  if (x < -120) return;
  const cycle = f.runCycle;
  const legSwing = Math.sin(cycle * Math.PI * 2) * 16;
  ctx.save();
  ctx.translate(x, VIEW.groundY);
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -44);
  ctx.lineTo(-4 + legSwing, 0);
  ctx.moveTo(6, -44);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-14, -78, 30, 38);
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(-16, -92, 34, 18);
  // Arms: pumping, or a shaking fist when he is close.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  const shake = f.fistShake > 0 ? Math.sin(world.time * 30) * 6 : 0;
  ctx.beginPath();
  if (f.fistShake > 0) {
    ctx.moveTo(12, -88);
    ctx.lineTo(30 + shake, -118);
  } else {
    ctx.moveTo(12, -88);
    ctx.lineTo(26, -66 + legSwing * 0.5);
  }
  ctx.moveTo(-12, -88);
  ctx.lineTo(-26, -66 - legSwing * 0.5);
  ctx.stroke();
  // Head and angry eyebrows.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 0, -104, 15, 16);
  ctx.fillStyle = '#fff';
  ellipse(ctx, 5, -108, 4, 5);
  ellipse(ctx, -5, -108, 4, 5);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 6, -108, 2, 2.6);
  ellipse(ctx, -4, -108, 2, 2.6);
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(1, -116);
  ctx.lineTo(10, -112);
  ctx.moveTo(-1, -116);
  ctx.lineTo(-10, -112);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, 0, -118, 26, 6);
  ctx.fillRect(-12, -136, 24, 18);
  ctx.fillStyle = '#a83a26';
  ctx.fillRect(-12, -124, 24, 5);
  ctx.restore();

  // His shout, as a speech bubble.
  if (f.shout) {
    drawSpeech(ctx, x + 10, VIEW.groundY - 168, f.shout);
  }
}

export function drawSpeech(ctx, x, y, text) {
  ctx.font = 'bold 17px sans-serif';
  const w = ctx.measureText(text).width + 24;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.95)';
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(Math.min(x, VIEW.width - w - 8), y, w, 32, 9);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(Math.min(x + 18, VIEW.width - w), y + 30);
  ctx.lineTo(Math.min(x + 30, VIEW.width - w + 20), y + 44);
  ctx.lineTo(Math.min(x + 40, VIEW.width - w + 30), y + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, Math.min(x + 12, VIEW.width - w + 4), y + 17);
}

/** One obstacle, drawn by type. */
export function drawObstacle(ctx, o, world) {
  if (o.type === 'fence') {
    ctx.fillStyle = '#e8dcc2';
    for (let i = 0; i < 3; i++) {
      const px = o.x + 4 + i * 9;
      ctx.fillRect(px, o.y, 6, o.h);
      ctx.beginPath();
      ctx.moveTo(px, o.y);
      ctx.lineTo(px + 3, o.y - 7);
      ctx.lineTo(px + 6, o.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#c9b48a';
    ctx.fillRect(o.x, o.y + 16, o.w, 5);
    ctx.fillRect(o.x, o.y + 40, o.w, 5);
  } else if (o.type === 'hay') {
    ctx.fillStyle = '#e8b93a';
    ellipse(ctx, o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2);
    ctx.strokeStyle = '#b8892a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 8, o.h / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(o.x + 10, o.y + 10);
    ctx.lineTo(o.x + o.w - 10, o.y + o.h - 10);
    ctx.moveTo(o.x + o.w - 10, o.y + 10);
    ctx.lineTo(o.x + 10, o.y + o.h - 10);
    ctx.stroke();
  } else if (o.type === 'mud') {
    ctx.fillStyle = '#5a3a1a';
    ellipse(ctx, o.x + o.w / 2, VIEW.groundY - 2, o.w / 2, 9);
    ctx.fillStyle = 'rgba(160, 110, 60, 0.6)';
    ellipse(ctx, o.x + o.w / 2 - 18, VIEW.groundY - 4, 26, 4);
  } else if (o.type === 'beam') {
    ctx.strokeStyle = '#6e451f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(o.x + 8, 0);
    ctx.lineTo(o.x + 8, o.y);
    ctx.moveTo(o.x + o.w - 8, 0);
    ctx.lineTo(o.x + o.w - 8, o.y);
    ctx.stroke();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#f2e3c2';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DUCK!', o.x + o.w / 2, o.y + o.h / 2 + 5);
  } else if (o.type === 'knife') {
    ctx.save();
    ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
    if (o.state === 'stuck') ctx.rotate(0.35);
    ctx.fillStyle = '#d9d9e2';
    ctx.beginPath();
    ctx.moveTo(-6, -30);
    ctx.lineTo(6, -30);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.fillRect(-5, -44, 10, 16);
    ctx.restore();
    // Landing marker while it falls.
    if (o.state === 'live') {
      ctx.fillStyle = 'rgba(217, 79, 43, 0.5)';
      ellipse(ctx, o.targetX, VIEW.groundY - 4, 16, 5);
    }
  } else if (o.type === 'firejet') {
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(o.x, VIEW.groundY - 10, o.w, 12);
    ctx.fillStyle = '#6a6a76';
    for (let i = 0; i < 5; i++) ctx.fillRect(o.x + 8 + i * 17, VIEW.groundY - 8, 9, 4);
    if (o.state === 'warn') {
      ctx.fillStyle = 'rgba(255, 122, 26, 0.75)';
      for (let i = 0; i < 3; i++) {
        const fx = o.x + 16 + i * 30;
        ctx.beginPath();
        ctx.ellipse(fx, VIEW.groundY - 22, 8, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (o.state === 'erupt') {
      const flick = Math.sin(world.time * 26) * 6;
      ctx.fillStyle = '#ff7a1a';
      for (let i = 0; i < 4; i++) {
        const fx = o.x + 14 + i * 22;
        ctx.beginPath();
        ctx.moveTo(fx - 11, VIEW.groundY - 8);
        ctx.quadraticCurveTo(fx + flick, VIEW.groundY - 96 - (i % 2) * 18, fx + 11, VIEW.groundY - 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#ffcf4d';
      for (let i = 0; i < 3; i++) {
        const fx = o.x + 24 + i * 24;
        ctx.beginPath();
        ctx.moveTo(fx - 7, VIEW.groundY - 8);
        ctx.quadraticCurveTo(fx, VIEW.groundY - 58, fx + 7, VIEW.groundY - 8);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

/** One pickup: corn, golden feather or a slice of pumpkin pie. */
export function drawPickup(ctx, p, world) {
  const bobY = p.y + Math.sin(p.bob) * 3;
  if (p.type === 'corn') {
    ctx.fillStyle = '#e8b93a';
    ellipse(ctx, p.x, bobY, 10, 14);
    ctx.fillStyle = '#c98a1a';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(p.x - 6, bobY + i * 8, 12, 2);
    }
    ctx.fillStyle = '#4a7a3a';
    ctx.beginPath();
    ctx.moveTo(p.x - 8, bobY + 10);
    ctx.lineTo(p.x, bobY + 20);
    ctx.lineTo(p.x + 8, bobY + 10);
    ctx.closePath();
    ctx.fill();
  } else if (p.type === 'feather') {
    ctx.save();
    ctx.translate(p.x, bobY);
    ctx.rotate(Math.sin(world.time * 2) * 0.2);
    ctx.fillStyle = '#ffcf4d';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8892a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255, 207, 77, 0.3)';
    ellipse(ctx, p.x, bobY, 22, 26);
  } else if (p.type === 'pie') {
    ctx.fillStyle = '#c96a2d';
    ctx.beginPath();
    ctx.moveTo(p.x - 16, bobY + 8);
    ctx.lineTo(p.x + 16, bobY + 8);
    ctx.lineTo(p.x, bobY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8a13a';
    ctx.fillRect(p.x - 16, bobY + 8, 32, 6);
    ctx.fillStyle = '#fff3d6';
    ellipse(ctx, p.x, bobY - 4, 5, 4);
  }
}

/** Drifting autumn leaves over the whole scene. */
export function drawLeaves(ctx, world) {
  ctx.fillStyle = 'rgba(217, 79, 43, 0.8)';
  for (let i = 0; i < 14; i++) {
    const seed = i * 1.7;
    const fall = (world.time * 22 + seed * 90) % 760;
    const sway = Math.sin(world.time * 1.4 + seed * 6) * 34;
    const lx = ((seed * 211 + world.time * -12) % 1400 + 1400) % 1400 - 60 + sway;
    ctx.save();
    ctx.translate(lx, fall - 20);
    ctx.rotate(world.time * 1.2 + seed);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
}
