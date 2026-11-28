import { expect, it } from 'vitest';
import type { AuditRecord, NarrativeWorld } from '@origin-gates/narrative-engine';
import { createWorld } from '../src/content/originGates';
import { quayPanel } from '../src/render/quay';

// All three actions can be chosen from the starting tile. Use the same public
// entry point as the keyboard and keep the actual content, bindings and rules.
function quay(enabled = true) {
  const world = createWorld('estiva', { enabled, capacity: 3000 });
  const id = (key: string) => world.resolveReference('quay#' + key).id;
  const merchant = id('merchant'), collector = id('collector'), receiver = id('receiver');
  const companion = id('companion'), ferry = id('ferry'), player = world.player.id;
  const act = (targetId: string, roll = 0, actorId = player) =>
    world.interact({ actorId, targetId, random: () => roll });
  const balance = (who: string, resource: string) => world.query.character(who)!.resources[resource] ?? 0;
  const feeling = (definitionId: string, sourceId: string, targetId = player) =>
    world.query.relations({ definitionId, sourceId, targetId })[0]?.intensity;
  return { world, player, merchant, collector, receiver, companion, ferry, act, balance, feeling };
}

it('one spontaneous encounter has different witnesses, changes real terms and leaves the ferry independent', () => {
  const { world, merchant, collector, receiver, ferry, companion, player, act, balance, feeling } = quay();
  world.audit.clear();
  const preview = () => world.query.interaction(player, merchant);
  expect(preview()).toEqual({ eventId: 'buyRope' });
  expect(world.query.interaction(player, companion)).toBeUndefined();
  expect(world.audit.records()).toEqual([]);
  const attempt = { type: 'attackAttempted', actorId: player, targetId: collector };
  expect(act(collector, 0.99)).toMatchObject({ executed: true, damage: 0, killed: false, facts: [attempt] });
  expect(world.query.character(companion)!.references.hostileTo).toBe(player);
  expect(feeling('gratitude', merchant)).toBeUndefined();
  expect(act(collector)).toMatchObject({ executed: true, killed: false, facts: [attempt] });
  expect(preview()?.eventId).toBe('buyRope');
  expect(act(collector)).toMatchObject({ executed: true, killed: true, facts: [attempt, { type: 'characterDied', actorId: player, targetId: collector }] });
  expect(act(collector)).toMatchObject({ executed: false });
  expect(feeling('gratitude', merchant)).toBe(60);
  expect(feeling('gratitude', player, merchant)).toBeUndefined();
  expect(feeling('reputation', ferry)).toBeUndefined();
  expect(preview()?.eventId).toBe('buyRopeAtCost');
  expect(act(merchant)).toMatchObject({ executed: true, eventId: 'buyRopeAtCost' });
  expect([balance(player, 'token'), balance(merchant, 'token'), balance(player, 'rope'), balance(merchant, 'rope')]).toEqual([4, 2, 2, 2]);
  expect(feeling('reputation', ferry)).toBeUndefined();
  expect(act(receiver)).toMatchObject({ executed: true, facts: [{ type: 'ropeContributed', actorId: player, targetId: receiver }] });
  expect([balance(player, 'rope'), balance(receiver, 'rope'), feeling('reputation', ferry)]).toEqual([1, 1, 15]);
  expect(feeling('gratitude', merchant)).toBe(60);
  expect(world.query.character(companion)!.references.hostileTo).toBe(player);
  expect(world.query.missions()).toEqual([]);
});

it('recognizes a rope brought from outside and rejects an empty second delivery without a fact or reward', () => {
  const { world, player, receiver, collector, merchant, ferry, act, feeling, balance } = quay();
  expect(act(receiver)).toMatchObject({ executed: true, eventId: 'giveRope' });
  world.audit.clear();
  expect(act(receiver)).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect([balance(receiver, 'rope'), balance(player, 'rope'), balance(player, 'token')]).toEqual([1, 0, 6]);
  expect(world.query.character(collector)!.alive).toBe(true);
  expect(feeling('gratitude', merchant)).toBeUndefined();
  expect(feeling('reputation', ferry)).toBe(15);
  expect(world.audit.records().some(r => r.category === 'fact' || r.category === 'mutation')).toBe(false);
});

it('honors the regular price and refuses insufficient money and exhausted stock without a partial exchange', () => {
  const { player, collector, merchant, act, balance, feeling } = quay();
  const assets = () => [balance(player, 'token'), balance(merchant, 'token'), balance(player, 'rope'), balance(merchant, 'rope')];
  expect(act(merchant)).toMatchObject({ executed: true, eventId: 'buyRope' });
  expect(assets()).toEqual([2, 4, 2, 2]);
  expect(act(merchant)).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(assets()).toEqual([2, 4, 2, 2]);
  act(collector); act(collector);
  expect(feeling('gratitude', merchant)).toBe(60);
  expect(act(merchant)).toMatchObject({ executed: true, eventId: 'buyRopeAtCost' });
  const broke = assets();
  expect(broke).toEqual([0, 6, 3, 1]);
  expect(act(merchant)).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(assets()).toEqual(broke);

  const second = quay();
  second.act(second.collector); second.act(second.collector);
  for (let i = 0; i < 3; i++) expect(second.act(second.merchant).executed).toBe(true);
  const visitor = second.world.createCharacter({ definitionId: 'player', position: { x: 2, y: 6 }, resources: { token: 10 } });
  second.world.createRelation({ definitionId: 'gratitude', sourceId: second.merchant, targetId: visitor.id, intensity: 60 });
  expect(second.act(second.merchant, 0, visitor.id)).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect([second.balance(visitor.id, 'token'), second.balance(visitor.id, 'rope'), second.balance(second.merchant, 'rope')]).toEqual([10, 0, 0]);
});

it('attributes the deed to its concrete actor and excludes nearby bystanders and an interested but distant witness', () => {
  const { world, merchant, collector, companion, player, act, feeling } = quay();
  const visitor = world.createCharacter({ definitionId: 'player', position: { x: 4, y: 4 } }).id;
  const distant = world.createCharacter({ definitionId: world.query.character(merchant)!.definitionId, position: { x: 0, y: 0 } }).id;
  world.createRelation({ definitionId: 'tollBurden', sourceId: distant, targetId: collector, intensity: 100 });
  const bystander = world.createCharacter({ definitionId: world.query.character(merchant)!.definitionId, position: { x: 4, y: 6 } }).id;
  act(collector, 0, visitor); act(collector, 0, visitor);
  expect(feeling('gratitude', merchant, visitor)).toBe(60);
  expect(feeling('gratitude', merchant, player)).toBeUndefined();
  expect(feeling('gratitude', distant, visitor)).toBeUndefined();
  expect(feeling('gratitude', bystander, visitor)).toBeUndefined();
  expect(world.query.character(companion)!.references.hostileTo).toBe(visitor);
  expect(world.query.interaction(player, merchant)?.eventId).toBe('buyRope');
  expect(world.query.interaction(visitor, merchant)?.eventId).toBe('buyRopeAtCost');
});

it('credits only a delivery received under an institutional mandate', () => {
  const { world, receiver, player, merchant, ferry, balance, feeling } = quay();
  const other = world.createCharacter({ definitionId: world.query.character(receiver)!.definitionId, position: { x: 3, y: 4 } });
  expect(world.interact({ actorId: player, targetId: other.id })).toMatchObject({ executed: true, eventId: 'giveRope' });
  expect(balance(other.id, 'rope')).toBe(1);
  expect(balance(receiver, 'rope')).toBe(0);
  expect(feeling('reputation', ferry)).toBeUndefined();
  expect(feeling('gratitude', merchant)).toBeUndefined();
});

it('shows the selected terms and directional choices before confirmation, even with diagnostics disabled', () => {
  const { world, player, merchant, collector, receiver, act } = quay(false);
  const panel = (focus?: string) => quayPanel(world, world.query.character(player)!, world.query.adjacent(player), focus ? world.query.character(focus) : undefined);
  for (const choice of ['→ Tranca', '↓ Lia', '← Dora']) expect(panel().action).toContain(choice);
  expect(panel(merchant).action).toContain('4 fichas');
  act(collector); act(collector);
  expect(panel(merchant).action).toContain('2 fichas');
  expect(panel().status.join(' ')).toMatch(/gratidão 60.*hostil a você/);
  expect(panel(receiver).action).toContain('Doar');
  act(receiver);
  expect(panel().status.join(' ')).toMatch(/1 corda no posto.*reputação 15/);
});

function hasAncestor(record: AuditRecord, ancestor: AuditRecord, records: readonly AuditRecord[]) {
  const byId = new Map(records.map(item => [item.id, item]));
  for (let parent = record.parentId; parent; parent = byId.get(parent)?.parentId) {
    if (parent === ancestor.id) return true;
  }
  return false;
}

it('links social changes to the emitted occurrences in the retained causal tree', () => {
  const { world, collector, receiver, act } = quay();
  act(collector); act(collector); act(receiver);
  const records = world.audit.records();
  for (const [type, relation] of [['characterDied', 'gratitude'], ['ropeContributed', 'reputation']]) {
    const emitted = records.filter(r => r.category === 'fact' && r.status === 'emitted' && (r.data as { type?: string }).type === type);
    expect(emitted).toHaveLength(1);
    const created = records.find(r => r.category === 'instance' && r.status === 'created' && r.definitionIds.includes(relation));
    expect(created).toBeDefined();
    expect(hasAncestor(created!, emitted[0], records)).toBe(true);
  }
});

it('plays identically with collection off and starts a new visit with isolated state', () => {
  const run = (enabled: boolean) => {
    const { world, collector, merchant, receiver, act } = quay(enabled);
    const results = [act(collector, 0.9), act(collector), act(collector), act(merchant), act(receiver)];
    if (!enabled) expect(world.audit.records()).toEqual([]);
    return { results, characters: world.query.characters(), relations: world.query.relations() };
  };
  expect(run(false)).toEqual(run(true));
  const { world, player, merchant, ferry, feeling, balance } = quay();
  expect([feeling('gratitude', merchant), feeling('reputation', ferry), balance(player, 'rope')]).toEqual([undefined, undefined, 1]);
  expect(world.query.characters().every(c => c.references.hostileTo === undefined)).toBe(true);
});
