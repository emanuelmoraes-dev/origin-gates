import {
  compileDefinitions, createAuthoringModule, createEngine, defineState,
  relationSource, relationTarget, stateAt, target,
} from '@echoweave/engine';

const author = createAuthoringModule('estacao');
const technician = author.character('technician', own => ({
  name: 'Técnica', maxHp: 10, color: '#4081b5',
  interactions: [own.event('deliver', {
    conditions: ['actorAlive', 'targetAlive', 'adjacent'],
    emits: [{ type: 'partDelivered', on: 'transferApplied' }],
    outcomes: [{
      id: 'delivered', weight: 1,
      operations: [{
        type: 'transfer', legs: [{ from: 'actor', to: 'target', resource: 'part', amount: 1 }],
        message: 'Você precisa de uma peça.',
      }],
      feedback: { color: '#4081b5', durationMs: 0, message: 'Peça entregue.' },
    }],
  })],
}));

const stationState = defineState({ ready: { type: 'boolean', initial: false } });
const superintendent = author.character('superintendent', {
  name: 'Encarregada', maxHp: 10, color: '#518455', state: stationState,
});
const responsibility = author.relation('responsibility', (_self, own) => ({
  name: 'Responsabilidade pela entrega', unique: true, sourceKinds: ['character'], targetKinds: ['character'],
  reactions: [own.reaction('markReady', {
    on: 'partDelivered',
    when: [relationTarget.isEqual(target)],
    operations: [stateAt(relationSource, stationState).ready.set(true)],
  })],
}));
const courier = author.character('courier', { name: 'Mensageira', maxHp: 10, color: '#f5d547' });

const engine = createEngine();
engine.registerDefinitions(compileDefinitions([courier, technician, superintendent, responsibility]));
const world = engine.createWorld({
  map: [['land', 'land', 'land']],
  player: { definitionId: courier.id, position: { x: 0, y: 0 }, resources: { part: 1 } },
});
const worker = world.createCharacter({ definitionId: technician.id, position: { x: 1, y: 0 } });
const supervisor = world.createCharacter({ definitionId: superintendent.id, position: { x: 2, y: 0 } });
world.createRelation({ definitionId: responsibility.id, sourceId: supervisor.id, targetId: worker.id, intensity: 1 });

console.log('Estação pronta antes da entrega?', world.query.state(supervisor.id).ready);
const request = { actorId: world.player.id, targetId: worker.id };
const result = world.interact(request);
if (!result.executed) throw new Error(result.message ?? result.reason);
console.log(result.feedback.message);
console.log('Fato emitido', result.facts[0].type);
console.log('Estação pronta depois da entrega?', world.query.state(supervisor.id).ready);
const retry = world.interact(request);
console.log('Segunda tentativa', retry.executed ? 'executada' : retry.reason);
