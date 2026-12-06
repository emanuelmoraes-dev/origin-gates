import { expect, it } from 'vitest';
import { createEngine, type EventDefinition, type Operation } from '@echoweave/engine';

const character = {
  id: 'citizen', name: 'Cidadã', color: '#aaaaaa', maxHp: 12,
  state: { licensed: { type: 'boolean', initial: false }, force: { type: 'number', initial: 0, max: 12 } },
} as const;
const feedback = { color: '#f7e6a0', durationMs: 0, message: 'Aceito' };
const craft = (operation: Operation): EventDefinition => ({
  id: 'craft', conditions: ['actorAlive', 'adjacent'], emits: [{ type: 'crafted' }],
  outcomes: [{ id: 'applied', weight: 1, operations: [operation], feedback }],
});
const license = {
  type: 'spendResources', entity: 'actor', costs: { ticket: 1, tool: 1 },
  state: { licensed: true, force: 6 }, message: 'Faltam materiais.',
} as const;
const hit: EventDefinition = {
  id: 'hit', conditions: ['actorAlive', 'targetAlive', 'adjacent'],
  emits: [{ type: 'attempt' }, { type: 'damaged', on: 'targetDamaged' }, { type: 'died', on: 'targetDeath' }],
  outcomes: [{ id: 'hit', weight: 1, feedback, operations: [{ type: 'damage', amount: { source: 'stateNumber', entity: 'actor', key: 'force' } }] }],
};
function setup(operation: Operation = license, resources = { ticket: 1, tool: 1 }) {
  const engine = createEngine();
  engine.registerDefinitions({ characters: [character], events: [craft(operation), hit] });
  const world = engine.createWorld({
    map: [['land', 'land', 'water', 'land'], ['land', 'land', 'land', 'land']],
    spaces: { other: [['land', 'land']] }, terrainAccess: { water: { key: 'licensed', value: true } },
    player: { definitionId: character.id, position: { x: 0, y: 0 } },
    audit: { enabled: true },
  });
  const worker = world.createCharacter({ definitionId: character.id, position: { x: 1, y: 0 }, resources });
  const player = world.player.id;
  const work = (random = () => 0) => world.command({ actorId: worker.id, targetId: player, eventId: 'craft', random });
  return { world, worker, player, work };
}

it('spends several resources and changes a concrete character, enabling its scoped movement', () => {
  const { world, worker, player, work } = setup();
  const other = world.createCharacter({ definitionId: character.id, position: { x: 0, y: 0, space: 'other' } });
  expect(world.query.distance(worker.id, player)).toBe(1);
  expect(world.query.distance(worker.id, other.id)).toBeUndefined();
  expect(world.move(worker.id, 1, 0)).toBe(false);
  const before = world.query.character(worker.id)!;
  expect(work()).toMatchObject({ executed: true, facts: [{ type: 'crafted', actorId: worker.id, targetId: player }] });
  expect(before.state).toEqual({ licensed: false, force: 0 });
  expect(world.query.character(worker.id)).toMatchObject({
    resources: { ticket: 0, tool: 0 }, state: { licensed: true, force: 6 },
  });
  expect(world.query.state(player)).toEqual(before.state);
  expect(world.query.state(other.id)).toEqual(before.state);
  expect(world.move(worker.id, 1, 0)).toBe(true);
  expect(world.move(worker.id, 1, 0)).toBe(true);
  expect(world.move(worker.id, 1, 0)).toBe(false);
  expect(world.audit.records().filter(row => row.category === 'mutation').map(row => row.data)).toEqual(expect.arrayContaining([
    expect.objectContaining({ property: 'state.licensed', before: false, after: true, operation: 'spendResources' }),
    expect.objectContaining({ property: 'resources.ticket', before: 1, after: 0, operation: 'spendResources' }),
  ]));
});

it('refuses insufficient resources and leaves all balances, state and facts untouched', () => {
  const { world, worker, work } = setup(license, { ticket: 1, tool: 0 });
  const before = world.query.character(worker.id);
  world.audit.clear();
  expect(work()).toEqual({ executed: false, reason: 'resourcesUnavailable', message: 'Faltam materiais.' });
  expect(world.query.character(worker.id)).toEqual(before);
  expect(world.audit.records().filter(record => record.category === 'fact' || record.category === 'mutation' && record.status === 'applied')).toEqual([]);
});

it('prepares all state changes before spending anything when a later field is invalid', () => {
  const { world, worker, work } = setup({ ...license, state: { licensed: true, force: 13 } });
  const before = world.query.character(worker.id);
  expect(() => work()).toThrow(/outside its bounds/);
  expect(world.query.character(worker.id)).toEqual(before);
  expect(world.audit.records().some(record => record.category === 'fact')).toBe(false);
});

it('revalidates after the random sample and prevents a reentrant spend from dosing twice', () => {
  const { world, worker, work } = setup();
  expect(work(() => {
    expect(work()).toMatchObject({ executed: true });
    return 0;
  })).toMatchObject({ executed: false, reason: 'resourcesUnavailable' });
  expect(world.query.character(worker.id)!.resources).toEqual({ ticket: 0, tool: 0 });
  expect(world.audit.records().filter(record => record.category === 'fact' && record.status === 'emitted')).toHaveLength(1);
});

it('uses resource balances for selection and emits damage and death only for actual HP changes', () => {
  const { world, worker, player, work } = setup();
  const runHit = () => world.command({ actorId: worker.id, targetId: player, eventId: 'hit' });
  expect(runHit()).toMatchObject({ executed: true, damage: 0, facts: [{ type: 'attempt' }] });
  world.registerDefinitions({ events: [{
    ...craft(license), id: 'check', when: [{ type: 'compare', left: { source: 'resource', entity: 'actor', key: 'ticket' }, operator: 'gte', right: 1 }],
  }] });
  expect(work().executed).toBe(true);
  expect(world.command({ actorId: worker.id, targetId: player, eventId: 'check' })).toMatchObject({ executed: false, reason: 'compare' });
  const first = runHit();
  const second = runHit();
  expect(first).toMatchObject({ executed: true, damage: 6, facts: [{ type: 'attempt' }, { type: 'damaged', actorId: worker.id, targetId: player }] });
  expect(second).toMatchObject({
    executed: true, damage: 6, killed: true,
    facts: [{ type: 'attempt' }, { type: 'damaged' }, { type: 'died', actorId: worker.id, targetId: player }],
  });
  expect(runHit()).toMatchObject({ executed: false, reason: 'targetAlive' });
});

it('validates costs and keeps a fallible spend exclusive to one command outcome', () => {
  const { world } = setup();
  const invalidCosts: Record<string, number>[] = [{}, { ticket: -1 }, { ticket: 0.5 }];
  for (const costs of invalidCosts) {
    expect(() => world.registerDefinitions({ events: [{ ...craft({ ...license, costs }), id: 'invalid' }] })).toThrow(/costs|quantity/);
  }
  expect(() => world.registerDefinitions({ reactions: [{ id: 'consume', on: 'attempt', when: [], operations: [license] }] })).toThrow(/command outcome/);
  const event = craft(license);
  expect(() => world.registerDefinitions({ events: [{
    ...event, id: 'mixed',
    outcomes: [{ ...event.outcomes[0], operations: [license, { type: 'damage', amount: 1 }] }],
  }] })).toThrow(/only outcome operation/);
});
