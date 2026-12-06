import { createEngine } from '@echoweave/engine';

const engine = createEngine();
engine.registerDefinitions({
  characters: [
    { id: 'courier', name: 'Mensageira', maxHp: 20, color: '#f1bc61', state: { permitted: { type: 'boolean', initial: false } } },
    { id: 'desk', name: 'Posto', maxHp: 10, color: '#aaaaaa', interactions: [{ event: 'permit' }] },
  ],
  events: [{
    id: 'permit',
    conditions: ['adjacent', { type: 'stateEquals', state: { owner: 'actor', key: 'permitted' }, value: false }],
    emits: [{ type: 'permitPaid' }],
    outcomes: [{
      id: 'admitted', weight: 1,
      operations: [{ type: 'spendResources', entity: 'actor', costs: { stamp: 1 }, state: { permitted: true } }],
      feedback: { color: '#f1bc61', durationMs: 0, message: 'Credencial ativa.' },
    }],
  }],
});
const world = engine.createWorld({
  map: [['land', 'water'], ['land', 'land']],
  terrainAccess: { water: { key: 'permitted', value: true } },
  player: { definitionId: 'courier', position: { x: 0, y: 0 }, resources: { stamp: 1 } },
});
const desk = world.createCharacter({ definitionId: 'desk', position: { x: 0, y: 1 } });
const actorId = world.player.id;
console.log('Antes da credencial', world.move(actorId, 1, 0));
const result = world.interact({ actorId, targetId: desk.id, random: () => 0 });
if (!result.executed) throw new Error('Credencial recusada');
console.log(result.feedback.message, 'Selos restantes', world.query.character(actorId)!.resources.stamp);
console.log('Depois da credencial', world.move(actorId, 1, 0));
