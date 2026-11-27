// turkey.js — the player: a turkey running for its life. Owns the lane,
// the jump/flap physics, ducking, getting hit, and drawing the bird.
import { LANES, PHYSICS, PALETTE, clamp } from './config.js';

// A fresh turkey at the start line: middle lane, on the ground, full run.
export function createTurkey() {
  return {
    lane: 1,
    laneY: LANES[1].y,
    jumpOffset: 0, // negative while airborne
    velocityY: 0,
    airborne: false,
    canDoubleFlap: false,
    ducking: false,
    runPhase: 0, // drives the leg animation
    hitFlash: 0, // seconds of invulnerability shimmer after a hit
    squish: 0, // landing squash, decays to 0
  };
}

export function turkeyScale(turkey) {
  return LANES[turkey.lane].scale;
}

// The turkey's body centre in screen space, after lane slide and jump.
export function turkeyPosition(turkey) {
  return { x: 350, y: turkey.laneY + turkey.jumpOffset };
}

// The hitbox the world tests against: small and fair, a little narrower
// than the drawing so near misses feel like near misses.
export function turkeyHitbox(turkey) {
  const scale = turkeyScale(turkey);
  const pos = turkeyPosition(turkey);
  const height = turkey.ducking ? 34 * scale : 62 * scale;
  return {
    x: pos.x - 30 * scale,
    y: pos.y - height,
    width: 60 * scale,
    height,
  };
}

export function moveTurkeyLane(turkey, direction) {
  const next = clamp(turkey.lane + direction, 0, LANES.length - 1);
  if (next !== turkey.lane) {
    turkey.lane = next;
    return true;
  }
  return false;
}

// Space: first press jumps, a second press mid-air flaps for extra lift.
export function turkeyJump(turkey) {
  if (!turkey.airborne) {
    turkey.airborne = true;
    turkey.velocityY = PHYSICS.jumpVelocity;
    turkey.canDoubleFlap = true;
    return 'jump';
  }
  if (turkey.canDoubleFlap) {
    turkey.velocityY = PHYSICS.flapVelocity;
    turkey.canDoubleFlap = false;
    return 'flap';
  }
  return null;
}

export function turkeyDuck(turkey, ducking) {
  turkey.ducking = ducking && !turkey.airborne;
}

// A hit the shield did not absorb: flash, bounce, and a short grace
// period so one knife cannot take two hearts at once.
export function turkeyTakeHit(turkey) {
  turkey.hitFlash = 1.4;
  turkey.velocityY = -320;
  turkey.airborne = true;
  turkey.canDoubleFlap = false;
}

export function updateTurkey(turkey, dt, running) {
  // Slide smoothly toward the current lane's baseline.
  const targetY = LANES[turkey.lane].y;
  turkey.laneY += (targetY - turkey.laneY) * Math.min(1, PHYSICS.laneSlideSpeed * dt);
  if (Math.abs(targetY - turkey.laneY) < 0.5) turkey.laneY = targetY;

  // Jump physics: gravity pulls the offset back to the ground.
  if (turkey.airborne) {
    turkey.velocityY += PHYSICS.gravity * dt;
    turkey.jumpOffset += turkey.velocityY * dt;
    if (turkey.jumpOffset >= 0) {
      turkey.jumpOffset = 0;
      turkey.velocityY = 0;
      turkey.airborne = false;
      turkey.squish = 0.16;
    }
  }
  if (turkey.squish > 0) turkey.squish -= dt;
  if (turkey.hitFlash > 0) turkey.hitFlash -= dt;
  if (running) turkey.runPhase += dt * 11;
}

// ---- drawing ------------------------------------------------------------

// Draws the whole bird at its position: fanned tail, brown body, head with
// wattle and beak, flapping wing, running legs. Everything is canvas
// paths — no images anywhere in this game.
export function drawTurkey(ctx, turkey, time) {
  const scale = turkeyScale(turkey);
  const pos = turkeyPosition(turkey);
  const squish = turkey.squish > 0 ? 1 + turkey.squish * 1.4 : 1;
  const flashing = turkey.hitFlash > 0 && Math.floor(time * 14) % 2 === 0;
  if (flashing) ctx.globalAlpha = 0.35;

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.scale(scale * (turkey.ducking ? 1.18 : 1), scale * (turkey.ducking ? 0.72 : 1) * squish);
  if (turkey.ducking) ctx.translate(0, 12);

  const legSwing = Math.sin(turkey.runPhase) * (turkey.airborne ? 0.25 : 1);
  const wingFlap = turkey.airborne
    ? Math.sin(time * 22) * 0.7
    : Math.sin(turkey.runPhase * 0.5) * 0.08;

  // Fanned tail feathers behind the body.
  const tailColors = [PALETTE.featherBlue, PALETTE.featherGreen, PALETTE.featherGold, PALETTE.leafRed, PALETTE.featherBlue];
  for (let i = 0; i < 5; i++) {
    const angle = -Math.PI / 2 + (i - 2) * 0.42;
    ctx.save();
    ctx.translate(-26, -34);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, -44, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs: two thin legs mid-stride, or tucked while airborne.
  ctx.strokeStyle = PALETTE.turkeyBeak;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legLift = turkey.airborne ? 14 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-6 + legSwing * 12, 2 + legLift);
  ctx.moveTo(8, -8);
  ctx.lineTo(8 - legSwing * 12, 2 + legLift);
  ctx.stroke();

  // Body: a plump brown ellipse.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, -30, 30, 26, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-4, -22, 22, 16, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Wing, flapping when airborne.
  ctx.save();
  ctx.translate(-2, -32);
  ctx.rotate(-0.5 - wingFlap);
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(-12, 0, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head, bobbing with the run.
  const bob = Math.sin(turkey.runPhase * 2) * 1.5;
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.ellipse(24, -52 + bob, 7, 14, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(28, -66 + bob, 11, 0, Math.PI * 2);
  ctx.fill();

  // Beak, wattle, eye.
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(36, -68 + bob);
  ctx.lineTo(48, -64 + bob);
  ctx.lineTo(36, -60 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(34, -58 + bob, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22201c';
  ctx.beginPath();
  ctx.arc(31, -69 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  if (flashing) ctx.globalAlpha = 1;
}
