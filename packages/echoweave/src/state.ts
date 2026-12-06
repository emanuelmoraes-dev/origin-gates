import type { DefinitionRegistry, FactionDefinition } from './definitions.js';
import type { EventDefinition, Fact, ReactionDefinition } from './events.js';
import type { ContextualReference } from './contextual.js';
import { initialState, type StateSchema, type StateValue, type StateValues } from './narrative-state.js';
import { AuditLog, audited, auditScope, auditSource, mutation, note, type AuditScope } from './audit.js';
import { inspectInstance } from './inspection.js';

/** Tile coordinates in the default map, or in a named space of the same world. */
export interface Position { x: number; y: number; space?: string }
export interface InteractionBinding {
  readonly event: string;
  readonly context?: { readonly offer: 'target' };
}
export interface ObjectDefinition {
  readonly id: string;
  readonly name: string;
  readonly maxHp: number;
  readonly color: string;
  readonly damage?: number;
  readonly attackable?: boolean;
  readonly interactions?: readonly InteractionBinding[];
  readonly offer?: OfferDefinition;
  readonly state?: StateSchema;
}
export interface Identity { readonly id: string; readonly definitionId: string; readonly createdByCompositionId?: string }
export interface OfferDefinition {
  readonly mission: string; readonly name: string; readonly target: string;
  readonly opponent: string; readonly spawn: Position;
}
export interface MissionOffer extends Omit<OfferDefinition, 'opponent'> { readonly opponentId: string }
export interface EntityState extends Identity {
  readonly kind: 'character';
  readonly definition: ObjectDefinition;
  position: Position;
  hp: number;
  attributes: Record<string, number>;
  resources: Record<string, number>;
  interactions?: readonly InteractionBinding[];
  factionId?: string;
  offer?: MissionOffer;
  label?: string;
  references: Record<string, string>;
  readonly state?: StateValues;
}
export type Tile = 'land' | 'water';
export type WorldMap = readonly (readonly Tile[])[];
export type TerrainAccess = Readonly<Partial<Record<Tile, { readonly key: string; readonly value: StateValue }>>>;
export type MissionStatus = 'available' | 'active' | 'ready' | 'completed';
export interface MissionDefinition {
  readonly id: string; readonly name: string;
  readonly initialStatus: 'active'; readonly reactions: readonly string[];
}
export interface MissionState extends Identity {
  readonly kind: 'mission';
  readonly executorId: string; readonly contractorId: string;
  readonly targetId: string; readonly opponentId: string;
  readonly name: string;
  status: Exclude<MissionStatus, 'available'>;
}
export interface FactionState extends Identity { readonly kind: 'faction'; readonly name: string }
export interface RelationDefinition {
  readonly id: string; readonly name: string; readonly reactions: readonly string[];
  readonly sourceKinds: readonly WorldInstance['kind'][];
  readonly targetKinds: readonly WorldInstance['kind'][];
  readonly unique: boolean;
  readonly intensity?: { readonly min: number; readonly max: number };
  readonly state?: StateSchema;
}
export interface RelationState extends Identity {
  readonly kind: 'relation'; readonly sourceId: string; readonly targetId: string;
  intensity: number;
  readonly state?: StateValues;
}
export interface CompositionState extends Identity {
  readonly kind: 'composition';
  readonly origin: Position;
  readonly key?: string;
  readonly symbols: Readonly<Record<string, string>>;
  readonly bindings: Readonly<Record<string, string>>;
  readonly roles: Record<string, string | null>;
  readonly state?: StateValues;
}
export type WorldInstance = EntityState | MissionState | FactionState | RelationState | CompositionState;
/** Sufficient for reference/category validation, including not-yet-created members. */
export type InstanceIdentity = Pick<WorldInstance, 'id' | 'definitionId' | 'kind'>;
export interface InstanceLookup { readonly instances: Readonly<Record<string, InstanceIdentity>> }
export const instanceKinds: readonly WorldInstance['kind'][] = ['character', 'faction', 'mission', 'relation', 'composition'];
export interface IdentityStore { nextId: number; instances: Record<string, WorldInstance>; readonly audit?: AuditLog }
export function createIdentityStore(audit = new AuditLog()): IdentityStore {
  return Object.defineProperty({ nextId: 1, instances: {} }, 'audit', { value: audit, enumerable: false });
}
export function registerInstance(store: IdentityStore, instance: WorldInstance, scope?: AuditScope): void {
  const current = auditScope(auditSource(store, scope));
  store.instances[instance.id] = instance;
  note(current, { category: 'instance', status: 'created', instanceIds: [instance.id], definitionIds: [instance.definitionId], data: inspectInstance(instance) });
}
export const instanceIdAt = (index: number) => `entity_${String(index).padStart(6, '0')}`;
export function identity(store: IdentityStore, definitionId: string, scope?: AuditScope, createdByCompositionId?: string): Identity {
  if (createdByCompositionId !== undefined) resolve(store, createdByCompositionId, 'composition');
  const source = auditSource(store, scope);
  const before = store.nextId;
  const result: Identity = { id: instanceIdAt(store.nextId++), definitionId, ...(createdByCompositionId === undefined ? {} : { createdByCompositionId }) };
  note(auditScope(source), { category: 'instance', status: 'allocated', instanceIds: [result.id], definitionIds: [definitionId], data: { nextIdBefore: before, nextIdAfter: store.nextId } });
  return result;
}
export function resolve<K extends WorldInstance['kind']>(store: IdentityStore, id: string, kind: K): Extract<WorldInstance, { kind: K }>;
export function resolve<K extends WorldInstance['kind']>(store: InstanceLookup, id: string, kind: K): InstanceIdentity & { kind: K };
export function resolve<K extends WorldInstance['kind']>(store: InstanceLookup, id: string, kind: K): InstanceIdentity & { kind: K } {
  const entity = store.instances[id];
  if (!entity || entity.kind !== kind) throw new Error(`Invalid ${kind} reference: ${id}`);
  return entity as InstanceIdentity & { kind: K };
}

export function compositionOwner(world: GameState, instance: Identity): CompositionState | undefined {
  const ownerId = instance.createdByCompositionId;
  return ownerId === undefined ? undefined : resolve(world, ownerId, 'composition');
}
export interface GameState extends IdentityStore {
  scenario: string;
  readonly map: WorldMap;
  readonly spaces?: Readonly<Record<string, WorldMap>>;
  readonly terrainAccess?: TerrainAccess;
  readonly stateSchema?: StateSchema;
  readonly state?: StateValues;
  readonly definitions: DefinitionRegistry;
  readonly rootSymbols: Record<string, string>;
  readonly compositionAliases: Record<string, string>;
  factionDefinitions: Readonly<Record<string, FactionDefinition>>;
  eventDefinitions: Readonly<Record<string, EventDefinition>>;
  player: EntityState;
  entities: EntityState[];
  readonly missions: readonly MissionState[];
  readonly factions: readonly FactionState[];
  missionDefinitions: readonly MissionDefinition[];
  objectDefinitions: Readonly<Record<string, ObjectDefinition>>;
  readonly relationInstances: readonly RelationState[];
  relationDefinitions: Readonly<Record<string, RelationDefinition>>;
  reactionDefinitions: Readonly<Record<string, ReactionDefinition>>;
  factSubscriptions: Record<string, { relationId: string; ruleId: string }[]>;
  processedFacts: WeakSet<Fact>;
}

export function createEntity(definition: ObjectDefinition, position: Position, store: IdentityStore, interactions?: readonly InteractionBinding[], scope?: AuditScope, createdByCompositionId?: string): EntityState {
  return audited(auditSource(store, scope), { category: 'operation', definitionIds: definition ? [definition.id] : [], data: { type: 'createEntity' } }, current => {
  if (!definition) throw new Error('Unknown character definition');
  const entity: EntityState = { ...identity(store, definition.id, current, createdByCompositionId), kind: 'character', definition, position: { ...position }, hp: definition.maxHp, attributes: { damage: definition.damage ?? 10 }, resources: {}, interactions, references: {}, ...initialState(definition.state) };
  registerInstance(store, entity, current);
  return entity;
  });
}

/** Shared pure validation, also used against a prospective composition lookup. */
type RelationValidationWorld = Pick<GameState, 'relationDefinitions' | 'relationInstances' | 'reactionDefinitions'> & InstanceLookup;
interface ReactionOwner { definitionId: string; bindings: Readonly<Record<string, unknown>> }
/** Check the lexical parameters before enrolling a relation in any fact dispatch. */
export function validateReactionBindings(rule: ReactionDefinition, owner?: ReactionOwner): void {
  const refs: ContextualReference[] = [];
  for (const condition of rule.when) {
    if (typeof condition === 'string') continue;
    if (condition.type === 'sameInstance') refs.push(condition.left, condition.right);
    if (condition.type === 'instanceExists') refs.push(condition.instance);
    if (condition.type === 'stateEquals' && condition.state.owner !== 'world') refs.push(condition.state.owner);
  }
  for (const operation of rule.operations) {
    if ((operation.type === 'setState' || operation.type === 'incrementState') && operation.state.owner !== 'world') refs.push(operation.state.owner);
  }
  for (const ref of refs) {
    if (typeof ref === 'string') continue;
    if ('binding' in ref && (!owner || !Object.hasOwn(owner.bindings, ref.binding))) {
      throw new Error(`Missing reaction binding: ${ref.binding} (rule ${rule.id})`);
    }
    if ('compositionOf' in ref && ref.compositionOf === 'relation' && !owner) {
      throw new Error(`Missing reaction composition (rule ${rule.id})`);
    }
    if ('definitionId' in ref && ref.definitionId !== undefined && owner?.definitionId !== ref.definitionId) {
      throw new Error(`Wrong reaction composition: expected ${ref.definitionId} (rule ${rule.id})`);
    }
  }
}
export function prepareRelation(world: RelationValidationWorld, definitionId: string, sourceId: string, targetId: string, intensity: number, owner?: ReactionOwner) {
  const definition = validateRelationEndpoints(world, definitionId, sourceId, targetId);
  const value = normalizeIntensity(definition, intensity);
  if (definition.unique && world.relationInstances.some(r => r.definitionId === definitionId && r.sourceId === sourceId && r.targetId === targetId)) {
    throw new Error('Duplicate directional relation');
  }
  const rules = [...new Set(definition.reactions)].map(ruleId => {
    const rule = world.reactionDefinitions[ruleId];
    if (!rule) throw new Error(`Unknown reaction rule: ${ruleId}`);
    validateReactionBindings(rule, owner);
    return { ruleId, on: rule.on };
  });
  return { definition, value, rules };
}
export function createRelation(world: GameState, definitionId: string, sourceId: string, targetId: string, intensity: number, scope?: AuditScope, createdByCompositionId?: string): RelationState {
  return audited(auditSource(world, scope), { category: 'operation', instanceIds: [sourceId, targetId], definitionIds: [definitionId], data: { type: 'createRelation', intensity } }, current => {
  const owner = createdByCompositionId === undefined ? undefined : resolve(world, createdByCompositionId, 'composition');
  const { definition, value, rules } = prepareRelation(world, definitionId, sourceId, targetId, intensity, owner);
  const relation: RelationState = { ...identity(world, definition.id, current, createdByCompositionId), kind: 'relation', sourceId, targetId, intensity: value, ...initialState(definition.state) };
  registerInstance(world, relation, current);
  for (const rule of rules) (world.factSubscriptions[rule.on] ??= []).push({ relationId: relation.id, ruleId: rule.ruleId });
  note(current, { category: 'dispatch', status: 'subscribed', instanceIds: [relation.id], data: { rules } });
  return relation;
  });
}

export function matchingCompositions(world: GameState, definitionId?: string, bindings?: Readonly<Record<string, string>>): CompositionState[] {
  const criteria = Object.entries(bindings ?? {});
  return Object.values(world.instances).filter((item): item is CompositionState =>
    item.kind === 'composition' && (definitionId === undefined || item.definitionId === definitionId)
    && criteria.every(([key, id]) => Object.hasOwn(item.bindings, key) && item.bindings[key] === id));
}

function validateRelationEndpoints(world: Pick<GameState, 'relationDefinitions'> & InstanceLookup, definitionId: string, sourceId: string, targetId: string): RelationDefinition {
  const definition = world.relationDefinitions[definitionId];
  if (!definition || definition.id !== definitionId || typeof definition.unique !== 'boolean' || !definition.sourceKinds?.length || !definition.targetKinds?.length) throw new Error('Invalid relation definition');
  for (const [id, kinds] of [[sourceId, definition.sourceKinds], [targetId, definition.targetKinds]] as const) {
    const instance = world.instances[id];
    if (!instance || instance.id !== id || !kinds.includes(instance.kind)) throw new Error(`Invalid relation participant: ${id}`);
  }
  return definition;
}

function normalizeIntensity(definition: RelationDefinition, value: number): number {
  if (!Number.isFinite(value)) throw new Error('Non-finite relation intensity');
  const bounds = definition.intensity;
  if (!bounds) return value;
  if (!Number.isFinite(bounds.min) || !Number.isFinite(bounds.max) || bounds.min > bounds.max) throw new Error('Invalid relation intensity bounds');
  return Math.max(bounds.min, Math.min(bounds.max, value));
}

export function findRelation(world: GameState, definitionId: string, sourceId: string, targetId: string): RelationState | undefined {
  validateRelationEndpoints(world, definitionId, sourceId, targetId);
  const matches = world.relationInstances.filter(r => r.definitionId === definitionId && r.sourceId === sourceId && r.targetId === targetId);
  if (matches.length > 1) throw new Error('Ambiguous relation; use an instance ID');
  return matches[0];
}

export function requireRelation(world: GameState, definitionId: string, sourceId: string, targetId: string): RelationState {
  const relation = findRelation(world, definitionId, sourceId, targetId);
  if (!relation) throw new Error(`Missing relation: ${definitionId} (${sourceId} -> ${targetId})`);
  return relation;
}

export function getRelationIntensity(world: GameState, relationId: string): number {
  const relation = resolve(world, relationId, 'relation');
  const definition = validateRelationEndpoints(world, relation.definitionId, relation.sourceId, relation.targetId);
  if (normalizeIntensity(definition, relation.intensity) !== relation.intensity) throw new Error('Relation intensity outside definition bounds');
  return relation.intensity;
}

export function setRelationIntensity(world: GameState, relationId: string, value: number, scope?: AuditScope): void {
  return audited(auditSource(world, scope), { category: 'operation', instanceIds: [relationId], data: { type: 'setRelationIntensity', value } }, current => {
  const relation = resolve(world, relationId, 'relation');
  const definition = validateRelationEndpoints(world, relation.definitionId, relation.sourceId, relation.targetId);
  const before = relation.intensity;
  relation.intensity = normalizeIntensity(definition, value);
  mutation(current, relation, 'intensity', before, relation.intensity, 'setRelationIntensity');
  });
}

export function addRelationDelta(world: GameState, relationId: string, delta: number, scope?: AuditScope): void {
  return audited(auditSource(world, scope), { category: 'operation', instanceIds: [relationId], data: { type: 'addRelationDelta', delta } }, current => {
  if (!Number.isFinite(delta)) throw new Error('Non-finite relation delta');
  setRelationIntensity(world, relationId, getRelationIntensity(world, relationId) + delta, current);
  });
}

export function pendingMission(world: GameState, executorId: string, contractorId: string): MissionState | undefined {
  return world.missions.find(mission => mission.executorId === executorId && mission.contractorId === contractorId && isPendingMission(mission));
}
export function isPendingMission(mission: Pick<MissionState, 'status'>): boolean { return mission.status === 'active' || mission.status === 'ready'; }

export function mapFor(world: Pick<GameState, 'map' | 'spaces'>, space?: string): WorldMap {
  if (space === undefined) return world.map;
  if (!world.spaces || !Object.hasOwn(world.spaces, space)) throw new Error(`Unknown space: ${space}`);
  return world.spaces[space];
}

export function tileDistance(from: Position, to: Position): number | undefined {
  if (from.space !== to.space) return undefined;
  return Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
}

export function isAdjacent(a: EntityState, b: EntityState): boolean {
  return tileDistance(a.position, b.position) === 1;
}

function isVacant(position: Position, occupants: readonly EntityState[]): boolean {
  return !occupants.some(entity => entity.hp > 0 && tileDistance(entity.position, position) === 0);
}

export function relocateCharacter(world: GameState, character: EntityState, to: Position, scope?: AuditScope): boolean {
  const map = mapFor(world, to.space);
  const before = character.position;
  if (character.hp <= 0 || tileDistance(before, to) === 0 || map[to.y]?.[to.x] !== 'land' || !isVacant(to, [world.player, ...world.entities])) return false;
  character.position = { ...to };
  mutation(scope, character, 'position', before, character.position, 'relocate');
  return true;
}

export function movePlayer(player: EntityState, dx: number, dy: number, map: WorldMap, occupants: readonly EntityState[], scope?: AuditScope, terrainAccess?: TerrainAccess): boolean {
  return audited(scope, { category: 'movement', instanceIds: [player.id], data: { dx, dy } }, current => {
  if (player.hp <= 0 || Math.abs(dx) + Math.abs(dy) !== 1) return false;
  const before = player.position;
  const next = { ...before, x: before.x + dx, y: before.y + dy };
  const tile = map[next.y]?.[next.x];
  if (tile === undefined || !isVacant(next, occupants)) return false;
  const rule = terrainAccess?.[tile];
  if (rule ? player.state?.[rule.key] !== rule.value : tile !== 'land') return false;
  player.position = next;
  mutation(current, player, 'position', before, player.position, 'movePlayer');
  return true;
  }, moved => moved ? 'accepted' : 'rejected');
}
