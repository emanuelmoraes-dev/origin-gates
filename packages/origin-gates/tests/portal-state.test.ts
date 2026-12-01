import { expect, it } from 'vitest';
import type { AuditOptions, NarrativeWorld, StateValue } from '@origin-gates/narrative-engine';
import { createWorld } from '../src/content/originGates';
import { createAuthoredPortal, portalDefinitions } from '../src/content/portal';
import { interactWith } from './fixtures/actions';
import { createPortalV08 } from './fixtures/portal-v08';

const jsonPortal = (audit: AuditOptions, random: () => number) => createWorld('portal', audit, random);
const variants = [
  { name: 'Interdição', sample: 0, repetitions: 2 },
  { name: 'Avaria', sample: 0.99, repetitions: 1 },
];
const legacyStatuses = ['cancelled', 'active', 'fulfilled', 'paid'];
const agreements = { definitionId: 'portalAgreement' };

function observe(world: NarrativeWorld) {
  const relations = world.query.relations();
  const linkStatuses = new Map(relations.filter(link => link.definitionId === 'portalAgreementState')
    .map(link => [link.createdByCompositionId, legacyStatuses[link.intensity]]));
  return {
    characters: world.query.characters(),
    compositions: world.query.compositions().map(({ state, ...composition }) => ({
      ...composition,
      status: state?.status ?? linkStatuses.get(composition.id),
    })),
    relations: relations.map(relation => {
      if (relation.definitionId !== 'portalAgreementState' && relation.definitionId !== 'portalAgreementLink') return relation;
      const { name, definitionId, intensity, ...link } = relation;
      if (definitionId === 'portalAgreementLink') expect(intensity).toBe(1);
      return { ...link, definitionId: 'agreement-link' };
    }),
  };
}

function play(world: NarrativeWorld, repetitions: number, journey: 'agreements' | 'thirdParty' | 'independent') {
  const gate = world.resolveReference('portal#gate').id;
  const desks = ['west', 'east'].map(bank => world.resolveReference(`${bank}#desk`).id);
  const obstacles = ['west', 'east'].map(bank => world.resolveReference(`${bank}#obstacle`).id);
  const player = world.player.id;
  const initial = { map: world.map, state: observe(world) };
  const steps: { result: ReturnType<NarrativeWorld['interact']>; state: ReturnType<typeof observe> }[] = [];
  const act = (targetId: string, actorId = player) => {
    const result = actorId === player ? interactWith(world, targetId)
      : world.interact({ actorId, targetId, random: () => 0 });
    steps.push({ result, state: observe(world) });
    return result;
  };
  const resolve = (bank: number, author = player) => {
    for (let hit = 0; hit < repetitions - 1; hit++) expect(act(obstacles[bank], author)).toMatchObject({ executed: true, facts: [] });
    expect(act(obstacles[bank], author)).toMatchObject({
      executed: true, facts: expect.arrayContaining([{ type: 'portalProblemResolved', actorId: author, targetId: obstacles[bank] }]),
    });
  };
  const statuses = () => observe(world).compositions.filter(item => item.definitionId === agreements.definitionId).map(item => item.status);
  expect(act(gate)).toMatchObject({ executed: false, reason: 'compare' });
  if (journey !== 'independent') {
    expect(act(desks[0])).toMatchObject({ eventId: 'portalSign' });
    expect(act(desks[0])).toMatchObject({ eventId: 'portalReview' });
    expect(act(desks[1])).toMatchObject({ eventId: 'portalSign' });
    expect(statuses()).toEqual(['active', 'active']);
  }

  if (journey === 'thirdParty') {
    const visitor = world.createCharacter({ definitionId: 'player', position: { x: 5, y: 8 }, resources: { alloy: 1 } });
    resolve(1, visitor.id);
    expect(statuses()).toEqual(['active', 'cancelled']);
  } else {
    resolve(1);
    expect(statuses()).toEqual(journey === 'agreements' ? ['active', 'fulfilled'] : []);
  }
  if (repetitions === 1) {
    expect(world.query.character(obstacles[1])!.resources.alloy).toBe(1);
    expect(act(obstacles[1])).toMatchObject({ executed: false, reason: 'compare' });
  }
  expect(act(gate)).toMatchObject({ executed: false, reason: 'compare' });
  resolve(0);
  expect(act(gate)).toMatchObject({ executed: true, eventId: 'portalCross' });
  expect(world.query.character(player)!.resources.token ?? 0).toBe(0);
  if (journey === 'agreements') {
    expect(act(desks[1])).toMatchObject({ eventId: 'portalPay' });
    expect(statuses()).toEqual(['fulfilled', 'paid']);
    expect(act(desks[1])).toMatchObject({ eventId: 'portalReview' });
    expect(world.query.character(player)!.resources.token).toBe(2);
    expect(act(desks[0])).toMatchObject({ eventId: 'portalPay' });
    expect(statuses()).toEqual(['paid', 'paid']);
    expect(world.query.character(player)!.resources.token).toBe(4);
  } else {
    expect(act(desks[1])).toMatchObject({ eventId: 'portalReview' });
    expect(world.query.character(player)!.resources.token ?? 0).toBe(0);
  }
  return { initial, steps };
}

it('declares a four-value state on the agreement and uses the relationship for membership only', () => {
  const agreement = portalDefinitions.compositions!.find(comp => comp.id === agreements.definitionId);
  expect(agreement?.state).toEqual({ status: { type: 'enum', values: ['active', 'fulfilled', 'cancelled', 'paid'], initial: 'active' } });
  const link = portalDefinitions.relations!.find(item => item.id === 'portalAgreementLink');
  expect(link?.reactions).toEqual(['portalCredit', 'portalClose', 'portalSettle']);
  expect(link?.state).toBeUndefined();
  expect(portalDefinitions.relations!.some(item => item.id === 'portalAgreementState')).toBe(false);
});

const journeys = ['agreements', 'thirdParty', 'independent'] as const;
it.each(variants.flatMap(variant => journeys.map(journey => ({ variant, name: variant.name, journey }))))(
  '$name / $journey agrees with the JSON and 0.8 authoring reference', ({ variant, journey }) => {
    const random = () => variant.sample;
    const json = play(jsonPortal({ enabled: false }, random), variant.repetitions, journey);
    expect(play(createPortalV08({ enabled: false }, random), variant.repetitions, journey)).toEqual(json);
    for (const enabled of [true, false]) {
      const world = createAuthoredPortal({ enabled, capacity: 5000 }, random);
      expect(play(world, variant.repetitions, journey)).toEqual(json);
      const transitions = world.audit.records().filter(record => record.category === 'mutation' && record.status === 'applied'
        && (record.data as { property?: string }).property === 'state.status');
      const after = transitions.map(record => (record.data as { after: StateValue }).after);
      const expected = journey === 'agreements' ? ['fulfilled', 'fulfilled', 'paid', 'paid']
        : journey === 'thirdParty' ? ['cancelled', 'fulfilled'] : [];
      expect(after).toEqual(enabled ? expected : []);
      if (enabled) {
        const records = new Map(world.audit.records().map(record => [record.id, record]));
        for (const transition of transitions) {
          const operation = records.get(transition.parentId!);
          expect(operation).toMatchObject({ traceId: transition.traceId, category: 'operation' });
          expect(world.inspect.find(transition.instanceIds[0])?.definitionId).toBe(agreements.definitionId);
        }
      }
    }
  },
);

it.each(variants)('$name preserves an unpaid credit when its transfer fails and rechecks it after a nested claim', variant => {
  const world = createAuthoredPortal({ enabled: true, capacity: 5000 }, () => variant.sample);
  const desk = world.resolveReference('east#desk').id;
  const keeper = world.resolveReference('portal#keeper').id;
  const obstacle = world.resolveReference('east#obstacle').id;
  const player = world.player.id;
  const act = (targetId: string) => interactWith(world, targetId);
  expect(act(desk)).toMatchObject({ eventId: 'portalSign' });
  for (let hit = 0; hit < variant.repetitions; hit++) act(obstacle);
  const [contract] = world.query.compositions(agreements);
  const before = world.query.state(contract.id);
  expect(before.status).toBe('fulfilled');
  world.registerDefinitions({
    events: [{
      id: 'moveDeskReserve', conditions: [],
      outcomes: [{
        id: 'moved', weight: 1, feedback: { color: '#ffffff', durationMs: 0, message: 'Moved' },
        operations: [{ type: 'transfer', legs: [{ from: 'actor', to: 'target', resource: 'token', amount: 2 }] }],
      }],
    }],
  });
  const move = (actorId: string, targetId: string) => world.command({ eventId: 'moveDeskReserve', actorId, targetId, random: () => 0 });
  expect(move(desk, keeper).executed).toBe(true);
  expect(act(desk)).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(world.query.state(contract.id)).toEqual(before);
  expect(move(keeper, desk).executed).toBe(true);
  const outer = world.interact({ actorId: player, targetId: desk, random: () => {
    expect(act(desk)).toMatchObject({ eventId: 'portalPay' });
    return 0;
  } });
  expect(outer).toMatchObject({ executed: false, reason: 'stateEquals' });
  expect(before.status).toBe('fulfilled');
  expect(world.query.state(contract.id).status).toBe('paid');
  expect(world.query.character(player)!.resources.token).toBe(2);
  expect(world.query.character(desk)!.resources.token).toBe(0);
});
