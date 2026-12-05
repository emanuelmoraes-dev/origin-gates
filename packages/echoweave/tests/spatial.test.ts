import { expect, it } from 'vitest';
import { createEngine, type EventDefinition, type Position } from '@echoweave/engine';

const visitor = { id: 'visitor', name: 'Viajante', color: '#ffff00', maxHp: 20 };
const marker = { id: 'marker', name: 'Marco', color: '#aaaaaa', maxHp: 10 };
const feedback = { color: '#ffffff', durationMs: 0, message: 'Travessia' };
const map = [['land', 'land', 'land'], ['land', 'water', 'land']] as const;
const landing = { x: 0, y: 0, space: 'island' };
const bridge = (to: Position): EventDefinition => ({
  id: 'cross', conditions: ['actorAlive', 'targetAlive', 'adjacent'], emits: [{ type: 'crossed' }],
  outcomes: [{
    id: 'crossed', weight: 1, feedback,
    operations: [{ type: 'relocate', entity: 'actor', to, message: 'Desembarque indisponível.' }],
  }],
});

function setup(to: Position = landing) {
  const engine = createEngine();
  engine.registerDefinitions({
    characters: [visitor, { ...marker, interactions: [{ event: 'cross' }] }],
    events: [bridge(to)],
    compositions: [{ id: 'site', characters: [{ key: 'marker', definitionId: marker.id, position: { x: 1, y: 0 } }] }],
  });
  const start = { x: 0, y: 0 };
  const config = {
    map, spaces: { island: [['land', 'land', 'water'], ['land', 'land', 'land']] } as const,
    player: { definitionId: visitor.id, position: start, resources: { rope: 1 } },
  };
  const world = engine.createWorld({ ...config, audit: { enabled: true } });
  const actorId = world.player.id;
  const original = world.createCharacter({ definitionId: marker.id, position: { x: 1, y: 0 } });
  return { engine, config, world, start, actorId, original };
}

it('keeps one registry across maps and scopes adjacency, blocking and walkability to the active space', () => {
  const { world, start, actorId, original } = setup();
  const local = world.createCharacter({ definitionId: marker.id, position: { x: 0, y: 1 } });
  const remote = world.createCharacter({ definitionId: marker.id, position: { x: 1, y: 0, space: 'island' } });
  expect(world.mapFor()).toBe(world.map);
  expect(Object.isFrozen(world.mapFor('island')[0])).toBe(true);
  expect(world.query.adjacent(actorId).map(item => item.id)).toEqual([original.id, local.id]);
  expect(world.interact({ actorId, targetId: remote.id })).toMatchObject({ executed: false, reason: 'adjacent' });
  const before = world.query.character(actorId)!;
  expect(world.interact({ actorId, targetId: original.id })).toMatchObject({
    executed: true, facts: [{ type: 'crossed', actorId, targetId: original.id }],
  });
  expect(world.query.character(actorId)).toEqual({ ...before, position: landing });
  expect(world.query.adjacent(actorId).map(item => item.id)).toEqual([remote.id]);
  expect(world.move(actorId, 1, 0)).toBe(false);
  expect(world.move(actorId, 0, 1)).toBe(true);
  expect(world.move(actorId, 1, 0)).toBe(true);
  expect(world.query.character(actorId)!.position).toEqual({ x: 1, y: 1, space: 'island' });
  expect(world.query.character(original.id)!.position).toEqual({ x: 1, y: 0 });
  expect(world.audit.records()).toContainEqual(expect.objectContaining({
    category: 'mutation', instanceIds: [actorId], status: 'applied',
    data: expect.objectContaining({ property: 'position', before: start, after: landing, operation: 'relocate' }),
  }));
});

it.each([
  { x: 2, y: 0, space: 'island' },
  { x: 3, y: 0, space: 'island' },
  { x: 1, y: 0, space: 'island' },
  { x: 0, y: 0 },
])('refuses water, bounds, living occupants and an unchanged position without emitting a fact (%j)', to => {
  const { world, start, actorId, original } = setup(to);
  world.createCharacter({ definitionId: marker.id, position: { x: 1, y: 0, space: 'island' } });
  expect(world.interact({ actorId, targetId: original.id })).toEqual({
    executed: false, reason: 'destinationUnavailable', message: 'Desembarque indisponível.',
  });
  expect(world.query.character(actorId)!.position).toEqual(start);
  expect(world.audit.records().filter(record => record.category === 'fact')).toEqual([]);
});

it('revalidates the original participants after a reentrant draw and can relocate the target in another event', () => {
  const { world, actorId, original } = setup();
  const rejected = world.interact({ actorId, targetId: original.id, random: () => {
    expect(world.move(actorId, 0, 1)).toBe(true);
    return 0;
  } });
  expect(rejected).toMatchObject({ executed: false, reason: 'adjacent' });
  expect(world.query.character(actorId)!.position).toEqual({ x: 0, y: 1 });
  expect(world.audit.records().filter(record => record.category === 'fact')).toEqual([]);
  const send = bridge(landing);
  world.registerDefinitions({ events: [{
    ...send, id: 'send', outcomes: [{ ...send.outcomes[0], operations: [{ type: 'relocate', entity: 'target', to: landing }] }],
  }] });
  expect(world.move(actorId, 0, -1)).toBe(true);
  expect(world.command({ actorId, targetId: original.id, eventId: 'send' })).toMatchObject({ executed: true });
  expect(world.query.character(original.id)!.position).toEqual(landing);
  expect(world.query.character(actorId)!.position).toEqual({ x: 0, y: 0 });
});

it('inherits a composition space and rejects an unknown map or local overlap without allocating instances', () => {
  const { world, engine, config } = setup();
  const site = world.instantiateComposition({ definitionId: 'site', origin: landing });
  expect(world.query.character(site.resolve('marker').id)!.position).toEqual({ x: 1, y: 0, space: 'island' });
  const instances = world.inspect.list();
  expect(() => world.instantiateComposition({ definitionId: 'site', origin: landing })).toThrow(/overlap/);
  expect(() => world.instantiateComposition({ definitionId: 'site', origin: { ...landing, space: 'missing' } })).toThrow(/Unknown space/);
  expect(() => world.createCharacter({ definitionId: marker.id, position: { ...landing, space: 'missing' } })).toThrow(/Unknown space/);
  expect(() => world.mapFor('constructor')).toThrow(/Unknown space/);
  expect(() => engine.createWorld({ ...config, spaces: { island: [['land'], ['land', 'water']] } })).toThrow(/rectangular/);
  expect(world.inspect.list()).toEqual(instances);
});

it('treats distance across spaces as undefined and validates a relocation declaration before registration', () => {
  const { world, actorId, original } = setup();
  const distant = world.createCharacter({ definitionId: marker.id, position: { x: 1, y: 0, space: 'island' } });
  const threshold: EventDefinition = {
    id: 'threshold',
    conditions: [{ type: 'compare', left: { source: 'distance', from: 'actor', to: 'target' }, operator: 'gte', right: 1 }],
    outcomes: [{ id: 'measured', weight: 1, feedback, operations: [] }],
  };
  world.registerDefinitions({ events: [threshold] });
  expect(world.command({ actorId, targetId: original.id, eventId: threshold.id })).toMatchObject({ executed: true });
  expect(world.command({ actorId, targetId: distant.id, eventId: threshold.id })).toMatchObject({ executed: false, reason: 'compare' });
  const maneuver = bridge(landing);
  expect(() => world.registerDefinitions({ reactions: [{
    id: 'badRelocation', on: 'crossed', when: [], operations: maneuver.outcomes[0].operations,
  }] })).toThrow(/requires a command outcome/);
  expect(() => world.registerDefinitions({ events: [{
    ...maneuver, id: 'mixed', outcomes: [{
      ...maneuver.outcomes[0], operations: [...maneuver.outcomes[0].operations, { type: 'damage', amount: 1 }],
    }],
  }] })).toThrow(/only outcome operation/);
  const { world: invalid, actorId: traveler, original: gate } = setup({ ...landing, space: 'missing' });
  expect(() => invalid.interact({ actorId: traveler, targetId: gate.id })).toThrow(/Unknown space/);
  expect(invalid.query.character(traveler)!.position).toEqual({ x: 0, y: 0 });
  expect(invalid.audit.records().filter(record => record.category === 'fact')).toEqual([]);
});
