// Gobble Run — the farmer's chase. He is not a timer on a wall: he has
// moods. He chases, he loses the trail when the turkey vanishes behind a
// golden feather, and when he gets close he corners his prey with a lunge.
// The gap between farmer and turkey is the real health bar of the run.

import { FARMER } from './config.js';

export function createFarmer(gap = FARMER.startGap) {
  return {
    gap,
    state: 'chase',
    stateTimer: 0,
    lungeCooldown: 2,
    runCycle: 0,
    shout: null,
    shoutTimer: 0,
    fistShake: 0,
    lastLives: 3,
  };
}

const SHOUTS = [
  'HEY! GET BACK HERE!',
  'THAT BIRD IS DINNER!',
  'COME BACK, GOBBLES!',
  'NO ESCAPING THANKSGIVING!',
];

function pickShout(rng) {
  return SHOUTS[Math.floor(rng() * SHOUTS.length)];
}

/**
 * Move the farmer for one step. `turkeySpeed` is the scroll speed in px/s:
 * when the turkey is slowed by mud or a stumble, the farmer gains ground.
 * Returns nothing; it writes onto world.farmer and pushes sound events.
 */
export function stepFarmer(world, dt, turkeySpeed) {
  const f = world.farmer;
  const t = world.turkey;
  f.runCycle += (turkeySpeed * dt) / 40;
  if (f.shoutTimer > 0) {
    f.shoutTimer -= dt;
    if (f.shoutTimer <= 0) f.shout = null;
  }
  if (f.fistShake > 0) f.fistShake -= dt;
  if (f.lungeCooldown > 0) f.lungeCooldown -= dt;

  // He laughs when the turkey stumbles: a hit is his favourite moment.
  if (t.lives < f.lastLives) {
    f.shout = 'HA! GOT YOU!';
    f.shoutTimer = 1.6;
    f.fistShake = 1.6;
    world.events.push('shout');
  }
  f.lastLives = t.lives;

  // A golden feather blinds him: he stops, looks around, loses ground.
  if (t.shield > 0 && f.state !== 'search') {
    f.state = 'search';
    f.stateTimer = FARMER.searchTime;
    f.shout = 'WHERE DID IT GO?!';
    f.shoutTimer = 1.6;
    world.events.push('search');
  }

  if (f.state === 'search') {
    f.stateTimer -= dt;
    f.gap += turkeySpeed * FARMER.searchSpeed * dt;
    if (f.stateTimer <= 0) {
      f.state = 'chase';
      f.shout = pickShout(world.rng);
      f.shoutTimer = 1.8;
      world.events.push('shout');
    }
  } else {
    // Corner: close enough to smell dinner, he lunges.
    if (f.state === 'chase' && f.gap < FARMER.lungeGap && f.lungeCooldown <= 0) {
      f.state = 'corner';
      f.stateTimer = FARMER.lungeTime;
      f.shout = 'GOT YOU NOW!';
      f.shoutTimer = 1.2;
      f.fistShake = 1.2;
      world.events.push('shout');
      world.events.push('lunge');
    }
    if (f.state === 'corner') {
      f.stateTimer -= dt;
      f.gap -= FARMER.lungeBoost * dt;
      if (f.stateTimer <= 0) {
        f.state = 'chase';
        f.lungeCooldown = FARMER.lungeCooldown;
      }
    } else {
      // Chase: a spring that pulls the gap towards its settled distance.
      // When the farmer is far behind he runs faster than the turkey to
      // close in; when he is close he eases off, so the gap settles
      // instead of drifting to the edge of the screen or snapping shut.
      // Clamped, so a stumble costs ground but never ends the run on
      // the spot.
      const error = f.gap - FARMER.settleGap;
      let farmerSpeed = turkeySpeed + error * FARMER.chaseGain;
      farmerSpeed = Math.max(turkeySpeed * 0.75, Math.min(turkeySpeed * 1.35, farmerSpeed));
      f.gap += (turkeySpeed - farmerSpeed) * dt;
    }
  }

  // The gap never leaves the screen, whatever mood he is in.
  if (f.gap > 560) f.gap = 560;

  // He shouts when the turkey pulls away, and shakes his fist up close.
  if (f.gap > 380 && f.shoutTimer <= 0 && world.rng() < dt * 0.25) {
    f.shout = pickShout(world.rng);
    f.shoutTimer = 1.8;
    world.events.push('shout');
  }
  if (f.gap < FARMER.lungeGap) f.fistShake = Math.max(f.fistShake, 0.4);
}
