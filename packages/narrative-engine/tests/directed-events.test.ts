import { expect, it } from 'vitest';
import { createEngine, type DefinitionBatch, type EventDefinition, type Operation, type ReactionDefinition, type RelationDefinition } from '@origin-gates/narrative-engine';

const feedback = { color: '#ffffff', durationMs: 0, message: 'OK' };
function event(id: string, operations: Operation[] = []): EventDefinition {
  return { id, conditions: [], outcomes: [{ id: 'ok', weight: 1, operations, feedback }] };
}
const edge: RelationDefinition = {
  id: 'edge', name: 'Edge', unique: true, sourceKinds: ['character'], targetKinds: ['character'],
  intensity: { min: 0, max: 8 }, reactions: [],
};
function setup(definitions: DefinitionBatch) {
  const engine = createEngine();
  engine.registerDefinitions({
    characters: [{ id: 'unit', name: 'Unit', maxHp: 2, color: '#aaaaaa' }],
    ...definitions,
  });
  const world = engine.createWorld({ map: [['land', 'land', 'land']], player: { definitionId: 'unit', position: { x: 0, y: 0 } } });
  const a = world.createCharacter({ definitionId: 'unit', position: { x: 1, y: 0 } }).id;
  const b = world.createCharacter({ definitionId: 'unit', position: { x: 2, y: 0 } }).id;
  return { world, a, b };
}

it('emits once per declared fact type on the actual live-to-dead transition, for any actor', () => {
  const strike: EventDefinition = {
    id: 'contact', conditions: ['adjacent'],
    emits: [
      { type: 'contact' }, { type: 'ended', on: 'targetDeath' }, { type: 'ended', on: 'targetDeath' },
      { type: 'exchange', on: 'transferApplied' },
    ],
    outcomes: [
      { id: 'changed', weight: 1, operations: [{ type: 'damage', amount: 1 }], feedback },
      { id: 'unchanged', weight: 1, operations: [], feedback },
    ],
  };
  const { world, a, b } = setup({ events: [strike] });
  const run = (roll: number) => world.command({ eventId: strike.id, actorId: a, targetId: b, random: () => roll });
  const fact = (type: string) => ({ type, actorId: a, targetId: b });
  expect(run(0.75)).toMatchObject({ targetHp: 2, facts: [fact('contact')] });
  expect(run(0)).toMatchObject({ targetHp: 1, facts: [fact('contact')] });
  expect(run(0)).toMatchObject({ killed: true, facts: [fact('contact'), fact('ended')] });
  // This deliberately permissive command is admitted again on a dead target.
  expect(run(0)).toMatchObject({ killed: false, facts: [fact('contact')] });
});

const selector = { definitionId: 'edge', from: 'target', to: 'actor' } as const;
it('creates, reads and clamps the addressed edge without touching its inverse', () => {
  const gain = event('gain', [{ type: 'adjustRelation', ...selector, amount: 5 }]);
  const spend = event('spend', [{ type: 'adjustRelation', ...selector, amount: -20 }]);
  const check: EventDefinition = { ...event('check'), conditions: [
    { type: 'compare', left: { source: 'directedRelation', ...selector, ifMissing: -1 }, operator: 'gte', right: 0 },
  ] };
  const required: EventDefinition = { ...event('required'), when: [
    { type: 'compare', left: { source: 'directedRelation', ...selector }, operator: 'gte', right: 0 },
  ] };
  const { world, a, b } = setup({ relations: [edge], events: [gain, spend, check, required] });
  const run = (id: string) => world.command({ eventId: id, actorId: a, targetId: b, random: () => 0 });
  world.createRelation({ definitionId: edge.id, sourceId: a, targetId: b, intensity: 2 });
  expect(run('check')).toMatchObject({ executed: false });
  expect(() => run('required')).toThrow(/missing directed relation/i);
  expect(world.query.relations()).toHaveLength(1);
  run('gain'); run('gain');
  expect(world.query.relations({ sourceId: b })).toMatchObject([{ targetId: a, intensity: 8 }]);
  run('spend');
  expect(run('required').executed).toBe(true);
  expect(world.query.relations({ sourceId: a })).toMatchObject([{ targetId: b, intensity: 2 }]);
  expect(world.query.relations({ sourceId: b })).toMatchObject([{ targetId: a, intensity: 0 }]);
});

it('applies a newly created subscription starting with the next fact occurrence', () => {
  const pulse: EventDefinition = { ...event('signal'), emits: [{ type: 'pulse' }] };
  const detect: ReactionDefinition = {
    id: 'detect', on: 'pulse', when: [{ type: 'sameInstance', left: 'relation.target', right: 'target' }],
    operations: [{ type: 'adjustRelation', definitionId: edge.id, from: 'relation.source', to: 'actor', amount: 1 }],
  };
  const record: ReactionDefinition = {
    id: 'record', on: 'pulse', when: [],
    operations: [{ type: 'setReference', entity: 'relation.source', key: 'recorded', value: 'actor' }],
  };
  const { world, a, b } = setup({
    events: [pulse], reactions: [detect, record],
    relations: [{ ...edge, id: 'antenna', reactions: [detect.id] }, { ...edge, reactions: [record.id] }],
  });
  world.createRelation({ definitionId: 'antenna', sourceId: world.player.id, targetId: b, intensity: 1 });
  const signal = () => world.command({ eventId: 'signal', actorId: a, targetId: b });
  signal();
  expect(world.query.relations({ definitionId: edge.id })).toMatchObject([{ sourceId: world.player.id, targetId: a, intensity: 1 }]);
  expect(world.query.character(world.player.id)!.references.recorded).toBeUndefined();
  signal();
  expect(world.query.character(world.player.id)!.references.recorded).toBe(a);
  expect(world.query.relations({ definitionId: edge.id })).toMatchObject([{ intensity: 2 }]);
});

it('rejects mismatched contextual endpoints even when the missing-value fallback is declared', () => {
  const rule: ReactionDefinition = {
    id: 'observe', on: 'pulse',
    when: [{ type: 'compare', left: { source: 'directedRelation', definitionId: 'charEdge', from: 'relation.source', to: 'actor', ifMissing: 0 }, operator: 'gte', right: 0 }],
    operations: [{ type: 'setReference', entity: 'actor', key: 'flag', value: 'target' }],
  };
  const { world, a, b } = setup({
    factions: [{ id: 'group', name: 'Group' }], reactions: [rule],
    events: [{ ...event('pulse'), emits: [{ type: 'pulse' }] }],
    relations: [{ ...edge, id: 'charEdge' }, { ...edge, id: 'patron', sourceKinds: ['faction'], reactions: [rule.id] }],
  });
  const faction = world.createFaction('group');
  world.createRelation({ definitionId: 'patron', sourceId: faction.id, targetId: b, intensity: 1 });
  expect(() => world.command({ eventId: 'pulse', actorId: a, targetId: b })).toThrow(/Invalid relation participant/);
  expect(world.query.character(a)!.references.flag).toBeUndefined();
  expect(world.query.relations({ definitionId: 'charEdge' })).toEqual([]);
});

it('rejects invalid transition guards, endpoint kinds and ambiguous relation definitions at registration', () => {
  const gain = event('gain', [{ type: 'adjustRelation', ...selector, amount: 2 }]);
  const engine = createEngine();
  expect(() => engine.registerDefinitions({ events: [{ ...gain, emits: [{ type: 's', on: 'unknown' }] } as unknown as EventDefinition], relations: [edge] })).toThrow(/unknown value/);
  expect(() => engine.registerDefinitions({ events: [gain], relations: [{ ...edge, unique: false }] })).toThrow(/unique/);
  expect(() => engine.registerDefinitions({ events: [gain], relations: [{ ...edge, sourceKinds: ['faction'] }] })).toThrow(/incompatible/);
  expect(() => engine.registerDefinitions({ events: [gain] })).toThrow(/missing reference/);
  expect(() => engine.registerDefinitions({ events: [gain], relations: [edge] })).not.toThrow();
});
