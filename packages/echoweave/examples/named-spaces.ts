import { createEngine, type EventDefinition, type Position } from '@echoweave/engine';

const character = { id: 'traveler', name: 'Viajante', maxHp: 20, color: '#e9d59a' };
function crossing(id: string, to: Position): EventDefinition {
  return {
    id, conditions: ['actorAlive', 'targetAlive', 'adjacent'], emits: [{ type: 'crossed' }],
    outcomes: [{
      id: 'arrived', weight: 1,
      operations: [{ type: 'relocate', entity: 'actor', to }],
      feedback: { color: '#e9d59a', durationMs: 0, message: 'Travessia concluída.' },
    }],
  };
}

const engine = createEngine();
engine.registerDefinitions({
  characters: [character],
  events: [crossing('out', { x: 0, y: 0, space: 'island' }), crossing('back', { x: 0, y: 0 })],
});
const world = engine.createWorld({
  map: [['land', 'land']],
  spaces: { island: [['land', 'land', 'water']] },
  player: { definitionId: character.id, position: { x: 0, y: 0 }, resources: { rope: 1 } },
});
const pier = world.createCharacter({
  definitionId: character.id, position: { x: 1, y: 0 }, interactions: [{ event: 'out' }],
});
const islandPier = world.createCharacter({
  definitionId: character.id, position: { x: 1, y: 0, space: 'island' }, interactions: [{ event: 'back' }],
});
const actorId = world.player.id;

for (const { id: targetId } of [pier, islandPier]) {
  const result = world.interact({ actorId, targetId, random: () => 0 });
  if (!result.executed || result.facts[0]?.actorId !== actorId) throw new Error('Travessia recusada');
  const traveler = world.query.character(actorId)!;
  const map = world.mapFor(traveler.position.space);
  console.log(`${traveler.position.space ?? 'default'} | tiles ${map[0].length} | cordas ${traveler.resources.rope}`);
}
