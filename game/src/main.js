// Gobble Run — the game loop and the screen state machine.
// ?seed=N fixes the run's randomness. ?shot=title|play|kitchen|escaped (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { createWorld, stepWorld, autopilot } from './world.js';
import { stageShot } from './shots.js';
import { createInput, bindInput, readGameInput, takePressed, clickedIn, endFrameInput, ACTION } from './input.js';
import { createAudio, playSound, startMusic, stopMusic, setMuted } from './audio.js';
import { render, fitCanvas } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');

const BEST_KEY = 'gobble-run-best';
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? 0) || 0;
} catch {
  best = 0;
}

function saveBest(score) {
  if (score <= best) return;
  best = score;
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Private mode or a blocked store: the run still counts.
  }
}

function announce(text) {
  const status = document.getElementById('status');
  if (status) status.textContent = text;
}

if (shot) {
  runShot(shot);
} else {
  startGame();
}

function runShot(name) {
  fitCanvas(canvas);
  const { world, screen } = stageShot(name, seed);
  render(ctx, screen, world, best, false);
  render(ctx, screen, world, best, false);
  window.__shotReady = true;
}

function startGame() {
  fitCanvas(canvas);
  window.addEventListener('resize', () => fitCanvas(canvas));
  const input = createInput();
  bindInput(input, canvas);
  const audio = createAudio();
  let world = createWorld(seed);
  let screen = 'title';
  let buttons = {};
  let last = performance.now();

  function startRun() {
    world = createWorld(seed + Math.floor(Math.random() * 100000));
    screen = 'playing';
    announce('Gobbles is running! Jump the fences, dodge the knives.');
    startMusic(audio);
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const pressed = takePressed(input);

    if ((pressed & ACTION.mute) !== 0) {
      setMuted(audio, !audio.muted);
      if (!audio.muted && screen === 'playing') startMusic(audio);
    }

    if (screen === 'title') {
      // The title screen runs a demo bird on autopilot behind the menu; if
      // the demo ever ends, start a fresh one so the title never freezes.
      stepWorld(world, autopilot(world), dt);
      if (world.status !== 'playing') world = createWorld(seed);
      if ((pressed & ACTION.start) !== 0 || (pressed & ACTION.jump) !== 0 || clickedIn(input, buttons.start)) {
        startRun();
      }
    } else if (screen === 'playing') {
      if ((pressed & ACTION.pause) !== 0) {
        screen = 'paused';
        announce('Paused. Press P to keep running.');
      } else {
        const gameInput = readGameInput(input);
        const before = world.events.length;
        stepWorld(world, gameInput, dt);
        for (const event of world.events) playSound(audio, event);
        if (world.status === 'caught') {
          screen = 'caught';
          stopMusic(audio);
          saveBest(world.score);
          announce(`Caught! Final score ${world.score}. Press R to run again.`);
        } else if (world.status === 'escaped') {
          screen = 'escaped';
          stopMusic(audio);
          saveBest(world.score);
          announce(`Escaped! Final score ${world.score}. Press R to run again.`);
        }
        void before;
      }
    } else if (screen === 'paused') {
      if ((pressed & ACTION.pause) !== 0 || clickedIn(input, buttons.resume)) {
        screen = 'playing';
        announce('Running again!');
      }
    } else if (screen === 'caught' || screen === 'escaped') {
      if ((pressed & ACTION.restart) !== 0 || (pressed & ACTION.jump) !== 0 || clickedIn(input, buttons.again)) {
        startRun();
      }
    }

    buttons = render(ctx, screen, world, best, audio.muted);
    endFrameInput(input);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
