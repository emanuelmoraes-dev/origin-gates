import { createEngine, type AuditOptions, type CharacterConfig, type DefinitionBatch, type NarrativeWorld } from '@echoweave/engine';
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
import { worldMap } from './map';

interface ScenarioDefinition {
  id: string;
  name: string;
  description?: string;
  missions: readonly string[];
  prepare(random: () => number): {
    player: CharacterConfig;
    mount(world: NarrativeWorld): void;
  };
}
const engine = createEngine();
engine.registerDefinitions({
  characters: [player, enemy, ...Object.values(socialObjects), ...Object.values(reactivityObjects), ...quay.characters, ...salinas.characters, ...portalDefinitions.characters!],
  factions: [...factions, ...quay.factions], relations: [...Object.values(relations), ...quay.relations, ...salinas.relations, ...portalDefinitions.relations!],
  reactions: [...Object.values(reactions), ...quay.reactions, ...salinas.reactions, ...portalDefinitions.reactions!], missions,
  events: [attack, ...Object.values(socialEvents), ...quay.events, ...salinas.events, ...portalDefinitions.events!],
  compositions: [...compositions, ...salinas.compositions, ...portalDefinitions.compositions!],
} as DefinitionBatch);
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
];

/** File organization belongs to the game; contextual resolution belongs to the engine. */
export function createWorld(scenarioId: string, audit: AuditOptions = {}, random = Math.random) {
  const scenario = scenarios.find(item => item.id === scenarioId);
  if (!scenario) throw new Error(`Unknown scenario: ${scenarioId}`);
  const { player, mount } = scenario.prepare(random);
  const world = engine.createWorld({ scenarioId, map: worldMap, player, missions: scenario.missions, audit });
  mount(world);
  return world;
}
