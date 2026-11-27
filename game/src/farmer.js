// farmer.js — the chaser. The farmer starts a little behind the turkey
// and closes in whenever the turkey is hurt or dawdles; when the gap
// closes to zero the run is over. He also searches: while the turkey
// ducks behind hay he slows and looks around, which is the duck's cost.
import { LANES, PALETTE, clamp } from './config.js';

export function createFarmer() {
  return {
    lane: 1, // the farmer follows the turkey's lane, a beat behind
    laneY: LANES[1].y,
    gap: 150, // pixels behind the turkey; 0 means caught
    lunge: 0, // seconds of lunge animation after a hit lands
    runPhase: 0,
    searching: 0, // seconds spent peering around while the turkey hides
  };
}

// How far behind the turkey the farmer stands, in pixels.
export function farmerX(farmer) {
  return 350 - farmer.gap;
}

export function updateFarmer(farmer, turkey, dt, ducking, speed) {
  // The farmer mirrors the turkey's lane, always a moment late.
  const targetY = LANES[turkey.lane].y;
  farmer.laneY += (targetY - farmer.laneY) * Math.min(1, 4.5 * dt);
  farmer.runPhase += dt * (9 + speed / 90);

  if (farmer.lunge > 0) farmer.lunge -= dt;
  if (farmer.searching > 0) farmer.searching -= dt;

  if (ducking) {
    // Hiding works, but the farmer creeps closer while he searches:
    // a quick duck costs almost nothing, hiding for seconds is dangerous.
    farmer.searching = 0.6;
    farmer.gap = Math.max(75, farmer.gap - 16 * dt);
  } else {
    // A clean run opens the gap back up, about two seconds per lunge.
    farmer.gap = Math.min(220, farmer.gap + 18 * dt);
  }
}

// A hit lands: the farmer lunges forward and the gap shrinks a lot.
// Three lunges from the start line close the gap exactly: the farmer
// catches the turkey the same moment its last heart goes.
export function farmerLunge(farmer) {
  farmer.gap = Math.max(45, farmer.gap - 35);
  farmer.lunge = 0.45;
}

// The farmer's reach, for the caught check: gap closed right up.
export function farmerHasCaught(farmer) {
  return farmer.gap <= 46;
}

// ---- drawing ------------------------------------------------------------

// A big angry farmer in overalls and a straw hat, arms reaching for the
// turkey, boots pounding. Drawn entirely with canvas paths.
export function drawFarmer(ctx, farmer, time) {
  const x = farmerX(farmer);
  const y = farmer.laneY;
  const scale = LANES[farmer.lane].scale * 1.22; // he is bigger than the bird
  const reach = farmer.lunge > 0 ? 1 + farmer.lunge * 1.1 : 1;
  const legSwing = Math.sin(farmer.runPhase) * 0.9;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs in overalls, mid-stride.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -34);
  ctx.lineTo(-8 + legSwing * 16, 0);
  ctx.moveTo(8, -34);
  ctx.lineTo(8 - legSwing * 16, 0);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.ellipse(-8 + legSwing * 16, 0, 9, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(8 - legSwing * 16, 0, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body: shirt and overalls bib.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.ellipse(0, -58, 26, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-18, -62, 36, 30);
  ctx.fillStyle = '#d8b13c';
  ctx.fillRect(-14, -62, 4, 12);
  ctx.fillRect(10, -62, 4, 12);

  // Reaching arms, stretched toward the turkey.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 10;
  const armSwing = Math.sin(farmer.runPhase * 0.5) * 4;
  ctx.beginPath();
  ctx.moveTo(14, -72);
  ctx.lineTo((34 + armSwing) * reach, -78);
  ctx.moveTo(14, -58);
  ctx.lineTo((32 - armSwing) * reach, -52);
  ctx.stroke();
  // Hands.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc((36 + armSwing) * reach, -78, 6, 0, Math.PI * 2);
  ctx.arc((34 - armSwing) * reach, -52, 6, 0, Math.PI * 2);
  ctx.fill();

  // Head: red-faced, moustache, angry brows.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(6, -94, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.ellipse(6, -86, 11, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(12, -100);
  ctx.lineTo(18, -97);
  ctx.moveTo(12, -96);
  ctx.lineTo(18, -99);
  ctx.stroke();
  ctx.fillStyle = '#22201c';
  ctx.beginPath();
  ctx.arc(14, -98, 1.8, 0, Math.PI * 2);
  ctx.arc(20, -98, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(6, -104, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6, -110, 12, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Searching: a "?" pops up while he peers around for a hiding turkey.
  if (farmer.searching > 0) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 34, -128);
  }

  ctx.restore();
}
