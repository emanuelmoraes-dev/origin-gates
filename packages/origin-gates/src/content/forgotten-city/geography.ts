import type { Position, WorldMap } from '@echoweave/engine';

const map = (rows: readonly string[]): WorldMap =>
  rows.map(row => [...row].map(tile => tile === 'L' ? 'land' : 'water'));

export const villageMap = map([
  'WWWWWWWWWW',
  'WLLLLLLLLW',
  'WLLLLLLLLW',
  'WLLWWLLLLW',
  'WLLLLLLLLW',
  'WLLLLLLLLW',
  'WLLLLWLLLW',
  'WLLLLLLLLW',
  'WLLLLLLLLW',
  'WWWWWWWWWW',
]);

export const spaces = {
  esteiro: map([
    'WWWWWWWWWW',
    'WLLWWLLLLW',
    'WLLLLLLLLW',
    'WLLWLLWLLW',
    'WLLLLLLLLW',
    'WLLLWWLLLW',
    'WLLLLLLLLW',
    'WLLWWLLLLW',
    'WLLLLLLLLW',
    'WWWWWWWWWW',
  ]),
  veu: map([
    'WWWWWWWWWW',
    'WLLLWWLLLW',
    'WLLLLLLLLW',
    'WLWLLLLWLW',
    'WLLLLLLLLW',
    'WWLLLLLLWW',
    'WLLLLLLLLW',
    'WLLLLLLLLW',
    'WLLLWWLLLW',
    'WWWWWWWWWW',
  ]),
};

export const places = {
  village: 'Vila da Vigília',
  esteiro: 'Esteiro de Vidro',
  veu: 'Cidade do Véu',
} as const;

export const landings = {
  village: { x: 4, y: 1 },
  estuary: { x: 4, y: 8, space: 'esteiro' },
  portico: { x: 4, y: 7, space: 'veu' },
  stairs: { x: 2, y: 4, space: 'veu' },
  returnToEstuary: { x: 6, y: 6, space: 'esteiro' },
} satisfies Record<string, Position>;
