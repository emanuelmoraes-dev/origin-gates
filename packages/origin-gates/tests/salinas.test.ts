import { expect, it, vi } from 'vitest';
import { createWorld } from '../src/content/originGates';
import { saltPassPanel } from '../src/render/saltPass';

// The player can point at all three neighbors from the starting tile.
function saltPass(audit = true) {
  const world = createWorld('salinas', { enabled: audit, capacity: 3000 });
  const player = world.player.id;
  const guide = world.resolveReference('pass#guide').id;
  const threats = world.query.characters().filter(c => c.definitionId === 'saltProwler');
  const act = (targetId: string, roll = 0, actorId = player) =>
    world.interact({ actorId, targetId, random: () => roll });
  const defeat = (targetId: string, actorId = player) => {
    expect(act(targetId, 0, actorId)).toMatchObject({ executed: true, killed: false });
    expect(act(targetId, 0, actorId)).toMatchObject({ executed: true, killed: true });
  };
  const agreements = (executor = player) => world.query.compositions({ definitionId: 'patrolAgreement', bindings: { issuer: guide, executor } });
  const entry = (definitionId: string, executor = player) => world.query.relations({ definitionId, sourceId: guide, targetId: executor })[0]?.intensity;
  const purse = (id: string) => world.query.character(id)!.resources.token ?? 0;
  const panel = () => saltPassPanel(world, world.query.character(player)!, world.query.adjacent(player), world.query.character(guide));
  return { world, player, guide, threats, act, defeat, agreements, entry, purse, panel };
}

it('offers two real situations before any commitment and previews simply by reading state', () => {
  const { world, player, guide, threats, agreements, panel } = saltPass();
  expect(threats).toHaveLength(2);
  expect(threats[0].id).not.toBe(threats[1].id);
  expect(agreements()).toEqual([]);
  const before = world.inspect.list();
  world.audit.clear();
  const random = vi.spyOn(Math, 'random');
  try {
    for (let i = 0; i < 2; i++) {
      expect(world.query.candidates(guide, { relation: 'routeRisk', alive: true }).map(c => c.id)).toEqual(threats.map(c => c.id));
      expect(world.query.interaction(player, guide)).toEqual({ eventId: 'patrolAccept' });
      const shown = [panel().action, ...panel().status].join(' ');
      for (const c of threats) expect(shown).toContain(c.label);
    }
    expect(random).not.toHaveBeenCalled();
  } finally { random.mockRestore(); }
  expect(world.inspect.list()).toEqual(before);
  expect(world.audit.records()).toEqual([]);
});

it.each([0, 0.99])('binds the sampled existing subject and only credits its executor’s effective result (sample %s)', selection => {
  const { world, player, guide, threats, act, defeat, agreements, entry, purse, panel } = saltPass();
  const expected = threats[selection === 0 ? 0 : 1];
  const other = threats.find(c => c.id !== expected.id)!;
  const before = world.query.characters();
  expect(act(guide, selection)).toMatchObject({ executed: true, eventId: 'patrolAccept' });
  const [contract] = agreements();
  expect(contract.bindings).toEqual({ issuer: guide, executor: player, subject: expected.id });
  expect(world.query.characters()).toEqual(before);
  expect(entry('patrolDuty')).toBe(1);
  expect(panel().status.join(' ')).toContain(expected.label);
  defeat(other.id);
  expect(act(expected.id, 0.99)).toMatchObject({ outcomeId: 'dodge', killed: false });
  expect(act(expected.id)).toMatchObject({ outcomeId: 'hit', killed: false });
  expect(act(guide)).toMatchObject({ eventId: 'patrolReport' });
  expect(agreements()).toEqual([contract]);
  expect(entry('patrolCredit')).toBeUndefined();
  expect(entry('patrolDuty')).toBe(1);
  expect(purse(player)).toBe(0);
  expect(act(expected.id)).toMatchObject({ killed: true });
  expect(entry('patrolDuty')).toBe(0);
  expect(entry('patrolCredit')).toBe(3);
  expect(purse(player)).toBe(0);
  expect(purse(guide)).toBe(6);
  expect(act(guide)).toMatchObject({ executed: true, eventId: 'patrolPay' });
  expect([purse(player), purse(guide), entry('patrolCredit')]).toEqual([3, 3, 0]);
  expect(act(guide)).toMatchObject({ eventId: 'patrolReport' });
  expect(world.command({ eventId: 'patrolPay', actorId: player, targetId: guide })).toMatchObject({ executed: false });
  expect(world.command({ eventId: 'patrolAccept', actorId: player, targetId: guide })).toMatchObject({ executed: false });
  expect(agreements()).toEqual([contract]);
  expect([purse(player), purse(guide), entry('patrolCredit')]).toEqual([3, 3, 0]);
  expect(world.query.missions()).toEqual([]);
});

it('skips a previously defeated subject and explicitly declines when every route is already clear', () => {
  const first = saltPass();
  first.defeat(first.threats[0].id);
  expect(first.entry('patrolCredit')).toBeUndefined();
  expect(first.act(first.guide, 0)).toMatchObject({ executed: true });
  expect(first.agreements()[0].bindings.subject).toBe(first.threats[1].id);
  const all = saltPass();
  for (const threat of all.threats) all.defeat(threat.id);
  all.world.audit.clear();
  const before = all.world.inspect.list();
  expect(all.act(all.guide)).toMatchObject({ executed: false, reason: 'noEligibleCandidate', message: expect.any(String) });
  expect(all.world.inspect.list()).toEqual(before);
  expect(all.agreements()).toHaveLength(0);
  expect(all.world.audit.records().some(r => ['instance', 'fact', 'mutation'].includes(r.category) || r.status === 'subscribed')).toBe(false);
});

it('handles two executors bound to the same living subject independently, including third-party resolution', () => {
  const { world, player, guide, threats, act, defeat, agreements, entry, purse } = saltPass();
  const visitor = world.createCharacter({ definitionId: 'player', position: { x: 3, y: 6 } }).id;
  act(guide, 0); act(guide, 0, visitor);
  expect(agreements()[0].id).not.toBe(agreements(visitor)[0].id);
  expect(agreements(visitor)[0].bindings.subject).toBe(threats[0].id);
  defeat(threats[0].id, visitor);
  expect([entry('patrolDuty'), entry('patrolCredit'), entry('patrolDuty', visitor), entry('patrolCredit', visitor)]).toEqual([0, undefined, 0, 3]);
  expect(act(guide)).toMatchObject({ eventId: 'patrolReport' });
  expect(act(guide, 0, visitor)).toMatchObject({ eventId: 'patrolPay' });
  expect([purse(player), purse(visitor), purse(guide)]).toEqual([0, 3, 3]);
});

it('discovers an additional unnamed threat linked to the guide and ignores an unrelated one of the same definition', () => {
  const { world, guide, threats, agreements, act } = saltPass();
  const extra = world.createCharacter({ definitionId: 'saltProwler', position: { x: 7, y: 5 } });
  world.createCharacter({ definitionId: 'saltProwler', position: { x: 8, y: 5 } });
  world.createRelation({ definitionId: 'routeRisk', sourceId: guide, targetId: extra.id, intensity: 1 });
  expect(world.query.candidates(guide, { relation: 'routeRisk', alive: true }).map(c => c.id)).toEqual([...threats.map(c => c.id), extra.id]);
  act(guide, 0.99);
  expect(agreements()[0].bindings.subject).toBe(extra.id);
});

it('keeps earned credit after a refused payout and consumes it only when the issuer can pay', () => {
  const { world, guide, player, act, agreements, defeat, entry, purse } = saltPass();
  world.registerDefinitions({ events: [{
    id: 'moveReserve', conditions: [], outcomes: [{ id: 'moved', weight: 1,
      operations: [{ type: 'transfer', legs: [{ from: 'actor', to: 'target', resource: 'token', amount: 6 }] }],
      feedback: { message: 'Reserva transferida.', color: '#ffffff', durationMs: 0 },
    }],
  }] });
  const cashier = world.createCharacter({ definitionId: 'player', position: { x: 5, y: 6 } }).id;
  act(guide); defeat(agreements()[0].bindings.subject);
  world.command({ actorId: guide, targetId: cashier, eventId: 'moveReserve' });
  expect(act(guide)).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect([entry('patrolCredit'), purse(guide), purse(player)]).toEqual([3, 0, 0]);
  world.command({ actorId: cashier, targetId: guide, eventId: 'moveReserve' });
  expect(act(guide)).toMatchObject({ eventId: 'patrolPay' });
  expect([entry('patrolCredit'), purse(guide), purse(player)]).toEqual([0, 3, 3]);
});

it('cannot collect a detached credit entry without its signed agreement and receipt subscription', () => {
  const { world, guide, player, purse, agreements } = saltPass();
  world.createRelation({ definitionId: 'patrolCredit', sourceId: guide, targetId: player, intensity: 3 });
  expect(world.command({ eventId: 'patrolPay', actorId: player, targetId: guide })).toMatchObject({ executed: false });
  expect(agreements()).toEqual([]);
  expect([purse(player), purse(guide)]).toEqual([0, 6]);
});

it('rechecks the claim if a caller settles it from inside the injected outcome RNG', () => {
  const { world, guide, player, act, agreements, defeat, entry, purse } = saltPass();
  act(guide); defeat(agreements()[0].bindings.subject);
  // Both requests initially see enough money to pay. Only one holds a claim.
  const outer = world.interact({ actorId: player, targetId: guide, random: () => {
    expect(act(guide)).toMatchObject({ eventId: 'patrolPay', executed: true });
    return 0;
  } });
  expect(outer).toMatchObject({ executed: false, reason: 'compare' });
  expect([purse(player), purse(guide), entry('patrolCredit')]).toEqual([3, 3, 0]);
});

it('runs without mission polling and yields identical narrative state with auditing disabled', () => {
  const run = (enabled: boolean) => {
    const { world, guide, act, agreements, defeat } = saltPass(enabled);
    act(guide);
    defeat(agreements()[0].bindings.subject);
    act(guide);
    expect(world.audit.records().some(r => r.category === 'legacy')).toBe(false);
    if (!enabled) expect(world.audit.records()).toEqual([]);
    return world.inspect.list();
  };
  expect(run(true)).toEqual(run(false));
  expect(saltPass().agreements()).toEqual([]);
});
