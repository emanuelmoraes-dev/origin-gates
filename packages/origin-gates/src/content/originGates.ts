import { createEngine, type AuditOptions, type DefinitionBatch, type NarrativeWorld, type WorldConfig } from '@echoweave/engine';
import player from '../data/objects/player.json';
import enemy from '../data/objects/enemy.json';
import socialObjects from '../data/objects/social.json';
import reactivityObjects from '../data/objects/reactivity.json';
import relations from '../data/relations.json';
import reactions from '../data/reactions.json';
import missions from '../data/missions.json';
import factions from '../data/factions.json';
import scenarioData from '../data/scenarios.json';
import compositions from '../data/compositions.json';
import attack from '../data/events/attack.json';
import socialEvents from '../data/events/social.json';
import quay from '../data/quay.json';
import salinas from '../data/salinas.json';
import { portalDefinitions, portalScenario } from './portal';
import { forgottenCityDefinitions, forgottenCityScenario } from './forgotten-city';
import { expeditionDefinitions, expeditionScenario } from './expedition';
import { worldMap } from './map';

interface ScenarioDefinition {
  id: string;
  name: string;
  description?: string;
  missions: readonly string[];
  prepare(random: () => number): Pick<WorldConfig, 'player' | 'spaces' | 'state' | 'terrainAccess'> & Partial<Pick<WorldConfig, 'map'>> & {
    mount(world: NarrativeWorld): void;
  };
}
const engine = createEngine();
engine.registerDefinitions({
  characters: [player, enemy, ...Object.values(socialObjects), ...Object.values(reactivityObjects), ...quay.characters, ...salinas.characters, ...portalDefinitions.characters!, ...forgottenCityDefinitions.characters!],
  factions: [...factions, ...quay.factions], relations: [...Object.values(relations), ...quay.relations, ...salinas.relations, ...portalDefinitions.relations!, ...forgottenCityDefinitions.relations!],
  reactions: [...Object.values(reactions), ...quay.reactions, ...salinas.reactions, ...portalDefinitions.reactions!, ...forgottenCityDefinitions.reactions!], missions,
  events: [attack, ...Object.values(socialEvents), ...quay.events, ...salinas.events, ...portalDefinitions.events!, ...forgottenCityDefinitions.events!],
  compositions: [...compositions, ...salinas.compositions, ...portalDefinitions.compositions!, ...forgottenCityDefinitions.compositions!],
} as DefinitionBatch);
engine.registerDefinitions(expeditionDefinitions);
export const scenarios: readonly ScenarioDefinition[] = [
  ...scenarioData.map(({ player, compositions, ...metadata }): ScenarioDefinition => ({
    ...metadata,
    prepare: () => ({
      player,
      mount(world) {
        for (const composition of compositions) world.instantiateComposition(composition);
      },
    }),
  })),
  portalScenario,
  forgottenCityScenario,
  expeditionScenario,
];

/** File organization belongs to the game; contextual resolution belongs to the engine. */
export function createWorld(scenarioId: string, audit: AuditOptions = {}, random = Math.random) {
  const scenario = scenarios.find(item => item.id === scenarioId);
  if (!scenario) throw new Error(`Unknown scenario: ${scenarioId}`);
  const { mount, ...config } = scenario.prepare(random);
  const world = engine.createWorld({ map: worldMap, ...config, scenarioId, missions: scenario.missions, audit });
  mount(world);
  return world;
}
