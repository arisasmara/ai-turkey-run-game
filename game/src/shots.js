// Gobble Run — the screenshot scenes behind ?shot=title|play|kitchen|escaped.
// Each scene plays the real rules forward from a fresh world with the
// autopilot, so a screenshot is a frame of a real game, never a mock-up.
// The seed fixes the run, so the same URL always paints the same frame.

import { createWorld, runAutopilot, stepWorld } from './world.js';
import { VIEW, STAGE_LENGTHS, COLLECTIBLES } from './config.js';

export const SHOTS = {
  // Each scene names its own seed: the frame was picked by probing which
  // (seed, steps) puts the farmer, an obstacle and the corn in one frame.
  // The play scene runs in the barn (stage 1): the farmyard never drops
  // knives, and seed 15 at 2,970 steps (49.5 s) catches a carving knife
  // mid-fall in the air with the farmer, a hay bale and corn on screen.
  title: { steps: 0, stage: 0, seed: 1 },
  play: { steps: 2970, stage: 1, seed: 15 },
  kitchen: { steps: 60 * 20, stage: 2, seed: 1 },
  escaped: { steps: 0, stage: 2, seed: 1 },
};

/**
 * Build the world a shot needs. `seed` fixes the obstacles and pickups;
 * `name` picks the scene. Returns { world, screen } for the renderer.
 */
export function stageShot(name, seed = 1) {
  const shot = SHOTS[name] ?? SHOTS.play;
  const shotSeed = shot.seed ?? seed;
  if (name === 'title') {
    const world = createWorld(shotSeed, { stage: 0 });
    runAutopilot(world, 60 * 3);
    return { world, screen: 'title' };
  }
  if (name === 'escaped') {
    // Run the whole escape: farmyard, barn, kitchen, then the forest gate.
    const world = createWorld(shotSeed, { stage: 0 });
    runAutopilot(world, 60 * 60);
    if (world.status !== 'escaped') {
      // The autopilot is good but not perfect: place a fresh bird two
      // metres from the forest gate and let it run those home.
      const fresh = createWorld(shotSeed + 7, { stage: 2 });
      fresh.distanceM = STAGE_LENGTHS[0] + STAGE_LENGTHS[1] + STAGE_LENGTHS[2] - 2;
      fresh.stageDistanceM = STAGE_LENGTHS[2] - 2;
      fresh.turkey.lives = Math.max(fresh.turkey.lives, 1);
      fresh.farmer.gap = 300;
      // A last corn arc in the final two metres, so the bird earns its
      // corn on the way through the gate: three kernels just ahead of it,
      // low enough for a grounded turkey to catch through the real rules.
      const arcN = 3;
      for (let i = 0; i < arcN; i++) {
        fresh.pickups.push({
          type: 'corn',
          x: fresh.turkey.x + 30 + i * 30,
          y: VIEW.groundY - 70 - Math.sin((i / (arcN - 1)) * Math.PI) * 12,
          r: COLLECTIBLES.cornRadius,
          taken: false,
          bob: 0,
        });
      }
      runAutopilot(fresh, 60 * 4);
      return { world: fresh, screen: fresh.status === 'escaped' ? 'escaped' : 'playing' };
    }
    return { world, screen: 'escaped' };
  }
  if (name === 'play') {
    // The barn, where carving knives fall: the farmyard (stage 0) has no
    // knife in its spawn table, so a farmyard frame can never show one.
    // Drop the bird in with the farmer close behind it, as the kitchen
    // scene does, and let the autopilot run to the probed frame.
    const world = createWorld(shotSeed, { stage: 1, distanceM: 60, gap: 150 });
    world.stageDistanceM = 60;
    runAutopilot(world, shot.steps);
    return { world, screen: 'playing' };
  }
  if (name === 'kitchen') {
    // Drop the bird into the kitchen with the farmer close behind it.
    const world = createWorld(shotSeed, { stage: 2, distanceM: 60, gap: 150 });
    world.stageDistanceM = 60;
    runAutopilot(world, shot.steps);
    return { world, screen: 'playing' };
  }
  const world = createWorld(shotSeed, { stage: shot.stage });
  runAutopilot(world, shot.steps);
  return { world, screen: 'playing' };
}

/** The query string of a shot, for the README and the test script. */
export function shotQuery(name, seed = 1) {
  return `?shot=${name}&seed=${seed}`;
}

export { stepWorld };
