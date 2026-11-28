// Gobble Run — the simulation. Pure state and rules, no DOM, no canvas,
// no sound: the same step function drives the live game, the screenshot
// scenes and the Node smoke test. Everything random comes from one seeded
// generator so a scene can be replayed exactly.

import { VIEW, PLAYER, FARMER, STAGE_LENGTHS, SCORE, OBSTACLES, COLLECTIBLES } from './config.js';
import { createFarmer, stepFarmer } from './farmer.js';
import { stageSpeed, spawnGapFor, pickPattern, STAGES } from './stages.js';

/** Small seeded generator: the same seed always deals the same run. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STEP = 1 / 60;

export function createWorld(seed = 1, options = {}) {
  const rng = mulberry32(seed);
  const stageIndex = options.stage ?? 0;
  const distanceM = options.distanceM ?? 0;
  return {
    seed,
    rng,
    time: 0,
    status: 'playing',
    stageIndex,
    distanceM,
    stageDistanceM: distanceM,
    speed: stageSpeed(stageIndex, distanceM),
    score: 0,
    best: options.best ?? 0,
    turkey: {
      x: PLAYER.startX,
      y: VIEW.groundY - PLAYER.height,
      vy: 0,
      grounded: true,
      sliding: false,
      coyote: 0,
      buffer: 0,
      lives: PLAYER.startLives,
      invulnerable: 0,
      shield: 0,
      slowTimer: 0,
      combo: 0,
      comboTimer: 0,
      corn: 0,
      runCycle: 0,
    },
    farmer: createFarmer(options.gap ?? FARMER.startGap),
    obstacles: [],
    pickups: [],
    pops: [],
    events: [],
    shake: 0,
    mudSlow: false,
    nextSpawnAt: 18,
    banner: null,
    bannerTimer: 0,
    endTimer: 0,
  };
}

/** A stage banner shown when a stage starts ("STAGE 2 — THE BARN"). */
function setBanner(world, text, sub) {
  world.banner = { text, sub };
  world.bannerTimer = 2.4;
}

function spawnPattern(world) {
  const stage = world.stageIndex;
  const pattern = pickPattern(world.rng, stage);
  const baseX = VIEW.width + 60 + world.rng() * 120;
  let cursor = baseX;
  for (const piece of pattern) {
    if (piece.type === 'cornArc') {
      const n = 4 + Math.floor(world.rng() * 3);
      for (let i = 0; i < n; i++) {
        world.pickups.push({
          type: 'corn',
          x: cursor + i * 46,
          y: VIEW.groundY - 70 - Math.sin((i / Math.max(n - 1, 1)) * Math.PI) * 55,
          r: COLLECTIBLES.cornRadius,
          taken: false,
          bob: world.rng() * Math.PI * 2,
        });
      }
      cursor += n * 46 + 90;
      continue;
    }
    if (piece.type === 'feather' || piece.type === 'pie') {
      world.pickups.push({
        type: piece.type,
        x: cursor,
        y: VIEW.groundY - 150,
        r: piece.type === 'feather' ? COLLECTIBLES.featherRadius : COLLECTIBLES.pieRadius,
        taken: false,
        bob: 0,
      });
      cursor += 140;
      continue;
    }
    const def = OBSTACLES[piece.type];
    const obstacle = {
      type: piece.type,
      x: cursor,
      w: def.width,
      h: def.height,
      state: piece.type === 'firejet' ? 'idle' : 'live',
      timer: piece.type === 'firejet' ? 0.4 + world.rng() * 0.8 : 0,
      vy: 0,
      y: 0,
    };
    if (piece.type === 'knife') {
      // A knife drops from the sky onto a marked spot ahead of the turkey.
      obstacle.x = cursor;
      obstacle.y = -80;
      obstacle.vy = 0;
      obstacle.targetX = cursor;
    } else if (piece.type === 'beam') {
      obstacle.y = VIEW.groundY - OBSTACLES.beam.height - OBSTACLES.beam.clearance;
    } else {
      obstacle.y = VIEW.groundY - def.height;
    }
    world.obstacles.push(obstacle);
    cursor += def.width + 130 + world.rng() * 90;
  }
  world.nextSpawnAt = world.distanceM + spawnGapFor(world.rng, stage, world.stageDistanceM);
}

function turkeyBox(t) {
  const h = t.sliding ? PLAYER.slideHeight : PLAYER.height;
  const w = PLAYER.width * 0.72;
  return {
    x: t.x - w / 2,
    y: t.y + (PLAYER.height - h),
    w,
    h: h * 0.92,
  };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function addPop(world, x, y, text, color) {
  world.pops.push({ x, y, text, color: color ?? '#fff3d6', life: 1.1, max: 1.1 });
}

function hitTurkey(world, source) {
  const t = world.turkey;
  if (t.invulnerable > 0 || t.shield > 0 || world.status !== 'playing') return;
  t.lives -= 1;
  t.invulnerable = PLAYER.invulnerableTime;
  t.slowTimer = 0.8;
  world.farmer.gap = Math.max(FARMER.catchGap + 25, world.farmer.gap - 70);
  world.shake = 0.5;
  world.events.push('hit');
  addPop(world, t.x, t.y - 60, 'OUCH!', '#ff6b4a');
  if (t.lives <= 0) {
    world.status = 'caught';
    world.endTimer = 0;
    world.events.push('caught');
  }
}

/** One fixed step of the run. `input` is { left, right, jump, slide }. */
export function stepWorld(world, input, dt = STEP) {
  if (world.status !== 'playing') {
    world.time += dt;
    world.endTimer += dt;
    for (const pop of world.pops) pop.life -= dt;
    world.pops = world.pops.filter((p) => p.life > 0);
    return world;
  }
  world.time += dt;
  world.events.length = 0;
  const t = world.turkey;
  const stage = world.stageIndex;

  // --- pace: the run gets faster with distance, and slower in mud or after a hit.
  let speed = stageSpeed(stage, world.stageDistanceM);
  if (world.mudSlow) speed *= OBSTACLES.mud.slowFactor;
  if (t.slowTimer > 0) {
    speed *= 0.6;
    t.slowTimer -= dt;
  }
  if (t.shield > 0) speed *= 1.12;
  world.speed = speed;
  world.distanceM += (speed * dt) / VIEW.pxPerMetre;
  world.stageDistanceM += (speed * dt) / VIEW.pxPerMetre;
  world.score = Math.floor(world.distanceM) + t.corn * SCORE.corn + world.stageIndex * SCORE.stageClear;

  // --- timers
  if (t.invulnerable > 0) t.invulnerable -= dt;
  if (t.shield > 0) t.shield -= dt;
  if (t.comboTimer > 0) {
    t.comboTimer -= dt;
    if (t.comboTimer <= 0) t.combo = 0;
  }
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 1.8);
  t.runCycle += (speed * dt) / 46;

  // --- turkey: run, jump (with coyote time and a jump buffer), slide.
  const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  t.x = Math.min(PLAYER.xMax, Math.max(PLAYER.xMin, t.x + move * PLAYER.moveSpeed * dt));
  if (input.jump) t.buffer = PLAYER.jumpBuffer;
  else if (t.buffer > 0) t.buffer -= dt;
  if (t.grounded) t.coyote = PLAYER.coyoteTime;
  else if (t.coyote > 0) t.coyote -= dt;
  if (t.buffer > 0 && t.coyote > 0) {
    t.vy = PLAYER.jumpVelocity;
    t.grounded = false;
    t.buffer = 0;
    t.coyote = 0;
    t.sliding = false;
    world.events.push('jump');
  }
  const gravity = t.vy > 0 ? PLAYER.fallGravity : PLAYER.gravity;
  t.vy += gravity * dt;
  t.y += t.vy * dt;
  if (t.y >= VIEW.groundY - PLAYER.height) {
    t.y = VIEW.groundY - PLAYER.height;
    t.vy = 0;
    t.grounded = true;
  } else {
    t.grounded = false;
  }
  t.sliding = Boolean(input.slide && t.grounded);

  // --- spawning
  if (world.distanceM >= world.nextSpawnAt) spawnPattern(world);

  // --- obstacles scroll, knives fall, fire jets cycle.
  const box = turkeyBox(t);
  world.mudSlow = false;
  for (const o of world.obstacles) {
    if (o.type === 'knife') {
      if (o.state === 'live') {
        o.vy += 2600 * dt;
        o.y += o.vy * dt;
        if (o.y >= VIEW.groundY - o.h) {
          o.y = VIEW.groundY - o.h;
          o.state = 'stuck';
          o.timer = 1.4;
          world.events.push('knifeStick');
        }
      } else if (o.state === 'stuck') {
        o.timer -= dt;
        if (o.timer <= 0) o.state = 'gone';
      }
      o.x -= speed * dt;
    } else if (o.type === 'firejet') {
      o.timer -= dt;
      if (o.state === 'idle' && o.timer <= 0) {
        o.state = 'warn';
        o.timer = 0.7;
      } else if (o.state === 'warn' && o.timer <= 0) {
        o.state = 'erupt';
        o.timer = 0.9;
        world.events.push('sizzle');
      } else if (o.state === 'erupt' && o.timer <= 0) {
        o.state = 'idle';
        o.timer = 0.9 + world.rng() * 1.1;
      }
      o.x -= speed * dt;
    } else {
      o.x -= speed * dt;
    }
  }
  world.obstacles = world.obstacles.filter((o) => o.x + o.w > -80 && o.state !== 'gone');

  // --- pickups scroll and bob.
  for (const p of world.pickups) {
    p.x -= speed * dt;
    p.bob += dt * 3;
  }
  world.pickups = world.pickups.filter((p) => p.x > -40 && !p.taken);

  // --- collisions with obstacles.
  for (const o of world.obstacles) {
    if (o.type === 'mud') {
      if (overlap(box, { x: o.x, y: VIEW.groundY - 8, w: o.w, h: 14 }) && t.grounded) {
        world.mudSlow = true;
      }
      continue;
    }
    if (o.type === 'knife' && o.state === 'live' && o.y < VIEW.groundY - o.h - 30) continue;
    if (o.type === 'firejet') {
      if (o.state === 'erupt' && t.grounded && t.x + 20 > o.x && t.x - 20 < o.x + o.w) {
        hitTurkey(world, 'fire');
      }
      continue;
    }
    if (o.type === 'beam') {
      // A beam only hurts a turkey that is standing tall under it.
      if (!t.sliding && overlap(box, { x: o.x, y: o.y, w: o.w, h: o.h })) hitTurkey(world, 'beam');
      continue;
    }
    if (overlap(box, { x: o.x, y: o.y, w: o.w, h: o.h })) hitTurkey(world, o.type);
    if (world.status !== 'playing') break;
  }

  // --- collisions with pickups: circle against the turkey's body box, so a
  // kernel is caught on the run and at the top of a jump alike.
  for (const p of world.pickups) {
    if (p.taken) continue;
    const cy = p.y + Math.sin(p.bob) * 3;
    const nearestX = Math.max(box.x, Math.min(p.x, box.x + box.w));
    const nearestY = Math.max(box.y, Math.min(cy, box.y + box.h));
    const dx = p.x - nearestX;
    const dy = cy - nearestY;
    if (dx * dx + dy * dy < (p.r + 8) * (p.r + 8)) {
      p.taken = true;
      if (p.type === 'corn') {
        t.corn += 1;
        t.combo = Math.min(SCORE.comboMax, t.combo + 1);
        t.comboTimer = SCORE.comboWindow;
        world.score += SCORE.corn * t.combo;
        world.events.push('corn');
        if (t.combo >= 3) addPop(world, p.x, p.y - 24, `COMBO x${t.combo}!`, '#ffcf4d');
      } else if (p.type === 'feather') {
        t.shield = PLAYER.shieldTime;
        world.score += SCORE.feather;
        world.events.push('feather');
        addPop(world, t.x, t.y - 70, 'GOLDEN FEATHER!', '#ffcf4d');
      } else if (p.type === 'pie') {
        t.lives = Math.min(PLAYER.maxLives, t.lives + 1);
        world.score += SCORE.pie;
        world.events.push('pie');
        addPop(world, t.x, t.y - 70, '+1 LIFE!', '#ff9ecf');
      }
    }
  }

  // --- the farmer closes in, or loses the trail.
  stepFarmer(world, dt, speed);
  if (world.farmer.gap <= FARMER.catchGap) {
    world.status = 'caught';
    world.endTimer = 0;
    world.events.push('caught');
    addPop(world, t.x - 40, t.y - 80, 'GOTCHA!', '#ff6b4a');
  }

  // --- pops fade.
  for (const pop of world.pops) pop.life -= dt;
  world.pops = world.pops.filter((p) => p.life > 0);

  // --- stage ends: a banner, a bonus, and on the last stage, freedom.
  if (world.stageDistanceM >= STAGE_LENGTHS[stage]) {
    if (stage >= 2) {
      world.status = 'escaped';
      world.endTimer = 0;
      world.score += SCORE.stageClear;
      world.events.push('escaped');
    } else {
      world.stageIndex = stage + 1;
      world.stageDistanceM = 0;
      world.score += SCORE.stageClear;
      world.events.push('stage');
      const next = STAGES[world.stageIndex];
      setBanner(world, `STAGE ${world.stageIndex + 1} — ${next.name}`, next.tip);
    }
  }
  return world;
}

/**
 * The autopilot: the simple brain that plays the screenshot scenes and the
 * smoke test. It jumps what must be jumped, slides under beams, sidesteps
 * falling knives and drifts towards the nearest corn.
 */
export function autopilot(world) {
  const t = world.turkey;
  const input = { left: false, right: false, jump: false, slide: false };
  let nearestCorn = null;
  for (const p of world.pickups) {
    if (p.type === 'corn' && !p.taken && p.x > t.x - 30 && p.x < t.x + 420) {
      if (!nearestCorn || p.x < nearestCorn.x) nearestCorn = p;
    }
  }
  if (nearestCorn) {
    if (nearestCorn.x > t.x + 24) input.right = true;
    else if (nearestCorn.x < t.x - 24) input.left = true;
  }
  let threat = null;
  for (const o of world.obstacles) {
    if (o.x < t.x - 40 || o.x > t.x + 300) continue;
    if (o.type === 'mud' || o.type === 'firejet') continue;
    if (o.type === 'knife' && o.state === 'live') {
      if (Math.abs(o.targetX - t.x) < 70 && o.y > VIEW.groundY - 420) {
        threat = { type: 'knife', x: o.targetX };
      }
      continue;
    }
    if (!threat || o.x < threat.x) threat = o;
  }
  if (threat) {
    if (threat.type === 'beam') {
      if (threat.x - t.x < 150) input.slide = true;
    } else if (threat.type === 'knife') {
      if (threat.x > t.x) input.left = true;
      else input.right = true;
    } else {
      // Jump so the whole crossing happens mid-air: the feet clear a fence
      // from about 0.09s to 0.65s after take-off, so start the jump when the
      // obstacle is roughly a third of a second of travel away. A wide hay
      // bale needs an earlier start than a narrow fence. The jump buffer
      // fires it on landing, so it works mid-air too.
      const trigger = world.speed * 0.365 - (threat.type === 'hay' ? 45 : 13);
      if (threat.x - t.x < trigger) input.jump = true;
    }
  }
  // Fire jets: never stand on a grate that is about to blow.
  for (const o of world.obstacles) {
    if (o.type !== 'firejet') continue;
    if ((o.state === 'warn' || o.state === 'erupt') && t.x + 30 > o.x && t.x - 30 < o.x + o.w && t.grounded) {
      input.jump = true;
    }
  }
  return input;
}

/** Step a world forward with the autopilot for `steps` fixed steps. */
export function runAutopilot(world, steps) {
  for (let i = 0; i < steps; i++) stepWorld(world, autopilot(world));
  return world;
}
