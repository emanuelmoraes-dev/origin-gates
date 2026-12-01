import { expect, it } from 'vitest';
import type { AuditOptions, NarrativeWorld } from '@origin-gates/narrative-engine';
import { createWorld } from '../src/content/originGates';
import { createPortalV08 as createAuthoredPortal, portalDefinitions } from './fixtures/portal-v08';
import original from '../src/data/portal.json';
import { portalPanel } from '../src/render/portal';
import { interactWith } from './fixtures/actions';

const categories = ['characters', 'relations', 'events', 'reactions', 'compositions'] as const;
const byId = (definitions: readonly { id: string }[]) => Object.fromEntries(definitions.map(item => [item.id, item]));
const portalIds = new Set(['player', ...categories.flatMap(category => original[category].map(definition => definition.id))]);
const variants = [
  { name: 'Interdição', draw: 0, definitionId: 'portalInterdiction', repetitions: 2 },
  { name: 'Avaria', draw: 0.99, definitionId: 'portalBreakdown', repetitions: 1 },
] as const;
const createJsonPortal = (audit: AuditOptions, random: () => number) => createWorld('portal', audit, random);

it('compiles the same portal definition data, preserving every canonical ID and internal order', () => {
  for (const category of categories) {
    const compiled = portalDefinitions[category]!;
    expect(compiled).toHaveLength(original[category].length);
    expect(byId(compiled), category).toStrictEqual(byId(original[category]));
  }
});

function trace(world: NarrativeWorld) {
  expect(world.audit.stats().discarded).toBe(0);
  return world.audit.records().map(({ id, parentId, traceId, worldId, definitionIds, ...record }) => ({
    ...record,
    id: id.slice(worldId.length),
    parentId: parentId?.slice(worldId.length),
    traceId: traceId.slice(worldId.length),
    // The production adapter also attaches the catalog of the other five scenarios.
    definitionIds: record.category === 'definition' && record.status === 'attached'
      ? definitionIds.filter(id => portalIds.has(id)).sort() : definitionIds,
  }));
}

type Journey = 'agreements' | 'thirdParty' | 'independent';
function runPortal(create: typeof createJsonPortal, variant: typeof variants[number], journey: Journey, enabled: boolean) {
  let draws = 0;
  const world = create({ enabled, capacity: 5000 }, () => { draws++; return variant.draw; });
  const player = world.player.id;
  const id = (reference: string) => world.resolveReference(reference).id;
  const gate = id('portal#gate');
  const keeper = id('portal#keeper');
  const desks = [id('west#desk'), id('east#desk')];
  const obstacles = [id('west#obstacle'), id('east#obstacle')];
  const cash = () => world.query.character(player)!.resources.token ?? 0;
  const state = () => ({
    instances: world.inspect.list(),
    characters: world.query.characters(),
    interactions: [gate, ...desks, ...obstacles].map(target => world.query.interaction(player, target)),
    panel: portalPanel(world, world.query.character(player)!, world.query.adjacent(player)),
  });
  const initial = { map: world.map, ...state() };
  const steps: { result: ReturnType<NarrativeWorld['interact']>; state: ReturnType<typeof state> }[] = [];
  const act = (targetId: string, actorId = player) => {
    const result = actorId === player ? interactWith(world, targetId)
      : world.interact({ actorId, targetId, random: () => 0 });
    steps.push({ result, state: state() });
    return result;
  };
  function resolve(target: string, actor = player) {
    for (let hit = 0; hit < variant.repetitions - 1; hit++) {
      expect(act(target, actor)).toMatchObject({ executed: true, killed: false, facts: [] });
    }
    expect(act(target, actor)).toMatchObject({ executed: true, facts: expect.arrayContaining([
      { type: 'portalProblemResolved', actorId: actor, targetId: target },
    ]) });
  }
  const status = (desk: string) => world.query.relations({
    definitionId: 'portalAgreementState', sourceId: desk, targetId: player,
  })[0]?.intensity;

  expect(world.query.compositions({ definitionId: variant.definitionId })).toHaveLength(2);
  expect(act(gate)).toMatchObject({ executed: false, reason: 'compare' });
  if (journey !== 'independent') {
    for (const desk of desks) expect(act(desk)).toMatchObject({ executed: true, eventId: 'portalSign' });
    expect(world.query.compositions({ definitionId: 'portalAgreement', bindings: { executor: player, issuer: keeper } })).toHaveLength(2);
  }

  if (journey === 'thirdParty') {
    const visitor = world.createCharacter({ definitionId: 'player', position: { x: 5, y: 8 }, resources: { alloy: 1 } }).id;
    resolve(obstacles[1], visitor);
    expect(status(desks[1])).toBe(0);
  } else {
    resolve(obstacles[1]);
    expect(status(desks[1])).toBe(journey === 'agreements' ? 2 : undefined);
  }
  expect(status(desks[0])).toBe(journey === 'independent' ? undefined : 1);
  if (variant.name === 'Avaria') {
    expect(world.query.character(obstacles[1])!.resources.alloy).toBe(1);
    expect(act(obstacles[1])).toMatchObject({ executed: false, reason: 'compare' });
  }
  expect(act(gate)).toMatchObject({ executed: false, reason: 'compare' });
  resolve(obstacles[0]);
  expect(act(gate)).toMatchObject({ executed: true, eventId: 'portalCross', outcomeId: 'admitted' });
  expect(cash()).toBe(0);

  if (journey === 'agreements') {
    expect(act(desks[1])).toMatchObject({ executed: true, eventId: 'portalPay' });
    expect(act(desks[1])).toMatchObject({ executed: true, eventId: 'portalReview' });
    expect(status(desks[0])).toBe(2);
    expect(cash()).toBe(2);
    expect(act(desks[0])).toMatchObject({ executed: true, eventId: 'portalPay' });
    expect(cash()).toBe(4);
  } else {
    expect(act(desks[1])).toMatchObject({ executed: true, eventId: 'portalReview' });
    expect(cash()).toBe(0);
  }
  if (journey === 'independent') {
    expect(act(desks[0])).toMatchObject({ executed: true, eventId: 'portalReview' });
    expect(world.query.compositions({ definitionId: 'portalAgreement' })).toEqual([]);
  }
  expect(draws).toBe(1);
  const records = trace(world);
  if (enabled) expect(records.some(row => row.category === 'reaction' && row.status === 'applied')).toBe(true);
  else expect(records).toEqual([]);
  return { observations: { initial, steps }, records };
}

const journeys = ['agreements', 'thirdParty', 'independent'] as const;
it.each(variants.flatMap(variant => journeys.map(journey => ({ variant, name: variant.name, journey }))))(
  '$name / $journey produces identical decisions, world state and causal records from both authorship formats', ({ variant, journey }) => {
    const json = runPortal(createJsonPortal, variant, journey, true);
    const authored = runPortal(createAuthoredPortal, variant, journey, true);
    expect(authored).toEqual(json);
    for (const create of [createJsonPortal, createAuthoredPortal]) {
      expect(runPortal(create, variant, journey, false).observations).toEqual(json.observations);
    }
  },
);
