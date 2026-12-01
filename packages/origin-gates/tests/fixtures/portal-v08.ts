import {
  compileDefinitions, createAuthoringModule, createEngine, type AuditOptions, type DefinitionBatch,
} from '@echoweave/engine';
import { worldMap } from '../../src/content/map';
import player from '../../src/data/objects/player.json';
import original from './portal.json';
import scenario from './portal-scenario.json';

// EXP-A01 proved these canonical bodies equal to its TypeScript output.
// Recompile them through the 0.8 authoring shapes without copying the narrative.
const data = original as unknown as Required<Pick<DefinitionBatch, 'characters' | 'events' | 'reactions' | 'relations' | 'compositions'>>;
const author = createAuthoringModule('fixture/portal-v08');
const events = new Map(data.events.map(({ id, ...body }) => [id, author.event({ id }, body)]));
const reactions = new Map(data.reactions.map(({ id, ...body }) => [id, author.reaction({ id }, body)]));
const relations = new Map(data.relations.map(({ id, reactions: ids, ...body }) => [
  id, author.relation({ id }, () => ({ ...body, reactions: ids.map(key => reactions.get(key)!) })),
]));
const characters = new Map(data.characters.map(({ id, interactions, ...body }) => [
  id, author.character({ id }, { ...body, interactions: interactions!.map(({ event, ...binding }) => ({ ...binding, event: events.get(event)! })) }),
]));
const compositions = data.compositions.map(definition => author.composition({ id: definition.id }, scope => {
  for (const [key, parameter] of Object.entries(definition.parameters ?? {})) scope.parameter(key, parameter.kind);
  for (const { key, definitionId, ...member } of definition.characters ?? []) {
    scope.character(key, { ...member, definition: characters.get(definitionId)! });
  }
  for (const { definitionId, ...link } of definition.relations ?? []) {
    scope.relation({ ...link, definition: relations.get(definitionId)! });
  }
}));
export const portalDefinitions = compileDefinitions(compositions);
function portalFixture(batch: DefinitionBatch) {
  const engine = createEngine();
  engine.registerDefinitions({ ...batch, characters: [player, ...batch.characters!] });

  return (audit: AuditOptions = {}, random = Math.random) => {
    const { options, replace } = scenario.variation;
    const selected = options[Math.floor(random() * options.length)];
    if (!selected) throw new Error('Invalid scenario variation sample');
    const world = engine.createWorld({
      scenarioId: scenario.id, map: worldMap, missions: scenario.missions, audit,
      player: selected.resources ? { ...scenario.player, resources: selected.resources } : scenario.player,
    });
    for (const composition of scenario.compositions) {
      world.instantiateComposition(composition.definitionId === replace ? { ...composition, definitionId: selected.definitionId } : composition);
    }
    return world;
  };
}
export const createPortalJson = portalFixture(data);
export const createPortalV08 = portalFixture(portalDefinitions);
