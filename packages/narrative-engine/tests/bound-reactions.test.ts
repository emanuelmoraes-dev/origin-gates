import { expect, it } from 'vitest';
import {
  createEngine, type CompositionDefinition, type Condition, type DefinitionBatch,
  type EventDefinition, type Operation, type ReactionDefinition, type RelationDefinition,
} from '@origin-gates/narrative-engine';

const feedback = { color: '#ffffff', durationMs: 0, message: 'OK' };
const person = { id: 'worker', name: 'Worker', maxHp: 10, color: '#aaaaaa' };
const pledge: CompositionDefinition = {
  id: 'deliveryPledge', parameters: { subscriber: { kind: 'character' }, sponsor: { kind: 'character' }, depot: { kind: 'character' } },
  relations: [{ definitionId: 'awaiting', source: { parameter: 'sponsor' }, target: { parameter: 'subscriber' }, intensity: 1 }],
};
const relation = (id: string, reactions: string[] = []): RelationDefinition =>
  ({ id, name: id, unique: true, sourceKinds: ['character'], targetKinds: ['character'], reactions });
const depositRule: ReactionDefinition = {
  id: 'creditDelivery', on: 'parcelArrived', when: [
    { type: 'sameInstance', left: 'target', right: { binding: 'depot' } },
    { type: 'sameInstance', left: 'actor', right: 'relation.target' },
    { type: 'compare', left: { source: 'relationIntensity' }, operator: 'gte', right: 1 },
  ], operations: [
    { type: 'adjustRelation', definitionId: 'credit', from: 'relation.source', to: 'actor', amount: 7 },
    { type: 'adjustRelation', definitionId: 'awaiting', from: 'relation.source', to: 'relation.target', amount: -1 },
  ],
};
function event(id: string, operation: Operation, emits?: EventDefinition['emits']): EventDefinition {
  return { id, conditions: ['actorAlive', 'targetAlive', 'adjacent'], emits, outcomes: [{ id: 'ok', weight: 1, feedback, operations: [operation] }] };
}
const definitions: DefinitionBatch = {
  characters: [person],
  relations: [relation('depotFor'), relation('awaiting', [depositRule.id]), relation('credit')],
  compositions: [pledge], reactions: [depositRule], events: [
    event('promise', { type: 'instantiateComposition', definitionId: pledge.id, bindings: {
      sponsor: 'target', subscriber: 'actor', depot: { choose: { from: 'target', relation: 'depotFor', alive: true } },
    }, message: 'No depot' }),
    event('deliver', { type: 'transfer', legs: [{ from: 'actor', to: 'target', resource: 'parcel', amount: 1 }] }, [{ type: 'parcelArrived', on: 'transferApplied' }]),
    event('supply', { type: 'transfer', legs: [{ from: 'actor', to: 'target', resource: 'parcel', amount: 3 }] }),
  ],
};
function setup() {
  const engine = createEngine();
  engine.registerDefinitions(definitions);
  const world = engine.createWorld({
    map: Array.from({ length: 3 }, () => Array(5).fill('land')),
    player: { definitionId: person.id, position: { x: 3, y: 0 }, resources: { parcel: 1 } },
  });
  const courier = world.createCharacter({ definitionId: person.id, position: { x: 2, y: 1 } }).id;
  const sponsor = world.createCharacter({ definitionId: person.id, position: { x: 2, y: 2 }, resources: { parcel: 3 }, interactions: [{ event: 'promise' }] }).id;
  const west = world.createCharacter({ definitionId: person.id, position: { x: 1, y: 1 } }).id;
  const east = world.createCharacter({ definitionId: person.id, position: { x: 3, y: 1 } }).id;
  for (const targetId of [west, east]) world.createRelation({ definitionId: 'depotFor', sourceId: sponsor, targetId, intensity: 1 });
  return { world, courier, sponsor, west, east };
}

it('credits a material pledge only once upon a real deposit by its subscriber at the captured depot', () => {
  const { world, courier, sponsor, west, east } = setup();
  expect(world.interact({ actorId: courier, targetId: sponsor, random: () => 0.9 })).toMatchObject({ executed: true, eventId: 'promise' });
  const active = () => world.query.relations({ definitionId: 'awaiting', sourceId: sponsor, targetId: courier })[0].intensity;
  const credit = () => world.query.relations({ definitionId: 'credit' });
  const deliver = (actorId: string, targetId: string) => world.command({ eventId: 'deliver', actorId, targetId });
  expect(deliver(courier, east)).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(deliver(world.player.id, east)).toMatchObject({ executed: true, facts: [{ type: 'parcelArrived', actorId: world.player.id, targetId: east }] });
  expect(world.command({ eventId: 'supply', actorId: sponsor, targetId: courier }).executed).toBe(true);
  expect(deliver(courier, west).executed).toBe(true);
  expect(active()).toBe(1);
  expect(credit()).toEqual([]);
  expect(deliver(courier, east).executed).toBe(true);
  expect(active()).toBe(0);
  expect(credit()).toMatchObject([{ sourceId: sponsor, targetId: courier, intensity: 7 }]);
  expect(deliver(courier, east).executed).toBe(true);
  expect(world.query.character(courier)!.resources.parcel).toBe(0);
  expect(world.query.character(east)!.resources.parcel).toBe(3);
  expect(world.query.character(west)!.resources.parcel).toBe(1);
  expect(credit()).toMatchObject([{ sourceId: sponsor, targetId: courier, intensity: 7 }]);
});

it('rejects an unbound subscription before allocating or subscribing the relation', () => {
  const { world, courier, sponsor } = setup();
  const before = world.inspect.list();
  world.audit.clear();
  expect(() => world.createRelation({ definitionId: 'awaiting', sourceId: sponsor, targetId: courier, intensity: 1 })).toThrow(/missing reaction binding: depot/i);
  expect(world.inspect.list()).toEqual(before);
  expect(world.audit.records().some(r => r.status === 'allocated' || r.status === 'subscribed')).toBe(false);
  expect(world.interact({ actorId: courier, targetId: sponsor, random: () => 0 }).executed).toBe(true);
});

it('resolves the same rule against each issuing composition when two pledges share an executor', () => {
  const { world, courier, sponsor, west, east } = setup();
  const other = world.createCharacter({ definitionId: person.id, position: { x: 2, y: 0 }, interactions: [{ event: 'promise' }] }).id;
  for (const targetId of [west, east]) world.createRelation({ definitionId: 'depotFor', sourceId: other, targetId, intensity: 1 });
  expect(world.interact({ actorId: courier, targetId: sponsor, random: () => 0 }).executed).toBe(true);
  expect(world.interact({ actorId: courier, targetId: other, random: () => 0.9 }).executed).toBe(true);
  expect(world.command({ eventId: 'supply', actorId: sponsor, targetId: courier }).executed).toBe(true);
  const credits = () => world.query.relations({ definitionId: 'credit', targetId: courier }).map(r => [r.sourceId, r.intensity]);
  expect(world.command({ eventId: 'deliver', actorId: courier, targetId: east }).executed).toBe(true);
  expect(credits()).toEqual([[other, 7]]);
  expect(world.command({ eventId: 'deliver', actorId: courier, targetId: west }).executed).toBe(true);
  expect(credits()).toEqual([[other, 7], [sponsor, 7]]);
});

it('validates both the reaction binding name and where that comparison may run', () => {
  const engine = createEngine();
  engine.registerDefinitions(definitions);
  expect(() => engine.registerDefinitions({ compositions: [{
    ...pledge, id: 'missingParameter', parameters: { sponsor: { kind: 'character' }, subscriber: { kind: 'character' } },
  }] })).toThrow(/missing reaction binding: depot/i);
  const inCommand: EventDefinition = {
    ...definitions.events![1], id: 'badCommand', conditions: [{ type: 'sameInstance', left: 'actor', right: { binding: 'depot' } }],
  };
  expect(() => engine.registerDefinitions({ events: [inCommand] })).toThrow(/binding comparison requires a reaction/i);
  for (const malformed of [
    { type: 'sameInstance', left: { binding: 'depot', typo: true }, right: 'target' },
    { type: 'sameInstance', left: { binding: '' }, right: 'target' },
    { type: 'sameInstance', left: 'actor', right: 'target', negate: 'false' },
  ]) {
    expect(() => engine.registerDefinitions({ reactions: [{ ...depositRule, id: 'invalid', when: [malformed as unknown as Condition] }] })).toThrow();
  }
  expect(Object.hasOwn(engine.definitions.compositions, 'missingParameter')).toBe(false);
  expect(Object.hasOwn(engine.definitions.events, 'badCommand')).toBe(false);
  expect(Object.hasOwn(engine.definitions.reactions, 'invalid')).toBe(false);
});
