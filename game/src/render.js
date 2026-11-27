// render.js — every pixel the player sees. Background farmyard, ovens,
// knives, corn, the HUD, and the title / pause / caught / escaped
// screens. All art is drawn with canvas paths; there are no images.
import { VIEW, LANES, GROUND_Y, GOAL_DISTANCE_M, PALETTE, clamp } from './config.js';
import { drawTurkey } from './turkey.js';
import { drawFarmer } from './farmer.js';

export const TITLE_START_BUTTON = { x: 490, y: 556, w: 300, h: 68 };
export const END_RESTART_BUTTON = { x: 490, y: 540, w: 300, h: 68 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e63946' : 'rgba(255,255,255,0.28)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// ---- background ---------------------------------------------------------

function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 520);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, 520);

  // Low autumn sun with soft rays.
  const sunX = 1080;
  const sunY = 110;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255, 217, 122, 0.9)');
  glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();

  // Slow clouds.
  ctx.fillStyle = 'rgba(255, 240, 214, 0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 360 + time * 6) % 1500) - 110;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 48, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48, cy + 8, 42, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, scroll) {
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, 452 + Math.sin((x + scroll * 0.12) * 0.006) * 22);
  }
  ctx.lineTo(VIEW.width, 520);
  ctx.lineTo(0, 520);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 500);
  for (let x = 0; x <= VIEW.width; x += 40) {
    ctx.lineTo(x, 486 + Math.sin((x + scroll * 0.25) * 0.009 + 2) * 16);
  }
  ctx.lineTo(VIEW.width, 540);
  ctx.lineTo(0, 540);
  ctx.closePath();
  ctx.fill();
}

function drawBarn(ctx, scroll) {
  // One red barn, drifting by slowly in the distance.
  const cycle = 2600;
  let bx = 900 - ((scroll * 0.3) % cycle);
  if (bx < -260) bx += cycle;
  const by = 330;
  ctx.fillStyle = PALETTE.barnRed;
  ctx.fillRect(bx, by + 60, 220, 150);
  ctx.fillStyle = PALETTE.barnRoof;
  ctx.beginPath();
  ctx.moveTo(bx - 12, by + 66);
  ctx.lineTo(bx + 110, by - 6);
  ctx.lineTo(bx + 232, by + 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.barnDark;
  ctx.fillRect(bx + 82, by + 120, 56, 90);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx + 82, by + 120, 56, 90);
  ctx.beginPath();
  ctx.moveTo(bx + 82, by + 120);
  ctx.lineTo(bx + 138, by + 210);
  ctx.moveTo(bx + 138, by + 120);
  ctx.lineTo(bx + 82, by + 210);
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.fillRect(bx + 30, by + 84, 34, 30);
  ctx.fillRect(bx + 156, by + 84, 34, 30);
  ctx.fillStyle = PALETTE.barnDark;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BARN', bx + 110, by + 52);
}

function drawTrees(ctx, scroll) {
  for (let i = 0; i < 5; i++) {
    const cycle = 1500;
    let tx = i * 300 - ((scroll * 0.45) % cycle);
    if (tx < -160) tx += cycle;
    const ty = 470 + (i % 2) * 12;
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(tx - 7, ty, 14, 52);
    const puffs = [
      [0, -30, 46, PALETTE.leafOrange],
      [-32, -8, 34, PALETTE.leafRed],
      [32, -10, 36, PALETTE.leafGold],
      [0, -58, 36, PALETTE.leafRed],
    ];
    for (const [dx, dy, r, color] of puffs) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(tx + dx, ty + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawFenceAndGround(ctx, scroll) {
  // Grass field.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 500, VIEW.width, 220);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i++) {
    const gx = (i * 137 + scroll * 0.9) % 1400 - 60;
    const gy = 520 + ((i * 53) % 180);
    ctx.fillRect(gx, gy, 3, 10);
    ctx.fillRect(gx + 4, gy + 2, 3, 8);
  }

  // Dirt path the lanes sit on.
  ctx.fillStyle = PALETTE.dirt;
  ctx.beginPath();
  ctx.moveTo(0, 528);
  ctx.lineTo(VIEW.width, 528);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.dirtDark;
  for (let i = 0; i < 26; i++) {
    const px = (i * 211 + scroll) % 1400 - 60;
    const py = 545 + ((i * 97) % 160);
    ctx.beginPath();
    ctx.ellipse(px, py, 12 + (i % 3) * 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fence posts and rails along the back of the path.
  ctx.strokeStyle = PALETTE.fence;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 516);
  ctx.lineTo(VIEW.width, 516);
  ctx.moveTo(0, 532);
  ctx.lineTo(VIEW.width, 532);
  ctx.stroke();
  ctx.fillStyle = PALETTE.fence;
  for (let x = -((scroll) % 110); x < VIEW.width + 110; x += 110) {
    ctx.fillRect(x, 500, 12, 44);
  }
}

export function drawBackground(ctx, scroll, time) {
  drawSky(ctx, time);
  drawHills(ctx, scroll);
  drawBarn(ctx, scroll);
  drawTrees(ctx, scroll);
  drawFenceAndGround(ctx, scroll);
}

// ---- world entities -----------------------------------------------------

function drawOven(ctx, ob, time) {
  const laneY = LANES[ob.lane].y;
  const x = ob.x;
  const flicker = Math.sin(time * 13 + ob.x * 0.05) * 4;
  // Heat glow on the ground.
  const glow = ctx.createRadialGradient(x, laneY - 20, 6, x, laneY - 20, 90);
  glow.addColorStop(0, 'rgba(255, 122, 42, 0.4)');
  glow.addColorStop(1, 'rgba(255, 122, 42, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 90, laneY - 110, 180, 120);
  // Body.
  ctx.fillStyle = PALETTE.ovenBody;
  roundRect(ctx, x - 36, laneY - 66, 72, 66, 8);
  ctx.fill();
  ctx.fillStyle = '#232329';
  ctx.fillRect(x - 36, laneY - 66, 72, 10);
  // Glowing door with flames licking out.
  ctx.fillStyle = PALETTE.ovenDoor;
  roundRect(ctx, x - 22, laneY - 48, 44, 36, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.flameHot;
  ctx.beginPath();
  ctx.moveTo(x - 16, laneY - 14);
  ctx.quadraticCurveTo(x - 20, laneY - 30 - flicker, x, laneY - 40 - flicker);
  ctx.quadraticCurveTo(x + 20, laneY - 30 - flicker, x + 16, laneY - 14);
  ctx.closePath();
  ctx.fill();
  // Chimney with a wisp of smoke.
  ctx.fillStyle = '#2c2c33';
  ctx.fillRect(x + 18, laneY - 88, 16, 24);
  ctx.fillStyle = 'rgba(220,220,220,0.5)';
  ctx.beginPath();
  ctx.arc(x + 26, laneY - 98 - ((time * 12) % 14), 5, 0, Math.PI * 2);
  ctx.fill();
  // Dials.
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath();
  ctx.arc(x - 24, laneY - 58, 3, 0, Math.PI * 2);
  ctx.arc(x - 14, laneY - 58, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawFallingKnife(ctx, ob, time) {
  const laneY = LANES[ob.lane].y;
  if (ob.state === 'telegraph') {
    // Warn first: a glinting target on the ground, then it drops.
    const pulse = 0.5 + Math.sin(time * 16) * 0.3;
    ctx.strokeStyle = `rgba(230, 57, 70, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(ob.x, laneY - 2, 34, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', ob.x, laneY - 46);
    return;
  }
  const wobble = ob.state === 'landed' ? Math.sin(time * 20) * 0.05 : 0;
  ctx.save();
  ctx.translate(ob.x, ob.y);
  ctx.rotate(Math.PI + wobble);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(7, -6);
  ctx.lineTo(4, 10);
  ctx.lineTo(-4, 10);
  ctx.lineTo(-7, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(-5, 10, 10, 14);
  ctx.restore();
  // Speed lines while falling.
  if (ob.state === 'falling') {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ob.x - 12, ob.y - 44);
    ctx.lineTo(ob.x - 12, ob.y - 70);
    ctx.moveTo(ob.x + 12, ob.y - 44);
    ctx.lineTo(ob.x + 12, ob.y - 66);
    ctx.stroke();
  }
}

function drawThrownKnife(ctx, ob, time) {
  const spin = Math.sin(time * 9 + ob.x * 0.01) * 0.12;
  ctx.save();
  ctx.translate(ob.x, ob.y);
  ctx.rotate(spin);
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(6, -7);
  ctx.lineTo(12, -3);
  ctx.lineTo(12, 3);
  ctx.lineTo(6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeHandle;
  ctx.fillRect(12, -5, 16, 10);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ob.x + 40, ob.y - 4);
  ctx.lineTo(ob.x + 78, ob.y - 4);
  ctx.moveTo(ob.x + 40, ob.y + 5);
  ctx.lineTo(ob.x + 66, ob.y + 5);
  ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DUCK!', ob.x, ob.y - 26);
}

export function drawObstacles(ctx, obstacles, time) {
  for (const ob of obstacles) {
    if (ob.kind === 'oven') drawOven(ctx, ob, time);
    else if (ob.kind === 'knifeFall') drawFallingKnife(ctx, ob, time);
    else if (ob.kind === 'knifeThrow') drawThrownKnife(ctx, ob, time);
  }
}

function drawCorn(ctx, p) {
  const y = p.y + Math.sin(p.bob) * 5;
  ctx.save();
  ctx.translate(p.x, y);
  ctx.rotate(-0.25);
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.ellipse(-12, 8, 8, 16, 0.5, 0, Math.PI * 2);
  ctx.ellipse(12, 8, 8, 16, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cornYellow;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a91c';
  for (let r = -1; r <= 1; r++) {
    for (let c = -1; c <= 1; c++) {
      ctx.beginPath();
      ctx.arc(c * 5, r * 9, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFeatherPickup(ctx, p, time) {
  const y = p.y + Math.sin(p.bob) * 5;
  const glowR = 26 + Math.sin(time * 5) * 4;
  const glow = ctx.createRadialGradient(p.x, y, 4, p.x, y, glowR);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - glowR, y - glowR, glowR * 2, glowR * 2);
  ctx.save();
  ctx.translate(p.x, y);
  ctx.rotate(-0.5 + Math.sin(time * 2) * 0.15);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, -8, 8, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.featherBlue;
  ctx.beginPath();
  ctx.ellipse(0, -22, 5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c8ccd2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, -24);
  ctx.stroke();
  ctx.restore();
}

export function drawPickups(ctx, pickups, time) {
  for (const p of pickups) {
    if (p.taken) continue;
    if (p.kind === 'corn') drawCorn(ctx, p);
    else drawFeatherPickup(ctx, p, time);
  }
}

export function drawHayBales(ctx, bales) {
  for (const bale of bales) {
    const y = LANES[bale.lane].y;
    ctx.fillStyle = PALETTE.hayDark;
    ctx.beginPath();
    ctx.ellipse(bale.x, y - 18, 44, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.ellipse(bale.x, y - 22, 40, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bale.x, y - 22, 28, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(bale.x, y - 22, 16, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const alpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'feather') {
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.size, pt.size * 0.55, pt.life * 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * alpha + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawLeaves(ctx, leaves) {
  for (const leaf of leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.spin);
    ctx.fillStyle = leaf.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---- HUD ----------------------------------------------------------------

export function drawHud(ctx, game) {
  const pad = 16;
  // Left: score.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, pad, pad, 250, 64, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', pad + 16, pad + 24);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(String(game.score), pad + 16, pad + 54);

  // Centre: distance + progress to the forest gate.
  const barW = 420;
  const barX = (VIEW.width - barW) / 2;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, barX, pad, barW, 64, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(game.distanceM)} m  /  ${GOAL_DISTANCE_M} m to the forest`, VIEW.width / 2, pad + 24);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, barX + 16, pad + 36, barW - 32, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.leafGold;
  const fillW = (barW - 32) * clamp(game.distanceM / GOAL_DISTANCE_M, 0, 1);
  roundRect(ctx, barX + 16, pad + 36, Math.max(12, fillW), 12, 6);
  ctx.fill();
  // A little pine tree marks the forest gate at the end of the bar.
  const treeX = barX + barW - 10;
  const treeY = pad + 26;
  ctx.fillStyle = '#3f8f5f';
  ctx.beginPath();
  ctx.moveTo(treeX, treeY - 12);
  ctx.lineTo(treeX - 9, treeY + 4);
  ctx.lineTo(treeX + 9, treeY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(treeX - 2, treeY + 4, 4, 6);

  // Right: hearts + shield.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, VIEW.width - pad - 250, pad, 250, 64, 12);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, VIEW.width - pad - 210 + i * 44, pad + 34, 34, i < game.hearts);
  }
  if (game.shield) {
    ctx.fillStyle = '#7fb8ff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🛡', VIEW.width - pad - 52, pad + 44);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('no shield', VIEW.width - pad - 52, pad + 40);
  }

  // Farmer closing in? Warn the player.
  if (game.farmer.gap < 105 && game.state === 'play') {
    const pulse = 0.6 + Math.sin(game.time * 8) * 0.4;
    ctx.fillStyle = `rgba(230, 57, 70, ${pulse})`;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('⚠ HE IS RIGHT BEHIND YOU!', pad, 116);
  }
}

// ---- screens ------------------------------------------------------------

function drawPanel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panelDark;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawButton(ctx, rect, label, accent) {
  ctx.fillStyle = accent ? '#e8b23f' : 'rgba(255,255,255,0.16)';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = accent ? '#7a4a12' : 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = accent ? '#3a2408' : '#fff3d6';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 9);
}

export function drawTitleScreen(ctx, time) {
  // Dim the farm behind the panel so the text pops.
  ctx.fillStyle = 'rgba(30, 16, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 96px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillText('GOBBLE DASH', VIEW.width / 2, 168);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('The Great Turkey Escape', VIEW.width / 2, 216);

  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('One turkey. One hungry farmer. One Thanksgiving to survive.', VIEW.width / 2, 252);

  drawPanel(ctx, 330, 292, 620, 238);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('HOW TO PLAY', VIEW.width / 2, 328);
  ctx.font = '19px sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '↑ ↓  or  W S — switch lane',
    'SPACE — jump / double-flap',
    'SHIFT or X — duck behind the hay',
    'P — pause      •      Click the field — hop',
    'Dodge the oven and the knives. Grab corn.',
    'A feather shield blocks one hit. Run 800 m!',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, 380, 362 + i * 27);
  });

  drawButton(ctx, TITLE_START_BUTTON, '▶  START RUN', true);
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press SPACE or click START', VIEW.width / 2, 668);
  }
}

export function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(30, 16, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 64px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = '22px sans-serif';
  ctx.fillText('Press P to keep running', VIEW.width / 2, 380);
}

// Split a line of text into as few centred lines as fit inside maxWidth.
// Words are never broken; a single word wider than maxWidth is drawn whole.
function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width <= maxWidth || !line) {
      line = trial;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawEndScreen(ctx, game, title, titleColor, story) {
  ctx.fillStyle = 'rgba(30, 16, 8, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawPanel(ctx, 340, 150, 620, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 84px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillText(title, VIEW.width / 2, 268);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#fff3d6';
  ctx.font = '23px sans-serif';
  // The story must never run past the panel: wrap it to the panel width
  // minus 48px of margin and centre each line. Two lines start higher so
  // the score line below keeps its spacing.
  const storyLines = wrapText(ctx, story, 620 - 48);
  const storyFirstY = storyLines.length > 1 ? 310 : 322;
  storyLines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, storyFirstY + i * 30);
  });
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(`Score ${game.score}   •   Distance ${Math.floor(game.distanceM)} m`, VIEW.width / 2, 372);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(`Corn munched: ${game.cornEaten}`, VIEW.width / 2, 410);
  ctx.font = '19px sans-serif';
  ctx.fillText('The best escapes are the ones you run again.', VIEW.width / 2, 448);
  drawButton(ctx, END_RESTART_BUTTON, '↻  RUN AGAIN', true);
  ctx.fillStyle = '#fff3d6';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R or click RUN AGAIN', VIEW.width / 2, 668);
}

export function drawCaughtScreen(ctx, game) {
  drawEndScreen(ctx, game, 'CAUGHT!', '#ff6b5e', 'The farmer grabbed you — dinner is served. So close!');
}

export function drawEscapedScreen(ctx, game) {
  drawEndScreen(ctx, game, 'ESCAPED!', '#8be28b', 'You reached the forest gate. No Thanksgiving dinner for you!');
}

// Draw the whole running scene in one call: background, world, actors,
// particles, HUD. The state machine in main.js adds screens on top.
export function drawScene(ctx, game, time) {
  ctx.save();
  if (game.world.shake > 0) {
    const s = game.world.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, game.scroll, time);
  drawHayBales(ctx, game.world.hayBales);
  drawPickups(ctx, game.world.pickups, time);
  drawObstacles(ctx, game.world.obstacles, time);
  drawFarmer(ctx, game.farmer, time);
  drawTurkey(ctx, game.turkey, time);
  drawParticles(ctx, game.world.particles);
  drawLeaves(ctx, game.world.leaves);
  ctx.restore();
  drawHud(ctx, game);
}
