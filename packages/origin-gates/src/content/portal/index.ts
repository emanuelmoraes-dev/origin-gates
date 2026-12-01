import { compileDefinitions, createEngine, type AuditOptions } from '@origin-gates/narrative-engine';
import player from '../../data/objects/player.json';
import { worldMap } from '../map';
import { breakdown } from './breakdown';
import { interdiction } from './interdiction';
import { passageSymbols, portalSite } from './passage';

// EXP-A01 uses this assembly in equivalence tests. The game still loads the original JSON.
const variants = [
  { bank: interdiction },
  { bank: breakdown, resources: { alloy: 2 } },
] as const;
export const portalDefinitions = compileDefinitions([portalSite, ...variants.map(variant => variant.bank)]);

const engine = createEngine();
engine.registerDefinitions({ ...portalDefinitions, characters: [player, ...(portalDefinitions.characters ?? [])] });

export function createAuthoredPortal(audit: AuditOptions = {}, random = Math.random) {
  const selected = variants[Math.floor(random() * variants.length)];
  if (!selected) throw new Error('Invalid scenario variation sample');
  const resources = 'resources' in selected ? selected.resources : undefined;
  const world = engine.createWorld({
    scenarioId: 'portal', map: worldMap, audit, missions: [],
    player: { definitionId: player.id, position: { x: 4, y: 5 }, ...(resources === undefined ? {} : { resources }) },
  });
  const site = 'portal';
  world.instantiateComposition({ definitionId: portalSite.id, key: site, origin: { x: 0, y: 0 } });
  const bindings = { issuer: `${site}#${passageSymbols.keeper}`, gate: `${site}#${passageSymbols.gate}` };
  const banks = [{ key: 'west', x: 3 }, { key: 'east', x: 5 }];
  for (const { key, x } of banks) {
    world.instantiateComposition({ definitionId: selected.bank.id, key, origin: { x, y: 5 }, bindings });
  }
  return world;
}
