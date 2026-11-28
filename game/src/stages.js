// Gobble Run — the three stages and how the run gets harder.
// Stage 1 is the farmyard (fences, hay, mud), stage 2 is the barn (beams to
// slide under, falling carving knives), stage 3 is the kitchen (the oven's
// fire jets, knives everywhere, no mercy). Speed and spawn pressure rise
// inside every stage as well as across them.

import { STAGE_LENGTHS } from './config.js';

export const STAGES = [
  {
    name: 'THE FARMYARD',
    subtitle: 'Thanksgiving morning — run, Gobbles, run!',
    tip: 'Jump the fences. Corn is worth the detour.',
    baseSpeed: 250,
    ramp: 0.16,
    sky: ['#f7c873', '#f2a65a'],
    weights: { fence: 5, hay: 4, mud: 3, cornArc: 6, feather: 1, pie: 0 },
    gapMin: 20,
    gapMax: 30,
  },
  {
    name: 'THE BARN',
    subtitle: 'Duck the beams. Mind the knives.',
    tip: 'Slide under the beams — and watch the sky for knives.',
    baseSpeed: 295,
    ramp: 0.18,
    sky: ['#e98a4b', '#c65f3c'],
    weights: { fence: 4, hay: 4, mud: 3, beam: 4, knife: 3, cornArc: 5, feather: 1, pie: 1 },
    gapMin: 17,
    gapMax: 26,
  },
  {
    name: 'THE KITCHEN',
    subtitle: 'The oven is lit. The gate is just ahead.',
    tip: 'Never stand on a fire jet when it blows. The gate is close.',
    baseSpeed: 335,
    ramp: 0.2,
    sky: ['#f6d49a', '#e8a56b'],
    weights: { fence: 3, hay: 3, mud: 2, beam: 3, knife: 5, firejet: 4, cornArc: 5, feather: 1, pie: 1 },
    gapMin: 14,
    gapMax: 22,
  },
];

/** Scroll speed in px/s for a stage at a given distance into it. */
export function stageSpeed(stageIndex, distanceIntoStage) {
  const stage = STAGES[stageIndex] ?? STAGES[0];
  return stage.baseSpeed + distanceIntoStage * stage.ramp;
}

/** How many metres until the next spawn pattern, shrinking as a stage wears on. */
export function spawnGapFor(rng, stageIndex, distanceIntoStage) {
  const stage = STAGES[stageIndex] ?? STAGES[0];
  const length = STAGE_LENGTHS[stageIndex] ?? STAGE_LENGTHS[0];
  const progress = Math.min(1, distanceIntoStage / length);
  const gap = stage.gapMax - (stage.gapMax - stage.gapMin) * progress;
  return gap * (0.85 + rng() * 0.3);
}

function weightedPick(rng, weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [type, w] of entries) {
    roll -= w;
    if (roll <= 0) return type;
  }
  return entries[entries.length - 1][0];
}

/**
 * One spawn pattern: one or two hazards, sometimes with corn or a rare
 * treat tucked between them. A pattern never asks for two jumps closer
 * together than a turkey can make.
 */
export function pickPattern(rng, stageIndex) {
  const stage = STAGES[stageIndex] ?? STAGES[0];
  const pieces = [];
  const first = weightedPick(rng, stage.weights);
  pieces.push({ type: first });
  if (first === 'cornArc' && rng() < 0.45) {
    pieces.push({ type: weightedPick(rng, { fence: 3, hay: 3, mud: 2, beam: stageIndex > 0 ? 2 : 0 }) });
  } else if (rng() < 0.3) {
    pieces.push({ type: 'cornArc' });
  }
  if (stageIndex >= 1 && rng() < 0.08) pieces.push({ type: 'pie' });
  else if (rng() < 0.06) pieces.push({ type: 'feather' });
  return pieces;
}

/** The stage a distance belongs to, for the screenshot scenes. */
export function stageAt(distanceM) {
  let total = 0;
  for (let i = 0; i < STAGE_LENGTHS.length; i++) {
    total += STAGE_LENGTHS[i];
    if (distanceM < total) return i;
  }
  return STAGE_LENGTHS.length - 1;
}
