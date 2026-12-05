import { expect, it } from 'vitest';
import { createWorld } from '../src/content/originGates';
import { city, recognition } from '../src/content/forgotten-city/sites';
import { forgottenCityPanel } from '../src/render/forgottenCity';
import { interactWith } from './fixtures/actions';

function journey(sample = 0, audit = true) {
  const world = createWorld('forgotten-city', { enabled: audit, capacity: 6000 }, () => sample);
  const actorId = world.player.id;
  const id = (ref: string) => world.resolveReference(ref).id;
  const player = () => world.query.character(actorId)!;
  const state = (ref: string) => world.query.state(id(ref));
  const act = (ref: string) => interactWith(world, id(ref));
  const cityInstances = () => world.query.compositions({ definitionId: city.id });
  const recognitionOf = (ref: string) => world.query.relations({
    definitionId: recognition.id, sourceId: id(ref), targetId: actorId,
  });
  return { world, actorId, id, player, state, act, cityInstances, recognitionOf };
}

it('carries knowledge and material through three localities and returns to unlock the archive', () => {
  const game = journey();
  const { act, player, state } = game;
  expect(act('village#archive')).toMatchObject({ executed: false, reason: 'stateEquals' });
  expect(act('village#ina')).toMatchObject({ executed: true, outcomeId: 'learned' });
  expect(player().state).toMatchObject({ legend: true, cityVisited: false });
  expect(act('root#lensCase')).toMatchObject({ executed: true });
  expect(act('village#ferry')).toMatchObject({ executed: true });
  expect(player()).toMatchObject({
    id: game.actorId, hp: 100, position: { space: 'esteiro' }, resources: { lens: 1 },
    state: { legend: true, cityVisited: false },
  });
  expect(act('estuary#portico')).toMatchObject({ executed: false, reason: 'stateEquals' });
  expect(act('estuary#beacon')).toMatchObject({ executed: true });
  expect(act('estuary#portico')).toMatchObject({ executed: true });
  expect(player()).toMatchObject({ id: game.actorId, position: { space: 'veu' }, state: { legend: true, cityVisited: true, cityHistory: false } });
  expect(act('city#epitaph')).toMatchObject({ executed: true, outcomeId: 'learned' });
  expect(act('city#echoTable')).toMatchObject({ executed: true, outcomeId: 'learned' });
  expect(act('city#echoTable')).toMatchObject({ executed: true, outcomeId: 'reviewed' });
  expect(act('city#returnArch')).toMatchObject({ executed: true });
  expect(state('estuary#portico').lit).toBe(true);
  expect(act('estuary#ferry')).toMatchObject({ executed: true });
  expect(player().position.space).toBeUndefined();
  expect(player().state).toMatchObject({ archiveRhythm: true, cityHistory: true });
  expect(state('village#archive').opened).toBe(false);
  expect(act('village#archive')).toMatchObject({ executed: true, outcomeId: 'unlocked' });
  expect(act('village#archive')).toMatchObject({ executed: true, outcomeId: 'transferred' });
  expect(act('village#archive')).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(player().resources).toMatchObject({ record: 1, lens: 0 });
  expect(game.world.query.missions()).toEqual([]);
});

it('can spend the same lens differently, find the city via the verse, and leave the pórtico closed', () => {
  const { act, player, state, recognitionOf, world } = journey();
  expect(act('root#lensCase').executed).toBe(true);
  expect(act('village#beacon')).toMatchObject({ executed: true, eventId: 'forgotten-city/events/installLens' });
  expect(act('village#mural')).toMatchObject({ executed: true, outcomeId: 'read' });
  expect(act('village#ferry').executed).toBe(true);
  expect(act('estuary#steps')).toMatchObject({ executed: false, reason: 'stateEquals' });
  expect(act('root#tideBook')).toMatchObject({ executed: true, outcomeId: 'learned' });
  expect(act('estuary#steps')).toMatchObject({ executed: true, eventId: 'forgotten-city/events/throughFog' });
  expect(player().state).toMatchObject({ legend: false, tideVerse: true, cityVisited: true });
  expect(state('estuary#portico').lit).toBe(false);
  expect(recognitionOf('estuary#neri')).toEqual([]);
  expect(act('city#returnArch').executed).toBe(true);
  expect(act('estuary#ferry').executed).toBe(true);
  expect(state('village#mural').lit).toBe(true);
  expect(recognitionOf('village#ina')).toMatchObject([{ intensity: 1 }]);
  expect(forgottenCityPanel(world, player(), []).status).toContain('Ina reconhece seu auxílio.');
});

it('uses the controlled sample to change a route requirement and the distribution of sources', () => {
  const fog = journey(0.49);
  const low = journey(0.5);
  expect(low.world.inspect.list()).toEqual(journey(0.99).world.inspect.list());
  expect(fog.world.query.state().tide).toBe('nevoa');
  expect(low.world.query.state().tide).toBe('vazante');
  expect(fog.world.query.character(fog.id('root#lensCase'))!.position.space).toBeUndefined();
  expect(low.world.query.character(low.id('root#lensCase'))!.position.space).toBe('esteiro');
  expect(fog.world.query.character(fog.id('root#tideBook'))!.position.space).toBe('esteiro');
  expect(low.world.query.character(low.id('root#tideBook'))!.position.space).toBeUndefined();
  for (const game of [fog, low]) expect(game.act('village#ferry').executed).toBe(true);
  expect(fog.act('estuary#steps')).toMatchObject({ executed: false, reason: 'stateEquals' });
  expect(low.act('estuary#steps')).toMatchObject({ executed: true, eventId: 'forgotten-city/events/throughLowTide' });
  expect(low.player().state).toMatchObject({ legend: false, tideVerse: false, cityVisited: true });
});

it('resolves the shared action by concrete relation endpoints and applies each consequence once', () => {
  const game = journey();
  const { world, actorId, act, id, state, recognitionOf } = game;
  const home = world.query.character(id('village#beacon'))!;
  const shore = world.query.character(id('estuary#beacon'))!;
  expect(home).toMatchObject({ name: shore.name, definitionId: shore.definitionId, position: { x: shore.position.x, y: shore.position.y } });
  expect(home.id).not.toBe(shore.id);
  expect(act('root#lensCase').executed).toBe(true);
  expect(act('village#ferry').executed).toBe(true);
  expect(world.interact({ actorId, targetId: home.id })).toMatchObject({ executed: false, reason: 'adjacent' });
  world.audit.clear();
  expect(act('estuary#beacon')).toMatchObject({
    executed: true, eventId: 'forgotten-city/events/installLens',
    facts: [{ type: 'forgottenCityLensInstalled', actorId, targetId: shore.id }],
  });
  expect(state('estuary#portico').lit).toBe(true);
  expect(recognitionOf('estuary#neri')).toMatchObject([{ intensity: 1 }]);
  expect(state('village#mural').lit).toBe(false);
  expect(recognitionOf('village#ina')).toEqual([]);
  expect(act('estuary#beacon')).toMatchObject({ executed: false, reason: 'transferUnavailable' });
  expect(recognitionOf('estuary#neri')[0].intensity).toBe(1);

  const records = world.audit.records();
  const facts = records.filter(record => record.category === 'fact' && record.status === 'emitted');
  expect(facts).toHaveLength(1);
  const reactions = records.filter(record => record.category === 'reaction' && record.status === 'applied');
  expect(reactions).toHaveLength(2);
  expect(reactions.every(record => record.traceId === facts[0].traceId && record.sequence > facts[0].sequence)).toBe(true);
});

it('keeps the city and its objects unique across repeated arrivals and isolates a new game', () => {
  const before = journey(0.5);
  const fresh = journey(0.5);
  const initial = before.world.inspect.list();
  const [cityInstance] = before.cityInstances();
  const table = before.id('city#echoTable');
  expect(cityInstance.origin.space).toBe('veu');
  for (let visit = 0; visit < 2; visit++) {
    expect(before.act('village#ferry').executed).toBe(true);
    expect(before.act('estuary#steps').executed).toBe(true);
    expect(before.id('city#echoTable')).toBe(table);
    expect(before.cityInstances()).toEqual([cityInstance]);
    expect(before.act('city#echoTable')).toMatchObject({ executed: true, outcomeId: visit === 0 ? 'learned' : 'reviewed' });
    expect(before.act('city#returnArch').executed).toBe(true);
    expect(before.act('estuary#ferry').executed).toBe(true);
  }
  expect(before.act('village#archive')).toMatchObject({ outcomeId: 'unlocked' });
  expect(before.act('village#archive')).toMatchObject({ outcomeId: 'transferred' });
  expect(journey(0.5).world.inspect.list()).toEqual(initial);
  expect(fresh.world.inspect.list()).toEqual(initial);
  expect(fresh.world.audit.worldId).not.toBe(before.world.audit.worldId);
  expect(fresh.player().state).toMatchObject({ cityVisited: false, archiveRhythm: false });
  expect(fresh.state('village#archive').opened).toBe(false);
  expect(fresh.player().resources).toEqual({});
});

it('retains a carried lens and independent discoveries through repeated travel with audit disabled', () => {
  const { act, world, player } = journey(0.5, false);
  expect(act('root#tideBook').executed).toBe(true);
  expect(act('village#ferry').executed).toBe(true);
  expect(act('root#lensCase').executed).toBe(true);
  expect(act('estuary#steps').executed).toBe(true);
  expect(act('city#epitaph').executed).toBe(true);
  expect(act('city#returnArch').executed).toBe(true);
  expect(act('estuary#ferry').executed).toBe(true);
  expect(player()).toMatchObject({
    resources: { lens: 1 },
    state: { tideVerse: true, legend: false, cityVisited: true, cityHistory: true, archiveRhythm: false },
  });
  expect(world.audit.records()).toEqual([]);
});
