import {
  actor, compileDefinitions, compositionConfig, createAuthoringModule, createEngine, defineState, enumeration,
  matchingComposition, parameter, stateAt, type CharacterView,
} from '@origin-gates/narrative-engine';

function assert(value: unknown, message: string): asserts value { if (!value) throw new Error(message); }
const engine = createEngine();
engine.registerDefinitions({
  characters: [
    { id: 'traveler', name: 'Viajante', maxHp: 100, color: '#ffff00' },
    { id: 'sentinel', name: 'Sentinela', maxHp: 100, color: '#ff9900', interactions: [{ event: 'strike' }] },
  ],
  events: [{ id: 'strike', emits: [{ type: 'fell', on: 'targetDeath' }], conditions: ['actorAlive', 'targetAlive', 'adjacent'], outcomes: [{
    id: 'hit', weight: 1, operations: [{ type: 'damage', amount: 10 }], feedback: { color: '#ff0000', durationMs: 500, message: 'Acerto' },
  }] }],
  compositions: [{ id: 'camp', characters: [{ key: 'guard', definitionId: 'sentinel', position: { x: 0, y: 0 } }] }],
});
const world = engine.createWorld({ map: [['land', 'land']], player: { definitionId: 'traveler', position: { x: 0, y: 0 } } });
const camp = world.instantiateComposition({ definitionId: 'camp', key: 'camp', origin: { x: 1, y: 0 } });
const guard = camp.resolve('guard');
assert(world.resolveReference('camp#guard').id === guard.id, 'Public contextual resolution failed');
assert(world.query.interaction(world.player.id, guard.id)?.eventId === 'strike', 'Public selection preview failed');
assert(world.interact({ actorId: world.player.id, targetId: guard.id, random: () => 0 }).executed, 'Public interaction failed');
const character: CharacterView = world.query.character(guard.id)!;
assert(character.hp === 90 && Object.isFrozen(character.position), 'Public query failed');
assert(world.inspect.list('composition').length === 1, 'Public inspection failed');
assert(world.diagnostics().instances.length === 3, 'Public export failed');
world.registerDefinitions({
  relations: [{ id: 'attends', name: 'Atende', sourceKinds: ['character'], targetKinds: ['character'], unique: true, reactions: [] }],
  compositions: [{ id: 'visit', parameters: { contact: { kind: 'character' } } }],
  events: [{ id: 'book', conditions: [], outcomes: [{ id: 'booked', weight: 1,
    operations: [{ type: 'instantiateComposition', definitionId: 'visit', bindings: { contact: { choose: { from: 'actor', relation: 'attends', alive: true } } } }],
    feedback: { color: '#ffffff', durationMs: 0, message: 'Marcado' },
  }] }],
});
world.createRelation({ definitionId: 'attends', sourceId: world.player.id, targetId: guard.id, intensity: 1 });
assert(world.query.candidates(world.player.id, { relation: 'attends', alive: true })[0].id === guard.id, 'Public candidate discovery failed');
assert(world.command({ actorId: world.player.id, targetId: guard.id, eventId: 'book' }).executed, 'Public composition operation failed');
const visits = world.query.compositions({ definitionId: 'visit', bindings: { contact: guard.id } });
assert(visits.length === 1 && Object.isFrozen(visits[0].bindings), 'Concrete binding was not captured');

const author = createAuthoringModule('consumer/workshop');
const workshop = author.composition('workshop', scope => {
  const inspection = author.event('inspect', {
    conditions: ['adjacent'],
    outcomes: [{ id: 'inspected', weight: 1, operations: [], feedback: { color: '#ffffff', durationMs: 0, message: 'Oficina' } }],
  });
  scope.character('host', {
    position: { x: 0, y: 0 },
    definition: author.character('host', { name: 'Anfitrião', maxHp: 10, color: '#aaaaaa', interactions: [inspection] }),
  });
});
const authored = compileDefinitions([workshop]);
const traveler = { id: 'traveler', name: 'Viajante', maxHp: 20, color: '#ffff00' };
const authoredEngine = createEngine();
authoredEngine.registerDefinitions({ ...authored, characters: [traveler, ...(authored.characters ?? [])] });
const authoredWorld = authoredEngine.createWorld({
  map: [['land', 'land']], player: { definitionId: traveler.id, position: { x: 0, y: 0 } },
});
const host = authoredWorld.instantiateComposition({ definitionId: workshop.id, origin: { x: 1, y: 0 } }).resolve('host');
const greeting = authoredWorld.interact({ actorId: authoredWorld.player.id, targetId: host.id, random: () => 0 });
assert(greeting.executed && greeting.eventId === 'consumer/workshop/events/inspect', 'Packed TypeScript authorship failed');

const owner = parameter('owner', 'character');
const receiptSchema = defineState({ status: enumeration(['open', 'closed'], 'open') });
const receipt = author.composition('receipt', scope => {
  scope.parameter(owner);
  scope.state(receiptSchema);
});
const currentReceipt = matchingComposition(receipt, [owner.bind(actor)]);
const { status } = stateAt(currentReceipt, receiptSchema);
const closeReceipt = author.event('closeReceipt', {
  conditions: [status.isEqual('open')],
  outcomes: [{
    id: 'closed', weight: 1, operations: [status.set('closed')],
    feedback: { color: '#ffffff', durationMs: 0, message: 'Encerrado' },
  }],
});
authoredWorld.registerDefinitions(compileDefinitions([closeReceipt]));
const buyer = authoredWorld.player.id;
const ticket = authoredWorld.instantiateComposition(compositionConfig(receipt, { origin: { x: 0, y: 0 } }, [owner.external(buyer)]));
const initial = authoredWorld.query.state(ticket.id);
assert(authoredWorld.command({ actorId: buyer, targetId: host.id, eventId: closeReceipt.id, random: () => 0 }).executed, 'Packed state operation failed');
assert(initial.status === 'open' && Object.isFrozen(initial) && authoredWorld.query.state(ticket.id).status === 'closed', 'Packed state snapshot failed');

// This uncalled function verifies readonly declarations against the packed d.ts.
function readonlyContract(view: CharacterView) {
  // @ts-expect-error A consumer cannot mutate a query result.
  view.hp = 1;
  // @ts-expect-error Balances are detached readonly data in the public package.
  view.resources.token = 1;
  // @ts-expect-error The packed definition preserves enum literals.
  status.set('invalid');
  // @ts-expect-error Narrative state is detached readonly data in the public package.
  initial.status = 'closed';
}
void readonlyContract;
let blocked = false;
try {
  // @ts-expect-error Package exports intentionally forbid deep imports.
  await import('@origin-gates/narrative-engine/dist/state.js');
} catch (error) { blocked = (error as { code?: string }).code === 'ERR_PACKAGE_PATH_NOT_EXPORTED'; }
assert(blocked, 'Deep imports must be blocked by the installed package');
