import { expect, it } from 'vitest';
import { createEngine, type EventDefinition, type Operation } from '@origin-gates/narrative-engine';

const person = { id: 'carrier', name: 'Carrier', color: '#aabbcc', maxHp: 8 };
const exchange = {
  type: 'transfer',
  message: 'Cannot complete the exchange.',
  legs: [
    { from: 'actor', to: 'target', resource: 'fiber', amount: 2 },
    { from: 'target', to: 'actor', resource: 'clay', amount: 1 },
  ],
} as const;
function event(operations: readonly Operation[]): EventDefinition {
  return { id: 'barter', conditions: [], emits: [{ type: 'exchanged', on: 'transferApplied' }],
    outcomes: [{ id: 'agreed', weight: 1, operations, feedback: { color: '#aaaaaa', durationMs: 0, message: 'Done' } }] };
}
function setup(payer: Record<string, number>, stock: Record<string, number>) {
  const engine = createEngine();
  engine.registerDefinitions({ characters: [person], events: [event([exchange])], compositions: [{
    id: 'station', characters: [{ key: 'peer', definitionId: person.id, position: { x: 0, y: 0 }, resources: stock, interactions: [{ event: 'barter' }] }],
  }] });
  const world = engine.createWorld({ map: [['land', 'land']], player: { definitionId: person.id, position: { x: 0, y: 0 }, resources: payer } });
  const station = world.instantiateComposition({ definitionId: 'station', origin: { x: 1, y: 0 } });
  const peer = station.resolve('peer').id;
  const deal = () => world.interact({ actorId: world.player.id, targetId: peer, random: () => 0 });
  const balances = () => world.query.characters().map(character => character.resources);
  world.audit.clear();
  return { world, balances, deal, peer };
}

it('conserves both resources, publishes a transfer fact and audits the four balance changes', () => {
  const { world, balances, deal, peer } = setup({ fiber: 2 }, { clay: 1 });
  const before = balances();
  expect(Object.isFrozen(before[0])).toBe(true);
  expect(deal()).toMatchObject({ executed: true, facts: [{ type: 'exchanged', actorId: world.player.id, targetId: peer }] });
  expect(balances()).toEqual([{ fiber: 0, clay: 1 }, { fiber: 2, clay: 0 }]);
  expect(before).toEqual([{ fiber: 2 }, { clay: 1 }]);
  const mutations = world.audit.records().filter(r => r.category === 'mutation');
  expect(mutations).toHaveLength(4);
  expect(mutations.map(r => [r.instanceIds[0], r.data])).toContainEqual([world.player.id, { property: 'resources.fiber', before: 2, after: 0, operation: 'transfer' }]);
  expect(mutations.every(r => r.traceId === mutations[0].traceId)).toBe(true);
  expect(deal()).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(balances()).toEqual([{ fiber: 0, clay: 1 }, { fiber: 2, clay: 0 }]);
});

const refusedDeals: { cause: string; payer: Record<string, number>; stock: Record<string, number> }[] = [
  { cause: 'unaffordable payment', payer: { fiber: 1 }, stock: { clay: 1 } },
  { cause: 'missing stock on second leg', payer: { fiber: 2 }, stock: {} },
  { cause: 'unsafe destination on second leg', payer: { fiber: 2, clay: Number.MAX_SAFE_INTEGER }, stock: { clay: 1 } },
];
it.each(refusedDeals)('refuses $cause without taking payment, mutating stock or emitting a fact', ({ payer, stock }) => {
  const { world, balances, deal } = setup(payer, stock);
  const before = balances();
  expect(deal()).toEqual({ executed: false, reason: 'transferUnavailable', message: exchange.message });
  expect(balances()).toEqual(before);
  expect(world.audit.records().some(r => r.category === 'mutation' || r.category === 'fact')).toBe(false);
  expect(world.audit.records().some(r => r.category === 'operation' && r.status === 'rejected')).toBe(true);
});

it('rejects a self-deal even when actor and target role names differ', () => {
  const { world, balances } = setup({ fiber: 3, clay: 4 }, {});
  const result = world.command({ eventId: 'barter', actorId: world.player.id, targetId: world.player.id, random: () => 0 });
  expect(result).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(balances()).toEqual([{ fiber: 3, clay: 4 }, {}]);
});

it('owns opening balances independently of mutable caller input, worlds and public views', () => {
  const payer = { fiber: 2 }; const stock = { clay: 1 };
  const a = setup(payer, stock); const b = setup(payer, stock);
  payer.fiber = 50; stock.clay = 30;
  expect(Reflect.set(a.balances()[0], 'fiber', 999)).toBe(false);
  a.deal();
  expect(b.balances()).toEqual([{ fiber: 2 }, { clay: 1 }]);
  expect(a.balances()).toEqual([{ fiber: 0, clay: 1 }, { fiber: 2, clay: 0 }]);
});

it('rejects malformed starting resources during composition registration and before individual allocation', () => {
  const { world } = setup({}, {});
  const before = world.inspect.list();
  const invalidBalances: Record<string, number>[] = [{ bad: -1 }, { bad: 2.5 }, { bad: Number.MAX_SAFE_INTEGER + 1 }, { constructor: 1 }, { '': 1 }];
  for (const resources of invalidBalances) {
    expect(() => world.createCharacter({ definitionId: person.id, position: { x: 0, y: 0 }, resources })).toThrow();
    expect(() => world.registerDefinitions({ compositions: [{ id: 'bad', characters: [{ key: 'one', definitionId: person.id, position: { x: 0, y: 0 }, resources }] }] })).toThrow();
  }
  expect(world.inspect.list()).toEqual(before);
  expect(world.definitions.compositions).not.toHaveProperty('bad');
});

it('rejects ambiguous, unsafe and partial-execution agreements before registering them', () => {
  const leg = exchange.legs[0];
  const malformed = [
    { ...exchange, legs: [] }, { ...exchange, legs: [leg, { ...leg, from: 'target', to: 'actor' }] },
    { ...exchange, legs: [{ ...leg, amount: 0 }] }, { ...exchange, legs: [{ ...leg, amount: 0.5 }] },
    { ...exchange, legs: [{ ...leg, amount: Number.MAX_SAFE_INTEGER + 1 }] },
    { ...exchange, legs: [{ ...leg, resource: '__proto__' }] },
    { ...exchange, legs: [{ ...leg, from: 'other' }] }, { ...exchange, legs: [{ ...leg, to: 'actor' }] },
  ];
  const engine = createEngine();
  for (const operation of malformed) {
    expect(() => engine.registerDefinitions({ events: [event([operation as Operation])] })).toThrow();
  }
  expect(() => engine.registerDefinitions({ events: [event([{ type: 'damage', amount: 1 }, exchange])] })).toThrow(/only outcome operation/);
  expect(() => engine.registerDefinitions({ reactions: [{ id: 'wrong', on: 'anything', when: [], operations: [exchange] }] })).toThrow(/command outcome/);
  expect(Object.keys(engine.definitions.events)).toEqual([]);
});
