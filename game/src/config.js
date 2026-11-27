// config.js — every number that tunes Gobble Dash lives here, so the
// game can be balanced without touching the logic in the other files.
export const GAME_TITLE = 'GOBBLE DASH';
export const GAME_SUBTITLE = 'The Great Turkey Escape';

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 648; // y of the dirt the turkey runs on

// Three running lanes. Each lane is a baseline y and a draw scale, so the
// back lane reads as farther away and the front lane as closer.
export const LANES = [
  { y: 548, scale: 0.86 },
  { y: 592, scale: 0.97 },
  { y: 634, scale: 1.08 },
];

export const TURKEY_X = 350; // the turkey's fixed screen x while running
export const GOAL_DISTANCE_M = 800; // reach the forest gate and you escape
export const START_HEARTS = 3;
export const CORN_POINTS = 10;

export const PHYSICS = {
  gravity: 2600, // px per second squared, pulls a jump back down
  jumpVelocity: -880, // first flap
  flapVelocity: -720, // second flap while airborne
  laneSlideSpeed: 9, // how fast the turkey slides between lanes
};

export const DIFFICULTY = {
  baseSpeed: 265, // px per second at the start line
  speedPerMetre: 0.42, // the run gets faster the farther you get
  maxSpeed: 640,
  spawnGapStart: 1.15, // seconds between spawn patterns, early on
  spawnGapEnd: 0.62, // seconds between spawn patterns, near the forest
  knifeThrowFromM: 120, // thrown knives only appear after this distance
  fallingKnifeFromM: 60, // falling knives only appear after this distance
  featherEveryM: 260, // a shield feather shows up about this often
};

// Autumn farmyard palette. Warm sky, red barn, brown earth, gold corn.
export const PALETTE = {
  skyTop: '#f7b267',
  skyMid: '#f4845f',
  skyLow: '#e3645a',
  sun: '#ffd97a',
  hillFar: '#b98a4a',
  hillNear: '#8a6b34',
  grass: '#7da05c',
  grassDark: '#5d7f43',
  dirt: '#a9805a',
  dirtDark: '#8a6a48',
  barnRed: '#b23a2e',
  barnDark: '#8c2b21',
  barnRoof: '#6e2b23',
  fence: '#8a5a33',
  hay: '#e8c15a',
  hayDark: '#c9a13f',
  treeTrunk: '#6b4a2b',
  leafOrange: '#e07b39',
  leafRed: '#c94f38',
  leafGold: '#e8b23f',
  turkeyBody: '#8a5a33',
  turkeyDark: '#6b4423',
  turkeyHead: '#c97b4a',
  turkeyWattle: '#d64541',
  turkeyBeak: '#f2a541',
  featherBlue: '#4a7fb5',
  featherGreen: '#3f8f5f',
  featherGold: '#e8b23f',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3f5a80',
  farmerSkin: '#e8b58a',
  farmerHat: '#7a5a33',
  ovenBody: '#3a3a42',
  ovenDoor: '#ff7a2a',
  flame: '#ffb347',
  flameHot: '#ffe066',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#5a3a28',
  cornYellow: '#ffd23f',
  cornHusk: '#5d9e4a',
  hudPanel: 'rgba(40, 24, 12, 0.62)',
  hudText: '#fff3d6',
  panelDark: 'rgba(46, 26, 12, 0.88)',
  panelEdge: '#e8b23f',
};

// Small helpers shared by every module. No dependencies.
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Deterministic random source for the screenshot modes: the same seed
// always deals the same scene, so a screenshot can be reproduced.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
