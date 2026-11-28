// Gobble Run: the great Thanksgiving escape — tuning constants.
// One place for every number the game balances on, so the model, the
// renderer and the screenshots all agree on what "fast" and "far" mean.

export const VIEW = {
  width: 1280,
  height: 720,
  groundY: 620,
  // One metre of the run is this many pixels of scrolling world.
  pxPerMetre: 50,
};

export const PLAYER = {
  xMin: 60,
  xMax: 760,
  startX: 300,
  width: 64,
  height: 72,
  slideHeight: 38,
  // Horizontal jog speed, pixels per second.
  moveSpeed: 340,
  // Jump: up fast, fall faster; tuned so a fence clears with room to spare.
  jumpVelocity: -820,
  gravity: 2200,
  fallGravity: 2400,
  // Forgiving jumps: a jump pressed just before leaving a ledge still works,
  // and a jump pressed just before landing fires on landing.
  coyoteTime: 0.12,
  jumpBuffer: 0.12,
  maxLives: 5,
  startLives: 3,
  // Mercy time after a hit, in seconds, during which nothing can hurt the bird.
  invulnerableTime: 1.6,
  shieldTime: 6,
};

export const FARMER = {
  startGap: 260,
  // Caught when the gap (pixels between farmer and turkey) falls to this.
  catchGap: 55,
  // The gap the farmer's legs settle towards when the turkey runs clean.
  settleGap: 250,
  // How hard the farmer's pace corrects towards the settled gap.
  chaseGain: 0.55,
  lungeGap: 130,
  lungeBoost: 90,
  lungeTime: 0.9,
  lungeCooldown: 3.5,
  // Picking a golden feather makes the farmer lose the trail for a while.
  searchTime: 2.5,
  searchSpeed: 0.45,
};

export const STAGE_LENGTHS = [600, 700, 800];

export const SCORE = {
  corn: 10,
  stageClear: 500,
  feather: 25,
  pie: 50,
  // Consecutive corn inside the combo window raises the corn multiplier.
  comboWindow: 2.5,
  comboMax: 5,
};

export const OBSTACLES = {
  fence: { width: 26, height: 64, kind: 'jump' },
  hay: { width: 72, height: 54, kind: 'jump' },
  mud: { width: 130, height: 12, kind: 'slow', slowFactor: 0.55 },
  beam: { width: 46, height: 46, kind: 'slide', clearance: 40 },
  knife: { width: 18, height: 64, kind: 'fall' },
  firejet: { width: 90, height: 110, kind: 'fire' },
};

export const COLLECTIBLES = {
  cornRadius: 11,
  featherRadius: 14,
  pieRadius: 16,
};

export const PALETTE = {
  skyTop: '#f7c873',
  skyBottom: '#f2a65a',
  duskTop: '#e98a4b',
  duskBottom: '#c65f3c',
  kitchenTop: '#f6d49a',
  kitchenBottom: '#e8a56b',
  ground: '#8a5a2b',
  groundDark: '#6e451f',
  grass: '#c98a3a',
  leaf: ['#d94f2b', '#e8a13a', '#c97b2d', '#b8452a'],
  turkeyBody: '#8a5a2b',
  turkeyWing: '#6e451f',
  turkeyHead: '#e8b98a',
  turkeyBeak: '#e8912d',
  turkeyWattle: '#d94f2b',
  farmerShirt: '#4a7a3a',
  farmerOveralls: '#3a5a8a',
  farmerHat: '#d9a441',
  ovenBody: '#5a5a66',
  ovenFire: '#ff7a1a',
  hudBg: 'rgba(40, 20, 8, 0.55)',
  hudText: '#fff3d6',
  accent: '#ffcf4d',
};
