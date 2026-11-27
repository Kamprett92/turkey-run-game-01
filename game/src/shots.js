// shots.js — deterministic scenes for screenshots. A ?shot= URL renders
// one fixed, polished moment with no input and no randomness, so the
// same screenshot comes out every time. Real play never uses these.
import { LANES } from './config.js';

// A fixed tableau for each shot. Positions are hand-placed so every
// screenshot reads at a glance, even shrunk to a contact sheet.
export function applyShot(game, shot) {
  const world = game.world;
  world.obstacles = [];
  world.pickups = [];
  world.particles = [];
  world.leaves = [
    { x: 200, y: 90, vx: -30, vy: 26, life: 12, maxLife: 12, size: 9, color: '#e07b39', spin: 0.7 },
    { x: 760, y: 60, vx: -34, vy: 30, life: 12, maxLife: 12, size: 8, color: '#c94f38', spin: 2.1 },
    { x: 1080, y: 150, vx: -28, vy: 24, life: 12, maxLife: 12, size: 10, color: '#e8b23f', spin: 4.0 },
  ];
  world.hayBales = [{ x: 980, lane: 2, wobble: 2 }];
  world.shake = 0;
  game.time = 1.2; // frozen clock: flames, clouds and glints never move
  game.scroll = 640;

  if (shot === 'title') {
    game.state = 'title';
    game.score = 0;
    game.distanceM = 0;
    game.hearts = 3;
    game.shield = false;
    game.turkey.lane = 1;
    game.turkey.laneY = LANES[1].y;
    game.farmer.gap = 150;
    world.pickups.push(
      { kind: 'corn', lane: 2, x: 900, y: LANES[2].y - 42, bob: 0, taken: false },
      { kind: 'corn', lane: 2, x: 952, y: LANES[2].y - 42, bob: 0.5, taken: false },
    );
    return;
  }

  if (shot === 'play') {
    game.state = 'play';
    game.score = 1250;
    game.distanceM = 342;
    game.hearts = 3;
    game.shield = true;
    game.cornEaten = 42;
    // Turkey mid-jump over the middle lane, wings out.
    game.turkey.lane = 1;
    game.turkey.laneY = LANES[1].y;
    game.turkey.jumpOffset = -62;
    game.turkey.airborne = true;
    game.turkey.runPhase = 2.4;
    game.farmer.gap = 108;
    game.farmer.lane = 1;
    game.farmer.laneY = LANES[1].y;
    // The oven ahead in the turkey's lane, a thrown knife screaming in
    // from the right, a falling knife telegraphed above the back lane,
    // and corn waiting in the front lane.
    world.obstacles.push(
      { kind: 'oven', lane: 1, x: 830, y: 0, vy: 0, state: 'idle', t: 0 },
      { kind: 'knifeThrow', lane: 1, x: 640, y: LANES[1].y - 50, vy: 0, state: 'flying', t: 0 },
      { kind: 'knifeFall', lane: 0, x: 1050, y: -80, vy: 0, state: 'telegraph', t: 0.3 },
    );
    world.pickups.push(
      { kind: 'corn', lane: 2, x: 700, y: LANES[2].y - 42, bob: 0, taken: false },
      { kind: 'corn', lane: 2, x: 754, y: LANES[2].y - 42, bob: 0.5, taken: false },
      { kind: 'corn', lane: 2, x: 808, y: LANES[2].y - 42, bob: 1.0, taken: false },
      { kind: 'feather', lane: 0, x: 560, y: LANES[0].y - 130, bob: 0.2, taken: false },
    );
    return;
  }

  if (shot === 'caught') {
    game.state = 'caught';
    game.score = 1180;
    game.distanceM = 512;
    game.hearts = 0;
    game.shield = false;
    game.cornEaten = 37;
    game.turkey.lane = 1;
    game.turkey.laneY = LANES[1].y;
    game.turkey.hitFlash = 0.8;
    game.farmer.gap = 46;
    game.farmer.lane = 1;
    game.farmer.laneY = LANES[1].y;
    game.farmer.lunge = 0.4;
    world.obstacles.push({ kind: 'oven', lane: 2, x: 1050, y: 0, vy: 0, state: 'idle', t: 0 });
    world.particles.push(
      { x: 350, y: 540, vx: -60, vy: -120, life: 0.7, maxLife: 0.9, size: 6, color: '#8a5a33', kind: 'feather' },
      { x: 360, y: 530, vx: 70, vy: -140, life: 0.6, maxLife: 0.9, size: 5, color: '#e8b23f', kind: 'feather' },
      { x: 340, y: 550, vx: -20, vy: -90, life: 0.8, maxLife: 0.9, size: 6, color: '#ffffff', kind: 'feather' },
    );
    return;
  }

  if (shot === 'escaped') {
    game.state = 'escaped';
    game.score = 2340;
    game.distanceM = 800;
    game.hearts = 2;
    game.shield = false;
    game.cornEaten = 61;
    game.turkey.lane = 1;
    game.turkey.laneY = LANES[1].y;
    game.turkey.runPhase = 1.1;
    game.farmer.gap = 230;
    game.farmer.lane = 1;
    game.farmer.laneY = LANES[1].y;
    // Confetti and a little forest gate the turkey just ran through.
    for (let i = 0; i < 14; i++) {
      world.particles.push({
        x: 180 + (i * 67) % 900,
        y: 90 + (i * 53) % 260,
        vx: -20 + (i % 5) * 10,
        vy: 20,
        life: 0.9, maxLife: 0.9,
        size: 5,
        color: ['#e8b23f', '#e07b39', '#8be28b', '#ffffff'][i % 4],
        kind: 'spark',
      });
    }
    world.pickups.push(
      { kind: 'corn', lane: 0, x: 880, y: LANES[0].y - 42, bob: 0, taken: false },
      { kind: 'corn', lane: 2, x: 940, y: LANES[2].y - 42, bob: 0.4, taken: false },
    );
    return;
  }
}
