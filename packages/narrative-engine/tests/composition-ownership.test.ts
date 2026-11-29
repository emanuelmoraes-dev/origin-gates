import { expect, it } from 'vitest';
import { createEngine, type Condition, type EventDefinition, type InstantiateCompositionOperation } from '@origin-gates/narrative-engine';

const capture: InstantiateCompositionOperation = {
  type: 'instantiateComposition', definitionId: 'capture', bindings: { group: { compositionOf: 'target' } },
};
const feedback = { color: '#ffffff', durationMs: 0, message: 'OK' };
const observe = (id: string, condition: Condition): EventDefinition => ({
  id, conditions: [condition], outcomes: [{ id: 'ok', weight: 1, feedback, operations: [] }],
});
const ownership = { type: 'sameInstance', left: { compositionOf: 'actor' }, right: { compositionOf: 'target' } } as const satisfies Condition;
const total = {
  type: 'compare', left: { source: 'relationTotal', definitionId: 'association', endpoint: 'source', participant: { compositionOf: 'target' } },
  operator: 'gte', right: 3,
} as const satisfies Condition;

function setup() {
  const engine = createEngine();
  engine.registerDefinitions({
    characters: [{ id: 'person', name: 'Person', color: '#ffffff', maxHp: 1 }],
    compositions: [
      { id: 'group', characters: [
        { key: 'a', definitionId: 'person', position: { x: 0, y: 0 } },
        { key: 'b', definitionId: 'person', position: { x: 1, y: 0 } },
      ] },
      { id: 'capture', parameters: { group: { kind: 'composition' } } },
    ],
    relations: [{ id: 'association', name: 'Association', unique: true, sourceKinds: ['composition'], targetKinds: ['character'], reactions: [] }],
    events: [
      { id: 'capture', conditions: [], emits: [{ type: 'captured' }], outcomes: [{ id: 'ok', weight: 1, feedback, operations: [capture] }] },
      observe('sameOwner', ownership), observe('distinctOwner', { ...ownership, negate: true }), observe('total', total),
    ],
  });
  const world = engine.createWorld({ map: [['land', 'land', 'land']], player: { definitionId: 'person', position: { x: 0, y: 0 } } });
  const group = world.instantiateComposition({ definitionId: 'group', origin: { x: 1, y: 0 }, key: 'group' });
  const a = world.resolveReference('group#a').id;
  const b = world.resolveReference('group#b').id;
  const run = (eventId: string, actorId: string, targetId: string) => world.command({ eventId, actorId, targetId, random: () => 0 });
  return { world, group, a, b, run };
}

it('captures a composition by structural provenance and refuses an unowned target before allocation', () => {
  const { world, group, a, run } = setup();
  const before = world.inspect.list();
  expect(run('capture', a, world.player.id)).toMatchObject({ executed: false, reason: 'missingCompositionOwner' });
  expect(world.inspect.list()).toEqual(before);
  expect(run('capture', world.player.id, a)).toMatchObject({ executed: true, facts: [{ type: 'captured' }] });
  const [record] = world.query.compositions({ definitionId: 'capture' });
  expect(record.bindings.group).toBe(group.id);
  expect(Object.isFrozen(record.bindings)).toBe(true);
});

it('compares owners and adds only relations at the matching endpoint', () => {
  const { world, group, a, b, run } = setup();
  expect(run('sameOwner', a, b)).toMatchObject({ executed: true });
  expect(run('distinctOwner', a, world.player.id)).toMatchObject({ executed: false });
  expect(run('total', b, a)).toMatchObject({ executed: false });
  world.createRelation({ definitionId: 'association', sourceId: group.id, targetId: a, intensity: 2 });
  expect(run('total', b, a)).toMatchObject({ executed: false });
  world.createRelation({ definitionId: 'association', sourceId: group.id, targetId: b, intensity: 1 });
  expect(run('total', b, a)).toMatchObject({ executed: true });
  expect(run('total', b, world.player.id)).toMatchObject({ executed: false });
});

it('rejects malformed owner references and incompatible categories at registration', () => {
  const { world } = setup();
  expect(() => world.registerDefinitions({ events: [observe('bad', {
    ...total, left: { ...total.left, endpoint: 'target' },
  })] })).toThrow(/incompatible relation total participant/);
  const malformed = { compositionOf: 'target', typo: true } as const;
  expect(() => world.registerDefinitions({ events: [observe('bad', { ...ownership, right: malformed })] }))
    .toThrow(/single compositionOf key/);
  const wrongBinding = { ...capture, bindings: { group: 'target' } } as const;
  expect(() => world.registerDefinitions({ events: [{ ...observe('bad', ownership), outcomes: [{ id: 'ok', weight: 1, feedback, operations: [wrongBinding] }] }] }))
    .toThrow(/accept a character/);
  expect(world.definitions.events.bad).toBeUndefined();
});
