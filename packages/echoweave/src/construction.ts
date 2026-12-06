import { AuditLog, audited, note, type AuditOptions, type AuditScope } from './audit.js';
import { DefinitionRegistry, ownData } from './definitions.js';
import { createCharacterInstance, type CharacterConfig } from './instances.js';
import { bindRootSymbol } from './references.js';
import { initialState, validateStateKey, validateStateSchema, validateStateValue, type StateSchema } from './narrative-state.js';
import { createIdentityStore, type FactionState, type GameState, type IdentityStore, type MissionState, type RelationState, type TerrainAccess, type WorldMap } from './state.js';

export interface WorldConfig {
  map: WorldMap;
  /** Additional maps with independent coordinates in the same instance registry. */
  spaces?: Readonly<Record<string, WorldMap>>;
  /** Override walking access to a terrain by testing a field on the moving character. */
  terrainAccess?: TerrainAccess;
  player: CharacterConfig;
  scenarioId?: string;
  audit?: AuditOptions | AuditLog;
  state?: StateSchema;
  /** Content adapters can enable a subset; additions enable newly registered missions. */
  missions?: readonly string[];
}
function validateMap(map: WorldMap): void {
  if (!Array.isArray(map) || !map.length || !Array.isArray(map[0]) || !map[0].length
    || Array.from(map).some(row => !Array.isArray(row) || row.length !== map[0].length
      || Array.from(row).some(tile => tile !== 'land' && tile !== 'water'))) {
    throw new Error('Invalid rectangular land/water map');
  }
}
export function syncDefinitions(world: GameState): void {
  const catalog = world.definitions.catalog();
  world.objectDefinitions = catalog.characters;
  world.factionDefinitions = catalog.factions;
  world.eventDefinitions = catalog.events;
  world.relationDefinitions = catalog.relations;
  world.reactionDefinitions = catalog.reactions;
}
export function registerDefinitions(world: GameState, batch: Parameters<DefinitionRegistry['register']>[0]): void {
  const old = world.definitions.catalog();
  world.definitions.register(batch, world.audit);
  syncDefinitions(world);
  world.missionDefinitions = [...world.missionDefinitions, ...Object.values(world.definitions.catalog().missions).filter(d => !Object.hasOwn(old.missions, d.id))];
}
export function createWorldState(definitions: DefinitionRegistry, config: WorldConfig, parent?: AuditScope): GameState {
  const audit = config.audit instanceof AuditLog ? config.audit : new AuditLog(config.audit);
  return audited(parent ?? audit, { category: 'world', data: { scenarioId: config.scenarioId ?? 'external' } }, current => {
    const map = ownData(config.map);
    validateMap(map);
    const spaces = ownData(config.spaces);
    if (spaces !== undefined) {
      if (!spaces || typeof spaces !== 'object' || Array.isArray(spaces)) throw new Error('Invalid space maps');
      for (const [name, spaceMap] of Object.entries(spaces)) {
        if (!name.trim()) throw new Error('Space name must not be empty');
        validateMap(spaceMap);
      }
    }
    const registry = definitions.fork();
    const catalog = registry.catalog();
    const stateSchema = ownData(config.state);
    if (stateSchema !== undefined) validateStateSchema(stateSchema);
    const terrainAccess = ownData(config.terrainAccess);
    if (terrainAccess !== undefined) {
      if (!terrainAccess || typeof terrainAccess !== 'object' || Array.isArray(terrainAccess)) throw new Error('Invalid terrain access');
      for (const [tile, rule] of Object.entries(terrainAccess)) {
        if ((tile !== 'land' && tile !== 'water') || !rule || typeof rule !== 'object'
          || Object.keys(rule).length !== 2 || !Object.hasOwn(rule, 'key') || !Object.hasOwn(rule, 'value')) throw new Error('Invalid terrain access rule');
        validateStateKey(rule.key);
        validateStateValue(rule.value);
      }
    }
    const enabled = config.missions ?? Object.keys(catalog.missions);
    for (const id of enabled) if (!Object.hasOwn(catalog.missions, id)) throw new Error(`Unknown mission: ${id}`);
    const world = {
      ...createIdentityStore(audit), scenario: config.scenarioId ?? 'external', map, definitions: registry,
      ...(spaces === undefined ? {} : { spaces }),
      ...(terrainAccess === undefined ? {} : { terrainAccess }),
      ...(stateSchema === undefined ? {} : { stateSchema, ...initialState(stateSchema) }),
      entities: [],
      rootSymbols: Object.create(null), compositionAliases: Object.create(null),
      get missions() { return Object.values((this as IdentityStore).instances).filter((item): item is MissionState => item.kind === 'mission'); },
      get factions() { return Object.values((this as IdentityStore).instances).filter((item): item is FactionState => item.kind === 'faction'); },
      get relationInstances() { return Object.values((this as IdentityStore).instances).filter((item): item is RelationState => item.kind === 'relation'); },
      missionDefinitions: enabled.map(id => catalog.missions[id]),
      objectDefinitions: catalog.characters, factionDefinitions: catalog.factions, eventDefinitions: catalog.events,
      relationDefinitions: catalog.relations, reactionDefinitions: catalog.reactions,
      factSubscriptions: Object.create(null), processedFacts: new WeakSet(),
    } as unknown as GameState;
    Object.defineProperty(world, 'audit', { value: audit, enumerable: false });
    note(current, { category: 'definition', status: 'attached', definitionIds: Object.values(catalog).flatMap(records => Object.keys(records)), data: { source: 'immutableRegistrySnapshot' } });
    world.player = createCharacterInstance(world, config.player, current, false);
    if (config.player.key !== 'player') bindRootSymbol(world, 'player', world.player.id, current);
    note(current, { category: 'world', status: 'configured', instanceIds: [world.player.id], data: { auxiliary: 'player', map,
      ...(spaces === undefined ? {} : { spaces }), ...(terrainAccess === undefined ? {} : { terrainAccess }),
    } });
    if (world.state !== undefined) note(current, { category: 'world', status: 'configured', data: { auxiliary: 'narrativeState', state: world.state } });
    return world;
  });
}
