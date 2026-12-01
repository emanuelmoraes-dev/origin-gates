import { expect, it } from 'vitest';
import {
  actor, compileDefinitions, compositionConfig, compositionOf, createAuthoringModule, createEngine, currentRelation,
  defineState, instantiate, matchingComposition, parameter, relationIntensity, stateAt, target,
  type AuthoredDefinition, type CompositionAuthor, type DefinitionBatch,
} from '@origin-gates/narrative-engine';

const person = { id: 'person', name: 'Person', color: '#ffffff', maxHp: 10 };
const feedback = { color: '#ffffff', durationMs: 0, message: 'OK' };
const flags = defineState({ done: { type: 'boolean', initial: false } });
const map = [['land', 'land', 'land']] as const;
const config = { map, player: { definitionId: person.id, position: { x: 0, y: 0 } } };

it('distinguishes same-named parameters by owner in recipes, conditions, event bindings and external mounting', () => {
  const author = createAuthoringModule('assignments');
  const guest = parameter('guest', 'character');
  const visitor = parameter('guest', 'character');
  let relation!: AuthoredDefinition<'relations'>;
  const first = author.composition('first', (scope, local) => {
    scope.parameter(guest);
    const status = stateAt(guest.captured(), flags).done;
    relation = local.relation('watch', (_self, own) => ({
      name: 'Watch', unique: true, sourceKinds: ['composition'], targetKinds: ['character'],
      reactions: [own.reaction('pulse', { on: 'pulse', when: [], operations: [status.set(true)] })],
    }));
    scope.relation({ definition: relation, source: scope.self, target: guest, intensity: 1 });
  });
  const second = author.composition('second', scope => {
    scope.parameter(visitor);
  });
  expect(() => instantiate(second, [guest.bind(actor)])).toThrow(/Parameter "guest" does not belong to assignments\/compositions\/second/);
  expect(() => matchingComposition(first, [visitor.bind(actor)])).toThrow(/does not belong/);
  expect(() => matchingComposition(first, [guest.bind(actor), guest.bind(target)])).toThrow(/Duplicate binding/);
  expect(() => compositionConfig(second, { origin: { x: 0, y: 0 } }, [guest.external('root#player')])).toThrow(/does not belong/);
  expect(() => author.composition('reuse', scope => { scope.parameter(guest); })).toThrow(/already belongs to/);
  let saved!: CompositionAuthor;
  author.composition('completed', scope => { saved = scope; });
  expect(() => saved.parameter(parameter('late', 'character'))).toThrow(/has finished/);

  const foreign = author.composition('foreign', scope => {
    const other = scope.parameter('guest', 'character');
    scope.relation({ definition: relation, source: scope.self, target: other, intensity: 1 });
  });
  const engine = createEngine();
  expect(() => engine.registerDefinitions(compileDefinitions([foreign]))).toThrow(/Wrong reaction composition: expected assignments\/compositions\/first/);
  expect(engine.definitions.compositions[first.id]).toBeUndefined();
  const batch = compileDefinitions([first, second]);
  engine.registerDefinitions({ ...batch, characters: [{ ...person, state: flags }], events: [{
    id: 'pulse', emits: [{ type: 'pulse' }], conditions: [], outcomes: [{ id: 'ok', weight: 1, feedback, operations: [] }],
  }] });
  const world = engine.createWorld(config);
  world.instantiateComposition(compositionConfig(first, { origin: { x: 1, y: 0 } }, [guest.external('root#player')]));
  world.instantiateComposition(compositionConfig(second, { origin: { x: 2, y: 0 } }, [visitor.external('root#player')]));
  world.command({ eventId: 'pulse', actorId: world.player.id, targetId: world.player.id, random: () => 0 });
  expect(world.query.state(world.player.id).done).toBe(true);
  expect(world.query.compositions().map(composition => composition.bindings.guest)).toEqual([world.player.id, world.player.id]);

  if (false) {
    // @ts-expect-error A composition reference cannot supply a character parameter.
    guest.bind(compositionOf(target));
    // @ts-expect-error A composition parameter cannot use a character source.
    parameter('issue', 'composition').bind(actor);
  }
});

it('resolves context by explicit bindings and rejects ambiguity instead of choosing an instance', () => {
  const author = createAuthoringModule('matching');
  const member = parameter('member', 'character');
  const record = author.composition('record', scope => {
    scope.parameter(member);
    scope.state(flags);
  });
  const here = matchingComposition(record, [member.bind(actor)]);
  const state = stateAt(here, flags);
  const event = author.event('complete', {
    when: [state.done.isEqual(false)], conditions: [],
    outcomes: [{ id: 'ok', weight: 1, feedback, operations: [state.done.set(true)] }],
  });
  const engine = createEngine();
  engine.registerDefinitions({ ...compileDefinitions([event]), characters: [person] });
  const world = engine.createWorld(config);
  const run = () => world.command({ eventId: event.id, actorId: world.player.id, targetId: world.player.id, random: () => 0 });
  expect(run()).toMatchObject({ executed: false, reason: 'stateEquals' });
  const assembly = compositionConfig(record, { origin: { x: 0, y: 0 } }, [member.external(world.player.id)]);
  const first = world.instantiateComposition(assembly);
  expect(run().executed).toBe(true);
  expect(world.query.state(first.id).done).toBe(true);
  const second = world.instantiateComposition(assembly);
  expect(() => run()).toThrow(/Ambiguous composition match/);
  expect(world.query.state(second.id).done).toBe(false);
  const before = world.definitions;
  expect(() => world.registerDefinitions({ events: [{
    id: 'bad', conditions: [{
      type: 'stateEquals', state: { owner: { matchingComposition: record.id, bindings: { member: 'actor' } }, key: 'typo' }, value: true,
    }], outcomes: [{ id: 'ok', weight: 1, feedback, operations: [] }],
  }] })).toThrow(/Unknown narrative state property "typo"/);
  expect(world.definitions).toBe(before);
});

it('uses canonical numeric equality in a subscription and audits state on the enrolled relation', () => {
  const author = createAuthoringModule('link-state');
  const state = stateAt(currentRelation, flags);
  const contact = author.relation('contact', (_self, own) => ({
    name: 'Contact', unique: true, sourceKinds: ['character'], targetKinds: ['character'], state: flags,
    reactions: [own.reaction('notice', { on: 'contact', when: [relationIntensity.isEqual(1)], operations: [state.done.set(true)] })],
  }));
  const engine = createEngine();
  const batch = compileDefinitions([contact]);
  const data = JSON.parse(JSON.stringify(batch)) as DefinitionBatch;
  expect(data.reactions?.[0].when).toEqual([{ type: 'compare', left: { source: 'relationIntensity' }, operator: 'eq', right: 1 }]);
  engine.registerDefinitions({ ...data, characters: [person], events: [{
    id: 'signal', emits: [{ type: 'contact' }], conditions: [], outcomes: [{ id: 'ok', weight: 1, operations: [], feedback }],
  }] });
  const world = engine.createWorld(config);
  const receiver = world.createCharacter({ definitionId: person.id, position: { x: 1, y: 0 } });
  const sourceId = world.player.id;
  const one = world.createRelation({ definitionId: contact.id, sourceId, targetId: receiver.id, intensity: 1 });
  const two = world.createRelation({ definitionId: contact.id, sourceId: receiver.id, targetId: sourceId, intensity: 2 });
  world.command({ eventId: 'signal', actorId: sourceId, targetId: receiver.id, random: () => 0 });
  expect(world.query.state(one.id)).toEqual({ done: true });
  expect(world.query.state(two.id)).toEqual({ done: false });
  expect(world.query.relations().map(link => link.intensity)).toEqual([1, 2]);
});

it('derives private IDs from the owning declaration and keeps published IDs explicit', () => {
  const author = createAuthoringModule('hierarchy');
  const greet = { conditions: [], outcomes: [{ id: 'ok', weight: 1, feedback, operations: [] }] };
  const make = (name: string) => author.character(name, own => ({ ...person, interactions: [own.event('greet', greet)] }));
  const east = make('east');
  const west = make('west');
  const north = author.character({ id: 'published-north' }, own => ({
    ...person, interactions: [own.event('greet', greet), own.event({ id: 'published-command' }, greet)],
  }));
  const ids = (roots: AuthoredDefinition[]) => compileDefinitions(roots).events!.map(event => event.id).sort();
  expect(ids([east, west, north])).toEqual([
    'hierarchy/characters/@published-north/events/greet',
    'hierarchy/characters/east/events/greet',
    'hierarchy/characters/west/events/greet',
    'published-command',
  ]);
  expect(ids([north, west, east])).toEqual(ids([east, west, north]));
});
