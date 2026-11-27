// world.js — the farmyard itself: what scrolls past, what spawns, what
// hurts, what feeds. Owns obstacles (ovens, knives), pickups (corn,
// feather shields), particles, and every collision test.
import { LANES, DIFFICULTY, GOAL_DISTANCE_M, CORN_POINTS, PALETTE, clamp } from './config.js';
import { turkeyHitbox } from './turkey.js';

export function createWorld() {
  return {
    obstacles: [], // {kind, lane, x, y, vy, state, t}
    pickups: [], // {kind, lane, x, y, bob, taken}
    particles: [], // {x, y, vx, vy, life, maxLife, size, color, kind}
    leaves: [], // drifting autumn leaves in the sky
    hayBales: [], // background props the turkey can duck behind
    spawnTimer: 0.8,
    nextFeatherAtM: 200,
    shake: 0, // screen shake seconds left after a hit
  };
}

function progress(distanceM) {
  return clamp(distanceM / GOAL_DISTANCE_M, 0, 1);
}

function randomLane(rand) {
  return Math.floor(rand() * LANES.length);
}

function otherLane(lane, rand) {
  const choices = [0, 1, 2].filter((l) => l !== lane);
  return choices[Math.floor(rand() * choices.length)];
}

// ---- spawning -----------------------------------------------------------

// One spawn pattern per tick. Every pattern leaves at least one safe lane
// or a dodgeable move, so the run is always fair.
function spawnPattern(world, distanceM, rand) {
  const roll = rand();
  const lane = randomLane(rand);
  if (roll < 0.22) {
    // A lone oven, with corn arcing over it: jump and eat.
    world.obstacles.push({ kind: 'oven', lane, x: 1360, y: 0, vy: 0, state: 'idle', t: 0 });
    for (let i = -1; i <= 1; i++) {
      world.pickups.push({ kind: 'corn', lane, x: 1360 + i * 56, y: LANES[lane].y - 104, bob: i * 0.7, taken: false });
    }
  } else if (roll < 0.42) {
    // Two ovens, one lane stays open.
    const lane2 = otherLane(lane, rand);
    world.obstacles.push({ kind: 'oven', lane, x: 1360, y: 0, vy: 0, state: 'idle', t: 0 });
    world.obstacles.push({ kind: 'oven', lane: lane2, x: 1420, y: 0, vy: 0, state: 'idle', t: 0 });
  } else if (roll < 0.58 && distanceM > DIFFICULTY.fallingKnifeFromM) {
    // A falling knife telegraphs its lane, then drops. Corn waits elsewhere.
    world.obstacles.push({ kind: 'knifeFall', lane, x: 1360, y: -80, vy: 0, state: 'telegraph', t: 0.55 });
    const safe = otherLane(lane, rand);
    for (let i = 0; i < 3; i++) {
      world.pickups.push({ kind: 'corn', lane: safe, x: 1360 + i * 52, y: LANES[safe].y - 42, bob: i * 0.9, taken: false });
    }
  } else if (roll < 0.74 && distanceM > DIFFICULTY.knifeThrowFromM) {
    // A thrown knife screams across at head height: duck under it.
    world.obstacles.push({ kind: 'knifeThrow', lane, x: 1360, y: LANES[lane].y - 50, vy: 0, state: 'flying', t: 0 });
    const safe = otherLane(lane, rand);
    world.pickups.push({ kind: 'corn', lane: safe, x: 1400, y: LANES[safe].y - 42, bob: 0, taken: false });
    world.pickups.push({ kind: 'corn', lane: safe, x: 1452, y: LANES[safe].y - 42, bob: 0.5, taken: false });
  } else {
    // A friendly row of corn down one lane.
    for (let i = 0; i < 4; i++) {
      world.pickups.push({ kind: 'corn', lane, x: 1360 + i * 54, y: LANES[lane].y - 42, bob: i * 0.6, taken: false });
    }
  }

  // A feather shield shows up on schedule, floating high enough to jump for.
  if (distanceM >= world.nextFeatherAtM) {
    const featherLane = randomLane(rand);
    world.pickups.push({ kind: 'feather', lane: featherLane, x: 1420, y: LANES[featherLane].y - 130, bob: 0, taken: false });
    world.nextFeatherAtM += DIFFICULTY.featherEveryM;
  }
}

// ---- particles ----------------------------------------------------------

export function burstFeathers(world, x, y, n) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 260,
      vy: -60 - Math.random() * 160,
      life: 0.9, maxLife: 0.9,
      size: 4 + Math.random() * 5,
      color: ['#8a5a33', '#e8b23f', '#ffffff'][i % 3],
      kind: 'feather',
    });
  }
}

export function burstSparkle(world, x, y, color) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    world.particles.push({
      x, y,
      vx: Math.cos(a) * 90, vy: Math.sin(a) * 90,
      life: 0.45, maxLife: 0.45,
      size: 3, color, kind: 'spark',
    });
  }
}

export function puffDust(world, x, y) {
  world.particles.push({
    x: x + (Math.random() - 0.5) * 10, y,
    vx: -40 - Math.random() * 30, vy: -14 - Math.random() * 20,
    life: 0.5, maxLife: 0.5, size: 5 + Math.random() * 4,
    color: 'rgba(190,160,120,0.55)', kind: 'dust',
  });
}

// ---- update -------------------------------------------------------------

export function updateWorld(world, dt, speed, distanceM, turkey, running) {
  const rand = Math.random;

  // Spawn rhythm quickens as the forest gets closer.
  if (running) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnPattern(world, distanceM, rand);
      const gap = DIFFICULTY.spawnGapStart + (DIFFICULTY.spawnGapEnd - DIFFICULTY.spawnGapStart) * progress(distanceM);
      world.spawnTimer = gap * (0.85 + rand() * 0.3);
    }
  }

  // Obstacles scroll left with the world.
  for (const ob of world.obstacles) {
    ob.x -= speed * dt;
    ob.t += dt;
    if (ob.kind === 'knifeFall') {
      if (ob.state === 'telegraph' && ob.t >= 0.55) {
        ob.state = 'falling';
        ob.vy = 0;
      } else if (ob.state === 'falling') {
        ob.vy += 5200 * dt;
        ob.y += ob.vy * dt;
        const groundY = LANES[ob.lane].y;
        if (ob.y >= groundY - 8) {
          ob.y = groundY - 8;
          ob.state = 'landed';
          ob.t = 0;
          burstSparkle(world, ob.x, groundY - 10, '#dfe6ea');
        }
      } else if (ob.state === 'landed' && ob.t > 0.9) {
        ob.state = 'gone';
      }
    }
    if (ob.kind === 'knifeThrow') {
      ob.x -= speed * 0.85 * dt; // thrown knives outrun the scroll
    }
  }
  world.obstacles = world.obstacles.filter((o) => o.x > -140 && o.state !== 'gone');

  // Pickups scroll and bob.
  for (const p of world.pickups) {
    p.x -= speed * dt;
    p.bob += dt * 5;
  }
  world.pickups = world.pickups.filter((p) => p.x > -80 && !p.taken);

  // Particles drift and fade.
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += pt.kind === 'feather' ? 320 * dt : 60 * dt;
    pt.vx *= 1 - 1.6 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  // Leaves fall gently across the whole sky.
  if (world.leaves.length < 14 && rand() < dt * 6) {
    world.leaves.push({
      x: 1300, y: -10 + rand() * 120,
      vx: -30 - rand() * 40, vy: 24 + rand() * 30,
      life: 12, maxLife: 12,
      size: 7 + rand() * 6,
      color: [PALETTE.leafOrange, PALETTE.leafRed, PALETTE.leafGold][Math.floor(rand() * 3)],
      spin: rand() * Math.PI * 2,
    });
  }
  for (const leaf of world.leaves) {
    leaf.x += leaf.vx * dt;
    leaf.y += leaf.vy * dt + Math.sin(leaf.life * 3 + leaf.spin) * 12 * dt;
    leaf.spin += dt * 2;
    leaf.life -= dt;
  }
  world.leaves = world.leaves.filter((l) => l.life > 0 && l.x > -40);

  // Hay bales drift by as scenery the turkey can duck behind.
  if (world.hayBales.length < 5 && rand() < dt * 0.5) {
    world.hayBales.push({ x: 1350, lane: Math.floor(rand() * 3), wobble: rand() * 6 });
  }
  for (const bale of world.hayBales) bale.x -= speed * 0.92 * dt;
  world.hayBales = world.hayBales.filter((b) => b.x > -120);

  if (world.shake > 0) world.shake -= dt;
}

// ---- collisions ---------------------------------------------------------

// Tests the turkey against everything dangerous and delicious.
// Returns a list of events: {type:'hit', obstacle} | {type:'corn'} |
// {type:'feather'}. Hits are skipped while the turkey flashes invulnerable.
export function checkCollisions(world, turkey) {
  const events = [];
  const box = turkeyHitbox(turkey);
  const boxCx = box.x + box.width / 2;

  if (turkey.hitFlash <= 0) {
    for (const ob of world.obstacles) {
      if (ob.state === 'telegraph' || ob.state === 'gone') continue;
      // Lanes are the truth: the turkey is in the lane it last chose,
      // even while its drawing is still sliding across. That is what
      // makes switching lanes a real dodge instead of a slow drift.
      if (ob.lane !== turkey.lane) continue;
      const laneY = LANES[ob.lane].y;
      if (ob.kind === 'oven') {
        // A hot oven fills its lane from the ground up. Jump over it.
        const overlapX = Math.abs(ob.x - boxCx) < 58;
        const lowEnough = box.y + box.height > laneY - 64;
        if (overlapX && lowEnough) events.push({ type: 'hit', obstacle: ob });
      } else if (ob.kind === 'knifeFall') {
        // A falling knife only hurts on the ground, in its lane.
        const overlapX = Math.abs(ob.x - boxCx) < 42;
        const onGround = turkey.jumpOffset > -26;
        if (overlapX && onGround && (ob.state === 'falling' || ob.state === 'landed')) {
          events.push({ type: 'hit', obstacle: ob });
        }
      } else if (ob.kind === 'knifeThrow') {
        // A thrown knife flies at head height: ducking slides under it.
        const overlapX = Math.abs(ob.x - boxCx) < 52;
        const knifeTop = ob.y - 6;
        const knifeBottom = ob.y + 6;
        const overlapsBody = knifeBottom > box.y && knifeTop < box.y + box.height;
        if (overlapX && overlapsBody) events.push({ type: 'hit', obstacle: ob });
      }
      if (events.some((e) => e.type === 'hit')) break; // one hit per frame
    }
  }

  for (const p of world.pickups) {
    if (p.taken) continue;
    const laneY = LANES[p.lane].y;
    const py = p.y + Math.sin(p.bob) * 5;
    const turkeyY = turkey.laneY + turkey.jumpOffset - 30;
    if (Math.abs(p.x - boxCx) < 46 && Math.abs(py - turkeyY) < 58) {
      p.taken = true;
      events.push({ type: p.kind === 'corn' ? 'corn' : 'feather', pickup: p });
      burstSparkle(world, p.x, py, p.kind === 'corn' ? PALETTE.cornYellow : '#ffffff');
    }
  }
  return events;
}

export { CORN_POINTS };
