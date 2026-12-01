import { expect, it, vi } from 'vitest';
import { createWorld } from '../src/content/originGates';
import { portalPanel } from '../src/render/portal';
import { interactWith } from './fixtures/actions';

function setup(audit = true, random = () => 0) {
  const world = createWorld('portal', { enabled: audit, capacity: 4000 }, random);
  const id = (name: string) => world.resolveReference(name).id;
  const gate = id('portal#gate');
  const issuer = id('portal#keeper');
  const executor = world.player.id;
  const desks = ['west', 'east'].map(side => id(`${side}#desk`));
  const obstacles = ['west', 'east'].map(side => id(`${side}#obstacle`));
  const problems = desks.map(desk => world.query.character(desk)!.createdByCompositionId!);
  const act = (id: string) => interactWith(world, id);
  const sign = (side: number) => act(desks[side]);
  const clear = (side: number) => [act(obstacles[side]), act(obstacles[side])];
  const cross = () => act(gate);
  const agreements = () => world.query.compositions({ definitionId: 'portalAgreement', bindings: { issuer, executor } });
  const states = () => desks.map(desk => world.query.compositions({ definitionId: 'portalAgreement', bindings: { desk, executor } })[0]);
  const blocks = () => world.query.relations({ definitionId: 'portalObstruction', targetId: gate }).map(row => row.intensity);
  const tokens = (id = executor) => world.query.character(id)!.resources.token ?? 0;
  const panel = () => portalPanel(world, world.query.character(executor)!, world.query.adjacent(executor), world.query.character(gate)).status.join('\n');
  return { world, act, gate, issuer, executor, desks, obstacles, problems, agreements, sign, clear, cross, states, blocks, tokens, panel };
}

it('addresses two concurrent agreements of the same pair and pays them independently in reverse order', () => {
  const game = setup();
  expect(game.cross()).toMatchObject({ executed: false, reason: 'compare', message: expect.stringContaining('interditada') });
  expect(game.agreements()).toEqual([]);
  expect(game.blocks()).toEqual([1, 1]);
  expect(game.sign(0)).toMatchObject({ executed: true, eventId: 'portalSign' });
  const [first] = game.agreements();
  expect(game.sign(0)).toMatchObject({ executed: true, eventId: 'portalReview' });
  expect(game.sign(1)).toMatchObject({ executed: true, eventId: 'portalSign' });
  expect(game.panel()).toContain('Oeste · ameaça presente · acordo em aberto');
  const [same, second] = game.agreements();
  expect(same).toEqual(first);
  expect(first.id).not.toBe(second.id);
  for (const [index, agreement] of [first, second].entries()) {
    expect(agreement.bindings).toEqual({ issuer: game.issuer, executor: game.executor, desk: game.desks[index], problem: game.problems[index] });
    expect(game.states()[index]?.id).toBe(agreement.id);
    expect(game.world.query.relations({ definitionId: 'portalAgreementLink', sourceId: game.desks[index], targetId: game.executor })[0]?.createdByCompositionId).toBe(agreement.id);
  }

  expect(game.act(game.obstacles[1])).toMatchObject({ executed: true, killed: false });
  expect(game.states().map(row => row?.state?.status)).toEqual(['active', 'active']);
  expect(game.act(game.obstacles[1])).toMatchObject({ executed: true, killed: true });
  expect(game.states().map(row => row?.state?.status)).toEqual(['active', 'fulfilled']);
  expect(game.blocks()).toEqual([1, 0]);
  expect(game.cross()).toMatchObject({ executed: false, reason: 'compare' });
  game.clear(0);
  expect(game.states().map(row => row?.state?.status)).toEqual(['fulfilled', 'fulfilled']);
  expect(game.panel()).toContain('Portal · liberado');
  expect(game.cross()).toMatchObject({ executed: true, eventId: 'portalCross', outcomeId: 'admitted' });
  expect(game.tokens()).toBe(0);

  expect(game.sign(1)).toMatchObject({ executed: true, eventId: 'portalPay' });
  expect(game.states().map(row => row?.state?.status)).toEqual(['fulfilled', 'paid']);
  expect(game.tokens()).toBe(2);
  expect(game.panel()).toContain('Oeste · livre · 2 fichas a receber');
  expect(game.panel()).toContain('Leste · livre · pagamento recebido');
  expect(game.sign(1)).toMatchObject({ executed: true, eventId: 'portalReview' });
  expect(game.tokens()).toBe(2);
  expect(game.sign(0)).toMatchObject({ executed: true, eventId: 'portalPay' });
  expect(game.tokens()).toBe(4);
  expect(game.desks.map(game.tokens)).toEqual([0, 0]);
  expect(game.agreements().map(({ id, bindings }) => ({ id, bindings }))).toEqual([first, second].map(({ id, bindings }) => ({ id, bindings })));
});

it('allows a later agreement for the remaining problem after paying the first', () => {
  const game = setup();
  game.sign(0);
  game.clear(0);
  game.sign(0);
  expect(game.sign(0)).toMatchObject({ eventId: 'portalReview' });
  expect(game.sign(1)).toMatchObject({ eventId: 'portalSign' });
  expect(game.states().map(row => row?.state?.status)).toEqual(['paid', 'active']);
  expect(game.agreements().map(row => row.bindings.problem)).toEqual(game.problems);
});

it('admits crossing without any contract and grants no retroactive credit', () => {
  const game = setup();
  game.clear(0);
  expect(game.sign(0)).toMatchObject({ eventId: 'portalReview' });
  game.clear(1);
  expect(game.cross()).toMatchObject({ executed: true });
  expect(game.sign(1)).toMatchObject({ eventId: 'portalReview' });
  expect(game.agreements()).toEqual([]);
  expect(game.tokens()).toBe(0);
});

it('clears a problem resolved by a third party without granting the executor credit', () => {
  const game = setup();
  game.sign(1);
  const { id } = game.world.createCharacter({ definitionId: 'player', position: { x: 5, y: 8 } });
  const command = () => game.world.interact({ actorId: id, targetId: game.obstacles[1], random: () => 0 });
  expect(command()).toMatchObject({ executed: true, killed: false });
  expect(command()).toMatchObject({ executed: true, killed: true });
  expect(game.blocks()).toEqual([1, 0]);
  expect(game.states()[1]?.state?.status).toBe('cancelled');
  expect(game.panel()).toContain('Leste · livre · encerrado sem crédito');
  expect(game.sign(1)).toMatchObject({ eventId: 'portalReview' });
  expect(game.tokens()).toBe(0);
});

it('keeps the exact credit after a refused transfer and prevents a reentrant second payout', () => {
  const game = setup();
  game.sign(0);
  game.sign(1);
  game.clear(0);
  game.clear(1);
  game.world.registerDefinitions({ events: [{
    id: 'movePortalFloat', conditions: [], outcomes: [{ id: 'ok', weight: 1,
      operations: [{ type: 'transfer', legs: [{ from: 'actor', to: 'target', resource: 'token', amount: 2 }] }],
      feedback: { color: '#ffffff', durationMs: 0, message: 'Caixa transferido.' },
    }],
  }] });
  const moveFloat = (actorId: string, targetId: string) => game.world.command({
    actorId, targetId, eventId: 'movePortalFloat', random: () => 0,
  });
  expect(moveFloat(game.desks[0], game.issuer).executed).toBe(true);
  expect(game.sign(0)).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(game.states().map(row => row?.state?.status)).toEqual(['fulfilled', 'fulfilled']);
  expect(moveFloat(game.issuer, game.desks[0]).executed).toBe(true);
  const nested = game.world.interact({ actorId: game.executor, targetId: game.desks[0], random: () => {
    expect(game.sign(0)).toMatchObject({ executed: true, eventId: 'portalPay' });
    return 0;
  } });
  expect(nested).toMatchObject({ executed: false, reason: 'stateEquals' });
  expect(game.tokens()).toBe(2);
  expect(game.states().map(row => row?.state?.status)).toEqual(['paid', 'fulfilled']);
});

it('keeps consultation silent and produces the same state with auditing enabled or disabled', () => {
  const simulate = (enabled: boolean) => {
    const game = setup(enabled);
    const before = game.world.inspect.list();
    const random = vi.spyOn(Math, 'random');
    game.world.audit.clear();
    try {
      expect(game.world.query.interaction(game.executor, game.desks[0])).toEqual({ eventId: 'portalSign' });
      expect(game.panel()).toContain('2 problemas pendentes');
      expect(game.panel()).toContain('acordo disponível');
      expect(random).not.toHaveBeenCalled();
    } finally { random.mockRestore(); }
    expect(game.world.inspect.list()).toEqual(before);
    expect(game.world.audit.records()).toEqual([]);
    game.sign(0); game.sign(1); game.clear(1); game.clear(0); game.sign(0);
    expect(game.world.query.missions()).toEqual([]);
    return game.world.inspect.list();
  };
  expect(simulate(true)).toEqual(simulate(false));
});

it('chooses Breakdown once at assembly and credits only successful repairs at the right station', () => {
  const draw = vi.fn(() => 0.99);
  const game = setup(true, draw);
  const alloy = (id = game.executor) => game.world.query.character(id)!.resources.alloy ?? 0;
  expect(draw).toHaveBeenCalledTimes(1);
  expect(game.agreements()).toEqual([]);
  expect(game.blocks()).toEqual([1, 1]);
  expect(alloy()).toBe(2);
  expect(game.panel()).toContain('componente avariado');
  expect(game.sign(0)).toMatchObject({ eventId: 'portalSign' });
  expect(game.sign(1)).toMatchObject({ eventId: 'portalSign' });

  expect(game.act(game.obstacles[1])).toMatchObject({ eventId: 'portalRepair', killed: false, facts: [{ type: 'portalProblemResolved' }] });
  expect(game.panel()).toContain('Leste · livre · 2 fichas a receber');
  expect(game.panel()).toContain('Liga 1');
  expect(game.world.query.character(game.obstacles[1])!.alive).toBe(true);
  expect(game.act(game.obstacles[1])).toMatchObject({ executed: false, reason: 'compare' });
  expect([alloy(), alloy(game.obstacles[0]), alloy(game.obstacles[1])]).toEqual([1, 0, 1]);
  expect(game.states().map(row => row?.state?.status)).toEqual(['active', 'fulfilled']);
  expect(game.cross()).toMatchObject({ executed: false });

  const { id } = game.world.createCharacter({ definitionId: 'player', position: { x: 3, y: 8 } });
  expect(game.world.interact({ actorId: id, targetId: game.obstacles[0] })).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(game.blocks()).toEqual([1, 0]);
  expect(game.act(game.obstacles[0])).toMatchObject({ eventId: 'portalRepair' });
  expect(game.cross()).toMatchObject({ executed: true });
  expect(game.states().map(row => row?.state?.status)).toEqual(['fulfilled', 'fulfilled']);
  expect(game.sign(1)).toMatchObject({ eventId: 'portalPay' });
  expect(game.states().map(row => row?.state?.status)).toEqual(['fulfilled', 'paid']);
  expect(game.tokens()).toBe(2);
  expect(draw).toHaveBeenCalledTimes(1);
  expect(setup().blocks()).toEqual([1, 1]);
});

it('also opens a repaired passage without agreements or retroactive credit', () => {
  const game = setup(false, () => 0.75);
  expect(game.act(game.obstacles[0])).toMatchObject({ eventId: 'portalRepair' });
  expect(game.sign(0)).toMatchObject({ eventId: 'portalReview' });
  expect(game.act(game.obstacles[1])).toMatchObject({ eventId: 'portalRepair' });
  expect(game.cross()).toMatchObject({ executed: true });
  expect(game.agreements()).toEqual([]);
  expect(game.tokens()).toBe(0);
});
