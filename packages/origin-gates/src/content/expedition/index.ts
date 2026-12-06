import { compileDefinitions, type NarrativeWorld } from '@echoweave/engine';
import { outpostMap, riftMap, riftSpace } from './geography';
import { conditionsAtStart, terrainAccess, weather } from './rules';
import { guardian, marulha, outpost, pact, reactionLinks, rift, stormGuardian, traveller } from './sites';

export const expeditionDefinitions = compileDefinitions([
  traveller, outpost, rift, marulha, guardian, stormGuardian, pact, ...Object.values(reactionLinks),
]);

export const expeditionScenario = {
  id: 'fragment-expedition',
  name: '08 — A Expedição ao Fragmento',
  description: 'O Farol de Véspera se apagou. Descubra o que levar e em quem confiar antes de descer à Fenda de Sal.',
  missions: [],
  prepare(random: () => number) {
    const tide = weather[Math.floor(random() * weather.length)];
    if (tide === undefined) throw new Error('Invalid scenario variation sample');
    const storm = tide === 'ressaca';
    return {
      map: outpostMap, spaces: { [riftSpace]: riftMap }, terrainAccess,
      state: conditionsAtStart(tide),
      player: { definitionId: traveller.id, position: { x: 4, y: 5 } },
      mount(world: NarrativeWorld) {
        const home = world.instantiateComposition({ definitionId: outpost.id, key: 'outpost', origin: { x: 0, y: 0 } });
        const shore = world.instantiateComposition({ definitionId: rift.id, key: 'rift', origin: { x: 0, y: 0, space: riftSpace } });
        const sentry = world.createCharacter({
          definitionId: storm ? stormGuardian.id : guardian.id, key: 'sentinel', position: { x: 5, y: 4, space: riftSpace },
        });
        world.createCharacter({
          definitionId: marulha.id, key: 'marulha', resources: { moult: 1 },
          position: storm ? { x: 2, y: 2, space: riftSpace } : { x: 2, y: 2 },
        });
        world.createRelation({ definitionId: pact.id, sourceId: shore.resolve('sena').id, targetId: world.player.id, intensity: 0 });
        world.createRelation({ definitionId: reactionLinks.trailLink.id, sourceId: home.resolve('mara').id, targetId: sentry.id, intensity: 1 });
        world.createRelation({ definitionId: reactionLinks.resonanceLink.id, sourceId: shore.resolve('cache').id, targetId: sentry.id, intensity: 1 });
      },
    };
  },
};
