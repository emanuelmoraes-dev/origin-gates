import type { Position, WorldMap } from '@echoweave/engine';

const terrain = (rows: readonly string[]): WorldMap =>
  rows.map(row => [...row].map(tile => tile === 'L' ? 'land' : 'water'));

export const outpostMap = terrain([
  'WWWWWWWWWW',
  'WLLLLLLLLW',
  'WLLLWWLLLW',
  'WLLLWWLLLW',
  'WLLLLLLLLW',
  'WLLLLLLLLW',
  'WLLLLLLLLW',
  'WLLLLLLLLW',
  'WLLLLLLLLW',
  'WWWWWWWWWW',
]);

export const riftSpace = 'fenda';
export const riftMap = terrain([
  'WWWWWWWWWW',
  'WLLLLWLLLW',
  'WLLLLWLLLW',
  'WLLLLWLLLW',
  'WLLLLLLLLW',
  'WLLLLWLLLW',
  'WLLLLWLLLW',
  'WLLLLWLLLW',
  'WLLLLWLLLW',
  'WWWWWWWWWW',
]);

export const arrival = {
  outpost: { x: 6, y: 3 },
  rift: { x: 1, y: 4, space: riftSpace },
  farBank: { x: 7, y: 6, space: riftSpace },
  nearBank: { x: 3, y: 7, space: riftSpace },
} satisfies Record<string, Position>;
