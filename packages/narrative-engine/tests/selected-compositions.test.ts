import { expect, it, vi } from 'vitest';
import { createEngine, type DefinitionBatch, type EventDefinition, type Operation } from '@origin-gates/narrative-engine';

const choose = { choose: { from: 'target', relation: 'interest', alive: true } } as const;
const open = { type: 'instantiateComposition', definitionId: 'record', bindings: { client: 'target', visitor: 'actor', subject: choose }, message: 'No subject.' } as const;
const feedback = { color: '#ffffff', message: 'OK', durationMs: 0 };
function event(id: string, operations: readonly Operation[]): EventDefinition {
  return { id, conditions: [], outcomes: [{ id: 'done', weight: 1, operations, feedback }] };
}
const definitions: DefinitionBatch = {
  characters: [{ id: 'person', name: 'Person', color: '#778899', maxHp: 1 }],
  relations: [
    { id: 'interest', name: 'Interest', sourceKinds: ['character'], targetKinds: ['character'], unique: false, reactions: [] },
    { id: 'watch', name: 'Watch', sourceKinds: ['character'], targetKinds: ['character'], unique: true, reactions: ['hear'] },
  ],
  reactions: [{ id: 'hear', on: 'signal', when: [], operations: [] }],
  compositions: [{
    id: 'record', parameters: { client: { kind: 'character' }, visitor: { kind: 'character' }, subject: { kind: 'character' } },
    relations: [{ definitionId: 'watch', source: { parameter: 'visitor' }, target: { parameter: 'subject' }, intensity: 1 }],
  }],
  events: [{ ...event('open', [open]), emits: [{ type: 'opened' }] }, event('remove', [{ type: 'damage', amount: 1 }])],
};
function setup() {
  const engine = createEngine();
  engine.registerDefinitions(definitions);
  const world = engine.createWorld({ map: [['land', 'land', 'land', 'land']], player: { definitionId: 'person', position: { x: 0, y: 0 } } });
  const actor = world.player.id;
  const client = world.createCharacter({ definitionId: 'person', position: { x: 1, y: 0 }, interactions: [{ event: 'open' }] }).id;
  const a = world.createCharacter({ definitionId: 'person', position: { x: 2, y: 0 } }).id;
  const b = world.createCharacter({ definitionId: 'person', position: { x: 3, y: 0 } }).id;
  const link = (from: string, to: string) => world.createRelation({ definitionId: 'interest', sourceId: from, targetId: to, intensity: 1 });
  const accept = (random: () => number) => world.interact({ actorId: actor, targetId: client, random });
  const remove = (id: string) => world.command({ actorId: actor, targetId: id, eventId: 'remove', random: () => 0 });
  return { world, actor, client, a, b, link, accept, remove };
}

it('discovers distinct outgoing characters in first-edge order; all previews are silent and do not draw', () => {
  const { world, actor, client, a, b, link, remove } = setup();
  link(client, b); link(a, client); link(client, a); link(client, b);
  const candidates = (alive?: boolean) => world.query.candidates(client, { relation: 'interest', alive });
  world.audit.clear();
  const random = vi.spyOn(Math, 'random');
  try {
    const initial = candidates(true);
    expect(initial.map(c => c.id)).toEqual([b, a]);
    expect(Object.isFrozen(initial)).toBe(true);
    expect(Object.isFrozen(initial[0].position)).toBe(true);
    expect(world.query.interaction(actor, client)).toEqual({ eventId: 'open' });
    expect(world.query.compositions()).toEqual([]);
    expect(random).not.toHaveBeenCalled();
    expect(world.audit.records()).toEqual([]);
    remove(b);
    expect(candidates(true).map(c => c.id)).toEqual([a]);
    expect(candidates(false).map(c => c.id)).toEqual([b]);
    expect(candidates().map(c => c.id)).toEqual([b, a]);
    expect(initial[0].alive).toBe(true);
  } finally { random.mockRestore(); }
});

it.each([{ sample: 0, index: 0 }, { sample: 0.999, index: 1 }])('binds the chosen concrete identity for sample $sample and keeps it after eligibility changes', ({ sample, index }) => {
  const { world, actor, client, a, b, link, accept, remove } = setup();
  link(client, b); link(client, a); link(client, b);
  const random = vi.fn().mockReturnValueOnce(0.37).mockReturnValueOnce(sample);
  world.audit.clear();
  expect(accept(random)).toMatchObject({ executed: true, facts: [{ type: 'opened', actorId: actor, targetId: client }] });
  expect(random).toHaveBeenCalledTimes(2);
  const subject = [b, a][index];
  const filter = { definitionId: 'record', bindings: { client, visitor: actor, subject } };
  const [record] = world.query.compositions(filter);
  expect(record.bindings).toEqual(filter.bindings);
  expect(Object.isFrozen(record.bindings)).toBe(true);
  expect(world.query.compositions({ bindings: { client: actor } })).toEqual([]);
  expect(world.query.compositions({ definitionId: 'other' })).toEqual([]);
  const audit = world.audit.records();
  const declared = audit.find(r => r.category === 'operation' && r.phase === 'start' && (r.data as {operation?: Operation}).operation?.type === 'instantiateComposition');
  const factory = audit.find(r => r.category === 'composition' && r.phase === 'start');
  expect(declared).toBeDefined();
  expect(factory?.parentId).toBe(declared!.id);
  expect(factory?.traceId).toBe(declared!.traceId);
  remove(subject);
  expect(world.query.compositions(filter)).toEqual([record]);
  expect(world.query.characters()).toHaveLength(4);
});

it('rejects an empty set without allocations, subscriptions or emitted facts and skips a candidate draw for a singleton', () => {
  const { world, actor, client, a, link, accept } = setup();
  link(a, client);
  const before = world.inspect.list();
  world.audit.clear();
  const random = vi.fn(() => 0.4);
  expect(accept(random)).toEqual({ executed: false, reason: 'noEligibleCandidate', message: 'No subject.' });
  expect(random).toHaveBeenCalledTimes(1); // Existing weighted outcome selection.
  expect(world.inspect.list()).toEqual(before);
  expect(world.audit.records().some(r => r.category === 'fact' || r.category === 'instance' || r.status === 'subscribed')).toBe(false);
  link(client, a);
  expect(accept(random).executed).toBe(true);
  expect(random).toHaveBeenCalledTimes(2);
  expect(world.query.compositions()[0].bindings).toEqual({ subject: a, client, visitor: actor });
});

it('rejects out-of-range draws and preparation conflicts before publishing anything', () => {
  const { world, actor, client, a, b, link, accept } = setup();
  link(client, a); link(client, b);
  world.createRelation({ definitionId: 'watch', sourceId: actor, targetId: a, intensity: 1 });
  const before = world.inspect.list();
  world.audit.clear();
  for (const value of [-0.1, 1, Infinity, NaN]) {
    expect(() => accept(vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(value))).toThrow(/random sample/i);
  }
  expect(() => accept(() => 0)).toThrow(/duplicate directional relation/i);
  expect(world.inspect.list()).toEqual(before);
  expect(world.audit.records().some(r => r.category === 'instance' || r.status === 'subscribed' || r.category === 'fact')).toBe(false);
});

it.each([false, true])('rechecks the living candidates after consumer RNG changes the world (remove all: %s)', all => {
  const { world, client, a, b, link, accept, remove } = setup();
  link(client, a); link(client, b);
  world.audit.clear();
  const random = vi.fn().mockReturnValueOnce(0).mockImplementationOnce(() => {
    remove(a);
    if (all) remove(b);
    return 0;
  });
  expect(accept(random).executed).toBe(!all);
  expect(world.query.compositions().map(c => c.bindings.subject)).toEqual(all ? [] : [b]);
  expect(world.audit.records().filter(r => r.status === 'subscribed')).toHaveLength(all ? 0 : 1);
  expect(world.query.relations({ definitionId: 'watch' })).toHaveLength(all ? 0 : 1);
});

it('validates candidate/filter categories, exact parameter names, context and operation exclusivity at registration', () => {
  const { world, client } = setup();
  const invalid = [
    { ...open, definitionId: 'missing' },
    { ...open, bindings: { ...open.bindings, extra: 'actor' } },
    { ...open, bindings: { subject: choose } },
    { ...open, bindings: { ...open.bindings, subject: { choose: { ...choose.choose, relation: 'missing' } } } },
    { ...open, bindings: { ...open.bindings, subject: { choose: { ...choose.choose, alive: 'yes' } } } },
    { ...open, bindings: { ...open.bindings, visitor: choose } },
  ];
  for (const op of invalid) expect(() => world.registerDefinitions({ events: [event('bad', [op as Operation])] })).toThrow();
  expect(() => world.registerDefinitions({ events: [event('bad', [{ type: 'damage', amount: 1 }, open])] })).toThrow();
  expect(() => world.registerDefinitions({ reactions: [{ id: 'bad', on: 'signal', when: [], operations: [open] }] })).toThrow();
  expect(() => world.registerDefinitions({
    events: [event('bad', [{ ...open, definitionId: 'wrong' }])],
    compositions: [{ id: 'wrong', parameters: { client: { kind: 'faction' }, visitor: { kind: 'character' }, subject: { kind: 'character' } } }],
  })).toThrow(/character/);
  expect(world.definitions.events.bad).toBeUndefined();
  expect(() => world.query.candidates('unknown', { relation: 'interest' })).toThrow();
  expect(() => world.query.candidates(client, { relation: 'missing' })).toThrow();
});
