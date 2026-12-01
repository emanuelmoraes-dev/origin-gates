import { expect, it } from 'vitest';
import {
  actor, compileDefinitions, compositionOf, createAuthoringModule, createEngine, defineState,
  enumeration, stateAt, target, type DefinitionBatch, type Operation, type StateSchema,
} from '@origin-gates/narrative-engine';

const feedback = { color: '#ffffff', durationMs: 0, message: 'OK' };
const visitor = { id: 'visitor', name: 'Visitor', color: '#ffff00', maxHp: 20 };
const choices = defineState({
  status: enumeration(['waiting', 'finished'], 'waiting'),
  visits: { type: 'number', initial: 0, min: 0, max: 2 },
  title: { type: 'string', initial: 'Attendant' },
  hp: { type: 'number', initial: 9 },
});
const defaults = defineState({ opened: { type: 'boolean', initial: false } });
const status = stateAt(target, choices);
const flags = stateAt('world', defaults);
const map = [['land', 'land', 'land']] as const;

it('compiles typed state reads and changes, then publishes readonly snapshots and audited mutations', () => {
  const author = createAuthoringModule('state-example');
  const checkIn = author.event('checkIn', {
    when: [status.status.isEqual('waiting')],
    conditions: ['adjacent'],
    outcomes: [{
      id: 'registered', weight: 1, feedback,
      operations: [status.status.set('finished'), status.visits.increment(1), status.hp.set(3), flags.opened.set(true)],
    }],
  });
  const attendant = author.character('attendant', {
    name: 'Attendant', color: '#aaaaaa', maxHp: 10, state: choices, interactions: [checkIn],
  });
  const batch = compileDefinitions([attendant]);
  expect(batch.events?.[0].outcomes[0].operations[0]).toEqual({
    type: 'setState', state: { owner: 'target', key: 'status' }, value: 'finished',
  });
  expect(Object.isFrozen(batch.characters?.[0].state?.status)).toBe(true);
  const engine = createEngine();
  engine.registerDefinitions({ ...batch, characters: [visitor, ...batch.characters!] });
  const start = (enabled: boolean) => {
    const world = engine.createWorld({ map, player: { definitionId: visitor.id, position: { x: 0, y: 0 } }, state: defaults, audit: { enabled } });
    const host = world.createCharacter({ definitionId: attendant.id, position: { x: 1, y: 0 } });
    const neighbor = world.createCharacter({ definitionId: attendant.id, position: { x: 2, y: 0 } });
    const snapshot = world.query.state(host.id);
    const history = world.audit.records();
    expect(world.query.interaction(world.player.id, host.id)).toEqual({ eventId: checkIn.id });
    expect(world.audit.records()).toEqual(history);
    expect(world.interact({ actorId: world.player.id, targetId: host.id, random: () => 0 }).executed).toBe(true);
    expect(world.query.interaction(world.player.id, host.id)).toBeUndefined();
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(snapshot).toEqual({ status: 'waiting', visits: 0, title: 'Attendant', hp: 9 });
    expect(world.query.state(neighbor.id)).toEqual(snapshot);
    expect(world.query.character(host.id)).toMatchObject({ hp: 10, state: { hp: 3, status: 'finished', visits: 1 } });
    expect(world.diagnostics().state).toEqual({ opened: true });
    return { world, host };
  };
  const on = start(true);
  const off = start(false);
  expect(off.world.inspect.list()).toEqual(on.world.inspect.list());
  expect(off.world.query.state()).toEqual(on.world.query.state());
  expect(off.world.audit.records()).toEqual([]);
  expect(on.world.audit.records().filter(record => record.category === 'mutation')).toEqual(expect.arrayContaining([
    expect.objectContaining({ status: 'applied', instanceIds: [on.host.id], data: expect.objectContaining({
      property: 'state.status', before: 'waiting', after: 'finished',
    }) }),
    expect.objectContaining({ status: 'applied', data: expect.objectContaining({ owner: 'world', property: 'state.opened', after: true }) }),
  ]));
  expect(engine.createWorld({ map, player: { definitionId: visitor.id, position: { x: 0, y: 0 } }, state: defaults }).query.state()).toEqual({ opened: false });
});

const command = (id: string, operations: Operation[]) => ({
  id, conditions: [{ type: 'compare', left: 1, operator: 'eq', right: 1 }] as const,
  outcomes: [{ id: 'ok', weight: 1, feedback, operations }],
});

it.each([
  { units: { type: 'number', initial: Infinity } },
  { units: { type: 'number', initial: 0, min: 1 } },
  { open: { type: 'boolean', initial: 'yes' } },
  { mode: { type: 'enum', values: ['open', 'open'], initial: 'open' } },
  { mode: { type: 'enum', values: ['open'], initial: 'closed' } },
])('rejects invalid schemas before registering any part of a batch (%j)', state => {
  const engine = createEngine();
  const before = engine.definitions;
  const data = { characters: [visitor, { ...visitor, id: 'invalid', state }] } as unknown as DefinitionBatch;
  expect(() => engine.registerDefinitions(data)).toThrow(/finite number|Invalid narrative state/);
  expect(engine.definitions).toBe(before);
});

it('validates dynamically addressed values and fails a bounded increment without inventing rollback for earlier operations', () => {
  const engine = createEngine();
  engine.registerDefinitions({
    characters: [{ ...visitor, state: choices }],
    events: [
      command('badKey', [{ type: 'setState', state: { owner: 'target', key: 'unknown' }, value: 'finished' }]),
      command('badType', [{ type: 'setState', state: { owner: 'target', key: 'visits' }, value: '1' }]),
      command('badEnum', [{ type: 'setState', state: { owner: 'target', key: 'status' }, value: 'open' }]),
      command('badDelta', [
        { type: 'setState', state: { owner: 'target', key: 'title' }, value: 'Changed' },
        { type: 'incrementState', state: { owner: 'target', key: 'visits' }, delta: 3 },
      ]),
    ],
  });
  const world = engine.createWorld({ map, player: { definitionId: visitor.id, position: { x: 0, y: 0 } } });
  const send = (eventId: string) => world.command({ eventId, actorId: world.player.id, targetId: world.player.id, random: () => 0 });
  expect(() => send('badKey')).toThrow(/Unknown narrative state property "unknown"/);
  expect(() => send('badType')).toThrow(/requires a finite number/);
  expect(() => send('badEnum')).toThrow(/requires one of/);
  expect(() => send('badDelta')).toThrow(/outside its bounds/);
  expect(world.query.state(world.player.id)).toEqual({ status: 'waiting', visits: 0, title: 'Changed', hp: 9 });
  expect(world.query.state(world.player.id).unknown).toBeUndefined();
  expect(world.query.state()).toEqual({});
  expect(() => world.query.state('wrong')).toThrow(/Unknown narrative state owner/);
  expect(() => engine.createWorld({ map, player: { definitionId: visitor.id, position: { x: 0, y: 0 } },
    state: { opened: { type: 'boolean', initial: 'bad' } } as unknown as StateSchema })).toThrow(/requires a boolean/);
});

if (false) {
  // @ts-expect-error Unknown keys are not offered by a schema-backed expression.
  status.unknown.set(true);
  // @ts-expect-error The enum retains both values rather than widening to string.
  status.status.set('open');
  // @ts-expect-error Only numeric fields offer increment.
  status.status.increment(1);
  // @ts-expect-error Character identities cannot be compared with compositions.
  actor.isEqual(compositionOf(target));
}
