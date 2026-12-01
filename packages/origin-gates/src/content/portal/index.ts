import { compileDefinitions, compositionConfig, type CharacterConfig, type NarrativeWorld } from '@echoweave/engine';
import player from '../../data/objects/player.json';
import { breakdown, breakdownParameters } from './breakdown';
import { interdiction, interdictionParameters } from './interdiction';
import { passageSymbols, portalSite } from './passage';

const variants = [
  { bank: interdiction, parameters: interdictionParameters },
  { bank: breakdown, parameters: breakdownParameters, resources: { alloy: 2 } },
] as const;
export const portalDefinitions = compileDefinitions([portalSite, ...variants.map(variant => variant.bank)]);

export const portalScenario = {
  id: 'portal',
  name: '06 — Portal das Duas Margens',
  description: 'Dois problemas bloqueiam a passagem. Nara oferece acordos separados nos postos Oeste e Leste.',
  missions: [],
  prepare(random: () => number) {
    const selected = variants[Math.floor(random() * variants.length)];
    if (!selected) throw new Error('Invalid scenario variation sample');
    const start: CharacterConfig = {
      definitionId: player.id, position: { x: 4, y: 5 },
      ...('resources' in selected ? { resources: selected.resources } : {}),
    };
    return {
      player: start,
      mount(world: NarrativeWorld) {
        const site = world.instantiateComposition({ definitionId: portalSite.id, key: 'portal', origin: { x: 0, y: 0 } });
        const issuer = site.resolve(passageSymbols.keeper, 'character');
        const gate = site.resolve(passageSymbols.gate, 'character');
        const bindings = [selected.parameters.issuer.external(issuer.id), selected.parameters.gate.external(gate.id)];
        for (const { key, x } of [{ key: 'west', x: 3 }, { key: 'east', x: 5 }]) {
          world.instantiateComposition(compositionConfig(selected.bank, { key, origin: { x, y: 5 } }, bindings));
        }
      },
    };
  },
};
