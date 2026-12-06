import { expect, it } from 'vitest';
import { createWorld } from '../src/content/originGates';
import { ExpeditionTurns } from '../src/content/expedition/turns';
import { guardian, pact } from '../src/content/expedition/sites';
import { knowledge, strike } from '../src/content/expedition/rules';

function expedition(sample = 0, audit = true) {
  const world = createWorld('fragment-expedition', { enabled: audit, capacity: 6000 }, () => sample);
  const turns = new ExpeditionTurns(world, () => 0);
  const id = (ref: string) => world.resolveReference(ref).id;
  const read = (ref: string) => world.query.character(id(ref))!;
  const player = () => world.query.character(turns.playerId)!;
  const act = (ref: string) => turns.interact(id(ref));
  const use = (ref: string) => {
    const result = act(ref);
    expect(result.executed, ref).toBe(true);
    if (!result.executed) throw new Error(result.message ?? result.reason);
    return result;
  };
  const walk = (keys: string) => {
    const moves = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] } as const;
    for (const key of keys) {
      const [dx, dy] = moves[key as keyof typeof moves];
      expect(turns.move(dx, dy), `step ${key} from ${JSON.stringify(player().position)}`).toBe(true);
    }
  };
  const enter = () => { walk('wddw'); use('outpost#rails'); };
  const takeCord = () => { walk('saa'); use('outpost#store'); walk('ddw'); };
  const joinSena = () => { walk('d'); use('rift#sena'); walk('dd'); };
  return { world, turns, id, read, player, act, use, walk, enter, takeCord, joinSena };
}

it('analyzes a living Marulha, acquires a finite moult and changes water access at the cost of force', () => {
  const game = expedition();
  const { walk, use, act, turns, player, read, world } = game;
  const homonym = world.createCharacter({ definitionId: world.player.definitionId, position: { x: 1, y: 1 } });
  walk('waaw');
  const scan = use('root#marulha');
  expect(scan.feedback.message).toBe(knowledge.analyzed);
  expect(read('root#marulha')).toMatchObject({ alive: true });
  expect(player()).toMatchObject({ state: { analyzed: true, force: 18, aquatic: false }, resources: {} });
  use('root#marulha');
  expect(player().resources.moult).toBe(1);
  expect(act('root#marulha')).toMatchObject({ reason: 'transferUnavailable' });
  walk('d');
  use('outpost#cabinet');
  expect(player()).toMatchObject({ state: { force: 11, aquatic: true }, resources: { moult: 0 } });
  const settled = player();
  expect(use('outpost#cabinet').feedback.message).toMatch(/já expressa/);
  expect(player()).toEqual(settled);
  expect(world.query.character(homonym.id)).toMatchObject({ state: { force: 18, aquatic: false } });
  walk('sdddw');
  use('outpost#rails');
  walk('dsdsdd');
  expect(player().position).toEqual({ x: 5, y: 6, space: 'fenda' });
  walk('dddw');
  use('rift#cache');
  expect(turns.guardian.hp).toBe(turns.guardian.maxHp);
  walk('saaaawaa');
  use('rift#rails');
  expect(player()).toMatchObject({ id: turns.playerId, hp: 100, resources: { fragment: 1, moult: 0 }, state: { aquatic: true, force: 11 } });
});

it('can cross by knowing the sluice, leave the guardian alive and choose where the fragment goes', () => {
  const game = expedition(0, false);
  const { walk, use, act, enter, turns, player, read, world } = game;
  enter();
  walk('dsdss');
  expect(act('rift#sluice')).toMatchObject({ executed: false, message: expect.stringContaining('croqui') });
  walk('wwa');
  use('rift#chart');
  walk('dss');
  use('rift#sluice');
  walk('dw');
  use('rift#cache');
  expect(act('rift#cache')).toMatchObject({ reason: 'transferUnavailable' });
  expect(player()).toMatchObject({ state: { aquatic: false, charted: true }, resources: { fragment: 1 } });
  expect(turns.guardian.hp).toBe(144);
  walk('sa');
  use('rift#sluiceBack');
  walk('wwa');
  use('rift#rails');
  walk('saaa');
  use('outpost#ivo');
  expect(read('outpost#ivo').resources.fragment).toBe(1);
  expect(use('outpost#ivo').feedback.message).toBe(knowledge.echoHeard);
  expect(player().state?.echoHeard).toBe(true);
  expect(player().resources.fragment).toBe(0);
  expect(read('outpost#mara').resources.fragment).toBeUndefined();
  expect(world.audit.records()).toEqual([]);
});

it('changes actual options and enemy reach with reproducible weather', () => {
  const low = expedition(0.49);
  const rough = expedition(0.5);
  expect(rough.world.inspect.list()).toEqual(expedition(0.99).world.inspect.list());
  expect(low.read('root#marulha').position.space).toBeUndefined();
  expect(rough.read('root#marulha').position.space).toBe('fenda');
  expect(low.turns.guardian.state?.reach).toBe(2);
  expect(rough.turns.guardian.state?.reach).toBe(3);
  for (const game of [low, rough]) {
    game.enter();
    game.walk('ds');
    game.use('rift#chart');
    game.walk('dss');
  }
  expect(low.act('rift#sluice')).toMatchObject({ executed: true });
  expect(rough.act('rift#sluice')).toMatchObject({ executed: false, message: expect.stringContaining('ressaca') });
  rough.walk('wwawaww');
  rough.use('root#marulha');
  rough.use('root#marulha');
  rough.walk('ss');
  rough.use('rift#rails');
  rough.walk('saaaw');
  rough.use('outpost#cabinet');
  expect(rough.player()).toMatchObject({ state: { aquatic: true }, hp: 100 });
});

it('warns before a pulse, lets a player evade by moving, and defeats an unprepared stationary attacker', () => {
  const { enter, walk, use, player, turns, world } = expedition();
  enter();
  walk('dd');
  expect(turns.posture).toMatchObject({ phase: 'aiming', targetId: turns.playerId });
  expect(player().hp).toBe(100);
  walk('d');
  expect(turns.message).toContain('tile marcado');
  expect(player().hp).toBe(100);
  for (let hit = 0; hit < 6; hit++) use('root#sentinel');
  expect(player()).toMatchObject({ hp: 0, alive: false });
  expect(turns.guardian.hp).toBe(36);
  expect(turns.move(-1, 0)).toBe(false);
  expect(turns.message).toContain('Você caiu');
  expect(world.audit.records().filter(row => row.category === 'fact' && row.status === 'emitted')).toContainEqual(
    expect.objectContaining({ data: { type: 'characterDied', actorId: turns.guardianId, targetId: turns.playerId } }),
  );
});

it('fights beside a recruited concrete ally and delivers the fragment to the lighthouse', () => {
  const { takeCord, enter, joinSena, use, walk, world, turns, read, player } = expedition();
  takeCord();
  enter();
  joinSena();
  expect(turns.companionJoined).toBe(true);
  expect(turns.companion.position).toEqual({ x: 4, y: 3, space: 'fenda' });
  world.audit.clear();
  for (let hit = 0; hit < 4; hit++) use('root#sentinel');
  expect(turns.guardian.alive).toBe(false);
  expect(turns.companion.hp).toBe(52);
  expect(player()).toMatchObject({ hp: 42, state: { aquatic: false, force: 18 } });
  expect(read('outpost#mara').state?.bridgeClear).toBe(true);
  expect(read('rift#cache').state?.quiet).toBe(true);
  const records = world.audit.records();
  const death = records.find(row => row.category === 'fact' && row.status === 'emitted'
    && typeof row.data === 'object' && row.data !== null && 'type' in row.data && row.data.type === 'characterDied')!;
  expect(death.data).toEqual({ type: 'characterDied', actorId: turns.companionId, targetId: turns.guardianId });
  expect(records.filter(row => row.traceId === death.traceId && row.category === 'reaction' && row.status === 'applied')).toHaveLength(2);
  walk('ddd');
  expect(use('rift#cache').feedback.message).toContain('silenciou');
  walk('aaaaas');
  use('rift#rails');
  walk('sa');
  use('outpost#mara');
  expect(read('outpost#mara').resources.fragment).toBe(1);
  expect(read('outpost#ivo').resources.fragment).toBeUndefined();
  expect(world.query.characters().reduce((sum, entity) => sum + (entity.resources.fragment ?? 0), 0)).toBe(1);
  expect(player().hp).toBe(42);
  expect(turns.companionJoined).toBe(true);
});

it('allows a recall to save Sena and otherwise preserves the same fallen companion across travel', () => {
  for (const save of [true, false]) {
    const { takeCord, enter, joinSena, walk, use, turns, world } = expedition();
    takeCord(); enter(); joinSena();
    walk('s');
    turns.wait();
    expect(turns.posture).toMatchObject({ phase: 'aiming', targetId: turns.companionId });
    const origin = turns.companion.position;
    if (save) turns.recall();
    else turns.wait();
    expect(turns.companion.alive).toBe(save);
    if (save) expect(turns.companion.position).not.toEqual(origin);
    expect(turns.companionJoined).toBe(true);
    walk('aa');
    use('rift#rails');
    use('outpost#rails');
    expect(turns.companion).toMatchObject({ id: turns.companionId, alive: save });
    const [pactRow] = world.query.relations({ definitionId: pact.id, sourceId: turns.companionId, targetId: turns.playerId });
    expect(pactRow.intensity).toBe(1);
    expect(expedition().turns).toMatchObject({ companionJoined: false, companion: { hp: 52 }, guardian: { hp: 144 } });
  }
});

it('can combine adaptation, alliance and knowledge in the same journey', () => {
  const { takeCord, walk, use, joinSena, turns, player } = expedition();
  takeCord();
  walk('waaw');
  use('root#marulha');
  use('root#marulha');
  walk('d');
  use('outpost#cabinet');
  walk('sdddw');
  use('outpost#rails');
  joinSena();
  for (let hit = 0; hit < 5; hit++) use('root#sentinel');
  expect(turns.guardian.alive).toBe(false);
  expect(turns.companion.alive).toBe(true);
  walk('saa');
  use('rift#chart');
  expect(player().state).toMatchObject({ force: 11, aquatic: true, charted: true });
});

it('keeps the original guardian context when a different instance of the same definition dies', () => {
  const { world, turns, read, player } = expedition();
  const twin = world.createCharacter({ definitionId: guardian.id, position: { x: 4, y: 4 } });
  expect(world.query.character(twin.id)).toMatchObject({ name: turns.guardian.name, definitionId: turns.guardian.definitionId });
  let died = false;
  for (let hit = 0; hit < 8; hit++) {
    const result = world.command({ eventId: strike.id, actorId: turns.playerId, targetId: twin.id });
    if (result.executed) died = result.killed;
  }
  expect(died).toBe(true);
  expect(turns.guardian.hp).toBe(144);
  expect(read('outpost#mara').state?.bridgeClear).toBe(false);
  expect(read('rift#cache').state?.quiet).toBe(false);
  expect(player().state).toMatchObject({ force: 18, aquatic: false });
});
