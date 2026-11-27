// main.js — the game loop and the state machine. Wires input, turkey,
// farmer, world, rendering and sound together; owns the title, play,
// paused, caught and escaped states and the ?shot= screenshot modes.
import { GOAL_DISTANCE_M, DIFFICULTY, CORN_POINTS } from './config.js';
import { createTurkey, moveTurkeyLane, turkeyJump, turkeyDuck, turkeyTakeHit, updateTurkey } from './turkey.js';
import { createFarmer, updateFarmer, farmerLunge, farmerHasCaught } from './farmer.js';
import { createWorld, updateWorld, checkCollisions, burstFeathers, puffDust } from './world.js';
import { createInput, bindInput, drainInput } from './input.js';
import { createAudio, unlockAudio, playJump, playFlap, playCorn, playFeather, playHit, playShieldBreak, playCaught, playEscaped, playClick } from './audio.js';
import { drawScene, drawTitleScreen, drawPausedScreen, drawCaughtScreen, drawEscapedScreen } from './render.js';
import { applyShot } from './shots.js';

function createGame() {
  return {
    state: 'title', // title | play | paused | caught | escaped
    time: 0,
    scroll: 0,
    distanceM: 0,
    score: 0,
    cornEaten: 0,
    hearts: 3,
    shield: false,
    speed: DIFFICULTY.baseSpeed,
    turkey: createTurkey(),
    farmer: createFarmer(),
    world: createWorld(),
    shotMode: null, // 'title' | 'play' | 'caught' | 'escaped' | null
  };
}

function resetRun(game) {
  game.turkey = createTurkey();
  game.farmer = createFarmer();
  game.world = createWorld();
  game.distanceM = 0;
  game.score = 0;
  game.cornEaten = 0;
  game.hearts = 3;
  game.shield = false;
  game.speed = DIFFICULTY.baseSpeed;
  game.state = 'play';
}

function currentSpeed(game) {
  return Math.min(
    DIFFICULTY.maxSpeed,
    DIFFICULTY.baseSpeed + game.distanceM * DIFFICULTY.speedPerMetre,
  );
}

// One hit lands on the turkey. A shield eats it; otherwise a heart goes
// and the farmer lunges closer. Three hearts gone means caught.
function resolveHit(game, obstacle) {
  const audio = game.audio;
  if (game.shield) {
    game.shield = false;
    playShieldBreak(audio);
    burstFeathers(game.world, 350, game.turkey.laneY - 40, 10);
    obstacle.state = 'gone';
    game.turkey.hitFlash = 0.9;
    return;
  }
  game.hearts -= 1;
  game.world.shake = 0.35;
  playHit(audio);
  burstFeathers(game.world, 350, game.turkey.laneY - 40, 14);
  turkeyTakeHit(game.turkey);
  farmerLunge(game.farmer);
  obstacle.state = 'gone';
  if (game.hearts <= 0) {
    endRun(game, 'caught');
  }
}

function endRun(game, outcome) {
  game.state = outcome;
  if (outcome === 'caught') playCaught(game.audio);
  else playEscaped(game.audio);
}

function handleActions(game, frame) {
  const audio = game.audio;
  for (const action of frame.actions) {
    if (game.state === 'title') {
      // Any click on the title screen starts the run; so does Space.
      if (action === 'jump' || action === 'confirm' || action === 'click') {
        playClick(audio);
        resetRun(game);
      }
      continue;
    }
    if (game.state === 'caught' || game.state === 'escaped') {
      // Any click restarts; so do R and Space.
      if (action === 'confirm' || action === 'jump' || action === 'click') {
        playClick(audio);
        resetRun(game);
      }
      continue;
    }
    if (action === 'pause') {
      game.state = game.state === 'play' ? 'paused' : game.state === 'paused' ? 'play' : game.state;
      continue;
    }
    if (game.state !== 'play') continue;
    if (action === 'up') {
      if (moveTurkeyLane(game.turkey, -1)) playJump(audio);
    } else if (action === 'down') {
      if (moveTurkeyLane(game.turkey, 1)) playJump(audio);
    } else if (action === 'jump') {
      const move = turkeyJump(game.turkey);
      if (move === 'jump') playJump(audio);
      else if (move === 'flap') playFlap(audio);
    } else if (action === 'click') {
      // Clicking the field hops; clicking is the mouse way to jump.
      const move = turkeyJump(game.turkey);
      if (move === 'jump') playJump(audio);
      else if (move === 'flap') playFlap(audio);
    }
  }
}

function updatePlay(game, dt) {
  game.speed = currentSpeed(game);
  game.distanceM += (game.speed * dt) / 38; // ~38 px on screen is a metre
  game.score = Math.floor(game.distanceM) + game.cornEaten * CORN_POINTS;
  game.scroll += game.speed * dt;

  turkeyDuck(game.turkey, game.input.duckHeld);
  updateTurkey(game.turkey, dt, true);
  updateFarmer(game.farmer, game.turkey, dt, game.input.duckHeld, game.speed);
  updateWorld(game.world, dt, game.speed, game.distanceM, game.turkey, true);

  // Dust puffs at the turkey's feet while it runs on the ground.
  if (!game.turkey.airborne && Math.random() < dt * 9) {
    puffDust(game.world, 330, game.turkey.laneY + 2);
  }

  for (const event of checkCollisions(game.world, game.turkey)) {
    if (event.type === 'hit') {
      resolveHit(game, event.obstacle);
      if (game.state !== 'play') return;
    } else if (event.type === 'corn') {
      game.cornEaten += 1;
      playCorn(game.audio);
    } else if (event.type === 'feather') {
      game.shield = true;
      playFeather(game.audio);
    }
  }

  if (farmerHasCaught(game.farmer)) {
    endRun(game, 'caught');
    return;
  }
  if (game.distanceM >= GOAL_DISTANCE_M) {
    endRun(game, 'escaped');
  }
}

function renderGame(ctx, game) {
  drawScene(ctx, game, game.time);
  if (game.state === 'title') drawTitleScreen(ctx, game.time);
  else if (game.state === 'paused') drawPausedScreen(ctx);
  else if (game.state === 'caught') drawCaughtScreen(ctx, game);
  else if (game.state === 'escaped') drawEscapedScreen(ctx, game);
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const game = createGame();
  game.audio = createAudio();
  game.input = createInput();
  bindInput(game.input, canvas, () => unlockAudio(game.audio));

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot === 'title' || shot === 'play' || shot === 'caught' || shot === 'escaped') {
    game.shotMode = shot;
    applyShot(game, shot);
  }

  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    if (game.shotMode) {
      // Frozen scene: render the same composed frame forever.
      renderGame(ctx, game);
      requestAnimationFrame(frame);
      return;
    }
    game.time += dt;
    const inputFrame = drainInput(game.input);
    handleActions(game, inputFrame);
    if (game.state === 'play') updatePlay(game, dt);
    renderGame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
