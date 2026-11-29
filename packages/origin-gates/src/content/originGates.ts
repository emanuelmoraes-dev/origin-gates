import { createEngine, type AuditOptions, type CharacterConfig, type CompositionConfig, type DefinitionBatch } from '@origin-gates/narrative-engine';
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
import portal from '../data/portal.json';
import { worldMap } from './map';

interface ScenarioDefinition {
  id: string; name: string; description?: string; player: CharacterConfig;
  missions: string[]; compositions: CompositionConfig[];
  variation?: {
    replace: string;
    options: readonly { definitionId: string; resources?: Readonly<Record<string, number>> }[];
  };
}
const engine = createEngine();
engine.registerDefinitions({
  characters: [player, enemy, ...Object.values(socialObjects), ...Object.values(reactivityObjects), ...quay.characters, ...salinas.characters, ...portal.characters],
  factions: [...factions, ...quay.factions], relations: [...Object.values(relations), ...quay.relations, ...salinas.relations, ...portal.relations],
  reactions: [...Object.values(reactions), ...quay.reactions, ...salinas.reactions, ...portal.reactions], missions,
  events: [attack, ...Object.values(socialEvents), ...quay.events, ...salinas.events, ...portal.events],
  compositions: [...compositions, ...salinas.compositions, ...portal.compositions],
} as DefinitionBatch);
export const scenarios: readonly ScenarioDefinition[] = scenarioData;

/** File organization belongs to the game; contextual resolution belongs to the engine. */
export function createWorld(scenarioId: string, audit: AuditOptions = {}, random = Math.random) {
  const scenario = scenarios.find(item => item.id === scenarioId);
  if (!scenario) throw new Error(`Unknown scenario: ${scenarioId}`);
  const variation = scenario.variation;
  const selected = variation && variation.options[Math.floor(random() * variation.options.length)];
  if (variation && !selected) throw new Error('Invalid scenario variation sample');
  const player = selected?.resources ? { ...scenario.player, resources: { ...scenario.player.resources, ...selected.resources } } : scenario.player;
  const world = engine.createWorld({ scenarioId, map: worldMap, player, missions: scenario.missions, audit });
  for (const composition of scenario.compositions) {
    const config = selected && composition.definitionId === variation?.replace
      ? { ...composition, definitionId: selected.definitionId } : composition;
    world.instantiateComposition(config);
  }
  return world;
}
