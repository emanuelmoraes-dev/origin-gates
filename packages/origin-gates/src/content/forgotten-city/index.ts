import { compileDefinitions, compositionConfig, type NarrativeWorld } from '@echoweave/engine';
import { spaces, villageMap } from './geography';
import { traveler } from './knowledge';
import { city, cityEntrances, estuary, lensCase, tideBook, tides, tideSchema, village } from './sites';

export const forgottenCityDefinitions = compileDefinitions([traveler, village, estuary, city, lensCase, tideBook]);

export const forgottenCityScenario = {
  id: 'forgotten-city',
  name: '07 — A Cidade Esquecida',
  description: 'As luzes da Cidade do Véu ainda aparecem no esteiro. Explore o caminho pelo pórtico ou pela escada de maré.',
  missions: [],
  prepare(random: () => number) {
    const tide = tides[Math.floor(random() * tides.length)];
    if (tide === undefined) throw new Error('Invalid scenario variation sample');
    return {
      player: { definitionId: traveler.id, position: { x: 4, y: 5 } },
      map: villageMap,
      spaces,
      state: tideSchema(tide),
      mount(world: NarrativeWorld) {
        world.instantiateComposition({ definitionId: village.id, key: 'village', origin: { x: 0, y: 0 } });
        const shore = world.instantiateComposition({ definitionId: estuary.id, key: 'estuary', origin: { x: 0, y: 0, space: 'esteiro' } });
        world.instantiateComposition(compositionConfig(city, { key: 'city', origin: { x: 0, y: 0, space: 'veu' } }, [
          cityEntrances.explorer.external(world.player.id),
          cityEntrances.portico.external(shore.resolve('portico', 'character').id),
          cityEntrances.steps.external(shore.resolve('steps', 'character').id),
        ]));
        world.createCharacter({
          definitionId: lensCase.id, key: 'lensCase', resources: { lens: 1 },
          position: tide === 'nevoa' ? { x: 2, y: 2 } : { x: 2, y: 7, space: 'esteiro' },
        });
        world.createCharacter({
          definitionId: tideBook.id, key: 'tideBook',
          position: tide === 'vazante' ? { x: 2, y: 2 } : { x: 4, y: 6, space: 'esteiro' },
        });
      },
    };
  },
};
