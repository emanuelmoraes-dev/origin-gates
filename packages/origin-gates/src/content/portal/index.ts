import { compileDefinitions, compositionConfig, createEngine, type AuditOptions } from '@origin-gates/narrative-engine';
import player from '../../data/objects/player.json';
import { worldMap } from '../map';
import { breakdown, breakdownParameters } from './breakdown';
import { interdiction, interdictionParameters } from './interdiction';
import { passageSymbols, portalSite } from './passage';

// EXP-A02 exercises this assembly through the public engine API. The game loads the original JSON.
const variants = [
  { bank: interdiction, parameters: interdictionParameters },
  { bank: breakdown, parameters: breakdownParameters, resources: { alloy: 2 } },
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
  const site = world.instantiateComposition({ definitionId: portalSite.id, key: 'portal', origin: { x: 0, y: 0 } });
  const issuer = site.resolve(passageSymbols.keeper, 'character');
  const gate = site.resolve(passageSymbols.gate, 'character');
  const bindings = [selected.parameters.issuer.external(issuer.id), selected.parameters.gate.external(gate.id)];
  const banks = [{ key: 'west', x: 3 }, { key: 'east', x: 5 }];
  for (const { key, x } of banks) {
    world.instantiateComposition(compositionConfig(selected.bank, { key, origin: { x, y: 5 } }, bindings));
  }
  return world;
}
