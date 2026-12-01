import { expect, it } from 'vitest';
import {
  compileDefinitions, createAuthoringModule, createEngine,
  type AuthoredCondition, type AuthoredDefinition, type AuthoredSymbol,
} from '@origin-gates/narrative-engine';

const feedback = { color: '#ffffff', durationMs: 0, message: 'Olá' };
const hello = { conditions: ['adjacent'], outcomes: [{ id: 'ok', weight: 1, operations: [], feedback }] } as const;
const citizen = { name: 'Citizen', color: '#aaaaaa', maxHp: 20 };
const tie = { name: 'Tie', unique: true, sourceKinds: ['character'], targetKinds: ['character'], reactions: [] } as const;

it('lowers a composition with a parameter, an inline interaction and an inline reactive relation', () => {
  const author = createAuthoringModule('example/outpost');
  const visitor = { id: 'visitor', name: 'Visitor', color: '#ffffff', maxHp: 10 };
  const watch = author.relation('watch', self => ({
    name: 'Watch', unique: true, sourceKinds: ['composition'], targetKinds: ['character'],
    reactions: [author.reaction('answered', {
      on: 'greeted', when: [],
      operations: [{ type: 'adjustRelation', definitionId: self, from: 'relation.source', to: 'relation.target', amount: 1 }],
    })],
  }));
  const outpost = author.composition('outpost', scope => {
    const guest = scope.parameter('guest', 'character');
    const host = scope.character('host', { position: { x: 0, y: 0 }, definition: author.character('host', {
      name: 'Host', color: '#aaaaaa', maxHp: 20,
      interactions: [author.event('greet', {
        conditions: ['adjacent'], emits: [{ type: 'greeted' }],
        outcomes: hello.outcomes,
      })],
    }) });
    scope.relation({ definition: watch, source: scope.self, target: guest, intensity: 0 });
    scope.relation({ definition: watch, source: scope.self, target: host, intensity: 0 });
  });
  const batch = compileDefinitions([outpost]);
  expect(batch.relations?.[0].reactions).toEqual(['example/outpost/reactions/answered']);
  expect(batch.compositions?.[0].relations?.map(link => [link.source, link.target])).toEqual([
    ['self', { parameter: 'guest' }], ['self', 'host'],
  ]);
  const engine = createEngine();
  engine.registerDefinitions({ ...batch, characters: [visitor, ...batch.characters!] });
  const world = engine.createWorld({ player: { definitionId: visitor.id, position: { x: 0, y: 0 } }, map: [['land', 'land']] });
  const post = world.instantiateComposition({ definitionId: outpost.id, origin: { x: 1, y: 0 }, bindings: { guest: world.player.id } });
  const host = post.resolve('host');
  expect(world.interact({ actorId: world.player.id, targetId: host.id, random: () => 0 })).toMatchObject({
    eventId: 'example/outpost/events/greet', executed: true,
  });
  expect(world.query.relations({ definitionId: watch.id }).map(row => [row.sourceId, row.targetId, row.intensity]))
    .toEqual([[post.id, world.player.id, 1], [post.id, host.id, 1]]);
  expect(world.audit.records().some(record => record.category === 'reaction' && record.definitionIds.includes('example/outpost/reactions/answered'))).toBe(true);
});

it('derives IDs from module, category and local name and emits a shared dependency only once', () => {
  const workshop = createAuthoringModule('workshop');
  const harbor = createAuthoringModule('harbor');
  const shared = workshop.event('welcome', hello);
  workshop.event('unused', hello);
  const first = workshop.character('host', { ...citizen, interactions: [shared] });
  const second = harbor.character('host', { ...citizen, interactions: [{ event: shared }] });

  function inspect(roots: readonly AuthoredDefinition[]) {
    const batch = compileDefinitions(roots);
    expect(batch.events?.map(event => event.id)).toEqual(['workshop/events/welcome']);
    expect(batch.characters?.every(character => character.interactions?.[0].event === shared.id)).toBe(true);
    return batch.characters?.map(character => character.id).sort();
  }
  expect(inspect([first, second, shared, first])).toEqual(['harbor/characters/host', 'workshop/characters/host']);
  expect(inspect([second, first])).toEqual(inspect([first, second]));
});

it('diagnoses conflicting explicit IDs with both author scopes and rejects invalid local names', () => {
  const park = createAuthoringModule('park');
  const station = createAuthoringModule('station');
  const first = park.event({ id: 'welcome' }, hello);
  const second = station.event({ id: 'welcome' }, hello);
  const marker = station.character('host', { ...citizen, interactions: [first, second] });
  expect(() => compileDefinitions([marker])).toThrow(/Duplicate definition "welcome".*park\/events.*station\/events/);
  expect(() => park.event('invalid/name', hello)).toThrow(/park\/events\/invalid\/name.*Invalid symbolic name/);
});

it('rejects category mistakes and a symbol taken from another composition recipe', () => {
  const author = createAuthoringModule('local');
  const relation = author.relation('tie', tie);
  const event = author.event('welcome', hello);
  const person = author.character('person', citizen);
  // The runtime check matters for JS consumers and values reaching the API through casts.
  const wrongReaction = event as unknown as AuthoredDefinition<'reactions'>;
  expect(() => author.relation('badRule', { ...tie, reactions: [wrongReaction] }))
    .toThrow(/local\/relations\/badRule.*Expected a reference to reactions.*local\/events\/welcome/);
  // @ts-expect-error A character cannot associate a relation as an interaction.
  expect(() => author.character('badEvent', { ...citizen, interactions: [relation] })).toThrow(/Expected a reference to events/);

  let foreign: AuthoredSymbol<'character'>;
  author.composition('first', scope => {
    foreign = scope.character('host', { definition: person, position: { x: 0, y: 0 } });
  });
  expect(() => author.composition('second', scope => {
    const host = scope.character('host', { definition: person, position: { x: 0, y: 0 } });
    scope.relation({ definition: relation, source: host, target: foreign, intensity: 1 });
  })).toThrow(/local\/compositions\/second.*"host" belongs to a different composition recipe/);
});

it('uses the canonical registry atomically for external IDs and relation endpoint kinds', () => {
  const author = createAuthoringModule('mixed');
  const relation = author.relation('tie', tie);
  const engine = createEngine();
  const host = author.character('host', { ...citizen, interactions: [{ event: 'externalGreeting' }] });
  const valid = compileDefinitions([host]);
  const before = engine.definitions;
  expect(() => engine.registerDefinitions(valid)).toThrow(/missing reference: externalGreeting/);
  expect(engine.definitions).toBe(before);

  const canonicalEvent = { id: 'externalGreeting', ...hello };
  engine.registerDefinitions({ ...valid, events: [canonicalEvent] });
  expect(engine.definitions.characters[host.id].interactions?.[0].event).toBe(canonicalEvent.id);

  const incompatible = author.composition('incompatible', scope => {
    const member = scope.character('host', { definition: host, position: { x: 0, y: 0 } });
    scope.relation({ definition: relation, source: scope.self, target: member, intensity: 1 });
  });
  const registered = engine.definitions;
  const bad = compileDefinitions([incompatible]);
  expect(() => engine.registerDefinitions({ compositions: bad.compositions, relations: bad.relations }))
    .toThrow(/incompatible composition reference category: composition/);
  expect(engine.definitions).toBe(registered);
  expect(engine.definitions.relations[relation.id]).toBeUndefined();
});

it('owns and freezes the result and rejects runtime callbacks in authored conditions', () => {
  const author = createAuthoringModule('ownership');
  const source = { ...citizen, resources: { token: 2 } };
  const person = author.character('person', citizen);
  const square = author.composition('square', scope => {
    scope.character('resident', { definition: person, position: { x: 0, y: 0 }, resources: source.resources });
  });
  source.resources.token = 9;
  const compiled = compileDefinitions([square]);
  const member = compiled.compositions?.[0].characters?.[0];
  expect(member?.resources?.token).toBe(2);
  expect(Object.isFrozen(compiled)).toBe(true);
  expect(Object.isFrozen(compiled.compositions)).toBe(true);
  expect(Object.isFrozen(member?.resources)).toBe(true);
  expect(JSON.parse(JSON.stringify(compiled))).toEqual(compiled);
  const callback = (() => true) as unknown as AuthoredCondition;
  expect(() => author.event('bad', { ...hello, conditions: [callback] })).toThrow(/ownership\/events\/bad.*content must be plain data/);
});

it('runs recipes once and preserves independent instances, captured bindings and preparation failures', () => {
  const author = createAuthoringModule('instances');
  const relation = author.relation('tie', tie);
  let runs = 0;
  const home = author.composition('home', scope => {
    runs++;
    const guest = scope.parameter('guest', 'character');
    const host = scope.character('host', { definition: author.character('host', citizen), position: { x: 0, y: 0 } });
    scope.relation({ definition: relation, source: host, target: guest, intensity: 1 });
  });
  const engine = createEngine();
  const batch = compileDefinitions([home]);
  const visitor = { id: 'visitor', ...citizen };
  engine.registerDefinitions({ ...batch, characters: [visitor, ...batch.characters!] });
  const start = () => engine.createWorld({ player: { definitionId: visitor.id, position: { x: 0, y: 0 } }, map: [['land', 'land', 'land']] });
  const world = start();
  const clean = world.inspect.list();
  expect(() => world.instantiateComposition({
    definitionId: home.id, origin: { x: 1, y: 0 }, bindings: { guest: 'root#unknown' },
  })).toThrow(/Symbol not found/);
  expect(world.inspect.list()).toEqual(clean);

  const first = world.instantiateComposition({ definitionId: home.id, key: 'first', origin: { x: 1, y: 0 }, bindings: { guest: 'root#player' } });
  const second = world.instantiateComposition({ definitionId: home.id, key: 'second', origin: { x: 2, y: 0 }, bindings: { guest: 'root#player' } });
  expect(first.id).not.toBe(second.id);
  expect(first.resolve('host').id).not.toBe(second.resolve('host').id);
  expect(world.query.compositions({ definitionId: home.id, bindings: { guest: world.player.id } }).map(view => view.id)).toEqual([first.id, second.id]);
  expect(world.query.relations({ definitionId: relation.id }).map(view => view.sourceId)).toEqual([first.resolve('host').id, second.resolve('host').id]);
  expect(start().query.compositions()).toEqual([]);
  expect(runs).toBe(1);
});
