import { createCharacterInstance } from './instances.js';
import { instantiateForEvent } from './composition-events.js';
import type { CompositionOwnerRef, InstantiateCompositionOperation } from './composition-types.js';
import type { CommandParticipant, ContextualReference, ParticipantRef } from './contextual.js';
import { changeState, evaluateState, type StateAddress, type StateCondition, type StateOperation } from './narrative-state.js';
import { spendResources, transferResources, type SpendResourcesOperation, type TransferOperation } from './resources.js';
import { addRelationDelta, compositionOwner, createRelation, findRelation, getRelationIntensity, identity, isAdjacent, matchingCompositions, pendingMission, registerInstance, relocateCharacter, requireRelation, resolve, tileDistance, type EntityState, type GameState, type MissionOffer, type MissionState, type MissionStatus, type Position, type WorldInstance } from './state.js';
import { audited, auditSource, mutation, note, type AuditScope } from './audit.js';

type BasicCondition = 'actorAlive' | 'targetAlive' | 'adjacent' | 'targetAttackable';
interface DirectedRelation { definitionId: string; from: ParticipantRef; to: ParticipantRef }
type Value = number | { source: 'attribute'; key: string } | { source: 'relation'; faction: 'faction' | 'opponent' } | { source: 'missionTargetHp' }
  | { source: 'relationIntensity' } | { source: 'distance'; from: ParticipantRef; to: ParticipantRef }
  | { source: 'resource' | 'stateNumber'; entity: ParticipantRef; key: string }
  | ({ source: 'directedRelation'; ifMissing?: number } & DirectedRelation);
type ComparisonValue = Value
  | { source: 'relationTotal'; definitionId: string; endpoint: 'source' | 'target'; participant: 'actor' | 'target' | CompositionOwnerRef };
export interface Fact { readonly type: string; readonly actorId: string; readonly targetId: string }
export interface ReactionContext { world: GameState; fact: Fact; relationId: string }
export interface ReactionDefinition { id: string; on: string; when: readonly Condition[]; operations: readonly Operation[] }
export type Condition = BasicCondition
  | StateCondition
  | { type: 'compare'; left: ComparisonValue; operator: 'eq' | 'gte' | 'lte'; right: ComparisonValue; message?: string }
  | { type: 'missionStatus'; statuses: MissionStatus[]; message?: string }
  | { type: 'sameInstance'; left: ContextualReference; right: ContextualReference; negate?: boolean; message?: string }
  | { type: 'instanceExists'; instance: ContextualReference; negate?: boolean; message?: string }
  | { type: 'alive'; entity: ParticipantRef; message?: string }
  | { type: 'noActiveMission'; message?: string };
export type Operation =
  | InstantiateCompositionOperation
  | TransferOperation
  | SpendResourcesOperation
  | StateOperation
  | { type: 'relocate'; entity: CommandParticipant; to: Position; message?: string }
  | { type: 'damage'; amount: Value }
  | { type: 'relation'; faction: 'faction' | 'opponent'; amount: number }
  | { type: 'attributeReward'; key: string; value: Value; bands: { min: number; max: number; amount: number }[]; max: number }
  | { type: 'missionStatus'; status: MissionStatus }
  | { type: 'setReference'; entity: ParticipantRef; key: string; value: ParticipantRef }
  | ({ type: 'adjustRelation'; amount: number } & DirectedRelation)
  | { type: 'spawnTarget' };
export interface Feedback { color: string; durationMs: number; message: string }
export interface EventDefinition {
  id: string;
  when?: readonly Condition[];
  emits?: readonly { type: string; on?: 'targetDeath' | 'targetDamaged' | 'transferApplied' }[];
  conditions: readonly Condition[];
  outcomes: readonly {
    id: string;
    weight: number;
    operations: readonly Operation[];
    feedback: Feedback;
  }[];
}
export type EventResult =
  | { executed: false; reason: BasicCondition | 'compare' | 'stateEquals' | 'instanceExists' | 'missionStatus' | 'noActiveMission' | 'noApplicableEvent' | 'alive' | 'sameInstance' | 'transferUnavailable' | 'resourcesUnavailable' | 'noEligibleCandidate' | 'missingCompositionOwner' | 'destinationUnavailable'; message?: string }
  | { executed: true; eventId: string; outcomeId: string; damage: number; targetHp: number; killed: boolean; feedback: Feedback; facts: readonly Fact[] };

type Refusal = Extract<EventResult, { executed: false }>;
export type EventSample = () => number | Refusal;

export interface EventContext { world: GameState; contractorId: string; offer: MissionOffer; missionId?: string }
type RuleContext = EventContext | { world: GameState; offer?: undefined; missionId?: undefined };
function requireContext(context?: RuleContext): EventContext {
  if (!context?.offer) throw new Error('This rule requires world and mission context');
  return context;
}
export function contextMission(context: EventContext): MissionState | undefined {
  if (!context.missionId) return undefined;
  const mission = resolve(context.world, context.missionId, 'mission');
  if (mission.contractorId !== context.contractorId) throw new Error('Mission contractor mismatch');
  return mission;
}
function factionId(context: EventContext, role: 'faction' | 'opponent'): string {
  const mission = contextMission(context);
  const contractor = resolve(context.world, context.contractorId, 'character');
  const id = role === 'faction' ? contractor.factionId : mission?.opponentId ?? context.offer.opponentId;
  if (!id) throw new Error('Missing faction reference');
  return resolve(context.world, id, 'faction').id;
}
function requireReaction(reaction?: ReactionContext): ReactionContext {
  if (!reaction) throw new Error('This rule requires reaction context');
  return reaction;
}
function participant(ref: ParticipantRef, actor: EntityState, target: EntityState, reaction?: ReactionContext): WorldInstance {
  if (ref === 'actor') return actor;
  if (ref === 'target') return target;
  if (ref !== 'relation.source' && ref !== 'relation.target') throw new Error(`Unknown character reference: ${ref}`);
  const ctx = requireReaction(reaction);
  const relation = resolve(ctx.world, ctx.relationId, 'relation');
  const id = ref === 'relation.source' ? relation.sourceId : relation.targetId;
  const endpoint = ctx.world.instances[id];
  if (!endpoint || endpoint.id !== id) throw new Error(`Invalid relation participant: ${id}`);
  return endpoint;
}
function character(ref: ParticipantRef, actor: EntityState, target: EntityState, reaction?: ReactionContext): EntityState {
  const entity = participant(ref, actor, target, reaction);
  if (entity.kind !== 'character') throw new Error(`Invalid character reference: ${entity.id}`);
  return entity;
}
function reactionRelation(reaction?: ReactionContext) {
  const ctx = requireReaction(reaction);
  return resolve(ctx.world, ctx.relationId, 'relation');
}
function contextualInstance(ref: ContextualReference, actor: EntityState, target: EntityState, world: GameState | undefined, reaction?: ReactionContext): WorldInstance | undefined {
  if (ref === 'relation') return reactionRelation(reaction);
  if (typeof ref === 'string') return participant(ref, actor, target, reaction);
  if (!world) throw new Error('Contextual reference requires world context');
  if ('matchingComposition' in ref) {
    const bindings = Object.fromEntries(Object.entries(ref.bindings).map(([key, value]) => [key, participant(value, actor, target).id]));
    const matches = matchingCompositions(world, ref.matchingComposition, bindings);
    if (matches.length > 1) throw new Error(`Ambiguous composition match: ${ref.matchingComposition}`);
    return matches[0];
  }
  if ('compositionOf' in ref) {
    const member = ref.compositionOf === 'relation' ? reactionRelation(reaction) : participant(ref.compositionOf, actor, target);
    const owner = compositionOwner(world, member);
    if ('definitionId' in ref && ref.definitionId !== undefined && owner?.definitionId !== ref.definitionId) {
      throw new Error(`Wrong reaction composition: expected ${ref.definitionId}`);
    }
    return owner;
  }
  const owner = compositionOwner(world, reactionRelation(reaction));
  if (!owner || !Object.hasOwn(owner.bindings, ref.binding)) throw new Error(`Missing reaction binding: ${ref.binding}`);
  if (ref.definitionId !== undefined && owner.definitionId !== ref.definitionId) {
    throw new Error(`Wrong reaction composition: expected ${ref.definitionId}`);
  }
  const id = owner.bindings[ref.binding];
  if (!Object.hasOwn(world.instances, id)) throw new Error(`Invalid bound instance: ${id}`);
  return world.instances[id];
}
function stateOwner(address: StateAddress, actor: EntityState, target: EntityState, world: GameState, reaction?: ReactionContext) {
  return address.owner === 'world' ? 'world' : contextualInstance(address.owner, actor, target, world, reaction);
}
function directed(selector: DirectedRelation, actor: EntityState, target: EntityState, context?: RuleContext, reaction?: ReactionContext) {
  const world = context?.world ?? reaction?.world;
  if (!world) throw new Error('Directed relations require world context');
  const from = participant(selector.from, actor, target, reaction).id;
  const to = participant(selector.to, actor, target, reaction).id;
  const relation = findRelation(world, selector.definitionId, from, to);
  return { world, from, to, relation };
}
function read(value: Value, actor: EntityState, target: EntityState, context?: RuleContext, reaction?: ReactionContext): number | undefined {
  if (typeof value === 'number') return value;
  if (value.source === 'attribute') return actor.attributes[value.key] ?? 0;
  if (value.source === 'resource' || value.source === 'stateNumber') {
    const entity = character(value.entity, actor, target, reaction);
    if (value.source === 'resource') return entity.resources[value.key] ?? 0;
    const amount = entity.state?.[value.key];
    if (typeof amount !== 'number') throw new Error(`Missing numeric state "${value.key}" on ${entity.definitionId}`);
    return amount;
  }
  if (value.source === 'directedRelation') {
    const { world, relation } = directed(value, actor, target, context, reaction);
    if (relation) return getRelationIntensity(world, relation.id);
    if (value.ifMissing !== undefined) return value.ifMissing;
    throw new Error(`Missing directed relation: ${value.definitionId}`);
  }
  if (value.source === 'relationIntensity') {
    const ctx = requireReaction(reaction);
    return getRelationIntensity(ctx.world, ctx.relationId);
  }
  if (value.source === 'distance') {
    const a = character(value.from, actor, target, reaction).position;
    const b = character(value.to, actor, target, reaction).position;
    return tileDistance(a, b);
  }
  const ctx = requireContext(context);
  if (value.source === 'relation') {
    const relation = requireRelation(ctx.world, 'reputation', factionId(ctx, value.faction), actor.id);
    return getRelationIntensity(ctx.world, relation.id);
  }
  const mission = contextMission(ctx);
  if (!mission) throw new Error('Missing mission instance');
  return resolve(ctx.world, mission.targetId, 'character').hp;
}

function readComparison(value: ComparisonValue, actor: EntityState, target: EntityState, context?: RuleContext, reaction?: ReactionContext): number | undefined {
  if (typeof value === 'number' || value.source !== 'relationTotal') return read(value, actor, target, context, reaction);
  const world = context?.world ?? reaction?.world;
  if (!world) throw new Error('Relation totals require world context');
  const id = contextualInstance(value.participant, actor, target, world, reaction)?.id;
  if (id === undefined) return undefined;
  const endpoint = value.endpoint === 'source' ? 'sourceId' : 'targetId';
  return world.relationInstances.reduce((sum, relation) =>
    relation.definitionId === value.definitionId && relation[endpoint] === id ? sum + relation.intensity : sum, 0);
}
export function matches(condition: Condition, actor: EntityState, target: EntityState, context?: RuleContext, reaction?: ReactionContext, scope?: AuditScope): boolean {
  return audited(auditSource(context?.world ?? reaction?.world ?? {}, scope), { category: 'condition', instanceIds: [actor.id, target.id, ...(reaction ? [reaction.relationId] : []), ...(context?.missionId ? [context.missionId] : [])], data: { condition } }, current => evaluateCondition(condition, actor, target, context, reaction, current), passed => passed ? 'accepted' : 'rejected');
}
export function evaluateCondition(condition: Condition, actor: EntityState, target: EntityState, context?: RuleContext, reaction?: ReactionContext, scope?: AuditScope): boolean {
  if (typeof condition === 'string') {
    switch (condition) {
      case 'actorAlive': return actor.hp > 0;
      case 'targetAlive': return target.hp > 0;
      case 'adjacent': return isAdjacent(actor, target);
      case 'targetAttackable': return target.definition.attackable !== false;
    }
  }
  if (condition.type === 'compare') {
    const left = readComparison(condition.left, actor, target, context, reaction);
    const right = readComparison(condition.right, actor, target, context, reaction);
    note(scope, { category: 'condition', status: 'evaluated', data: { left, right, operator: condition.operator } });
    if (left === undefined || right === undefined) return false;
    if (condition.operator === 'eq') return left === right;
    return condition.operator === 'gte' ? left >= right : left <= right;
  }
  if (condition.type === 'sameInstance') {
    const world = context?.world ?? reaction?.world;
    const left = contextualInstance(condition.left, actor, target, world, reaction)?.id;
    const right = contextualInstance(condition.right, actor, target, world, reaction)?.id;
    const instanceIds = [left, right].filter(id => id !== undefined);
    note(scope, { category: 'condition', status: 'evaluated', instanceIds, data: { left, right, ...(condition.negate === undefined ? {} : { negate: condition.negate }) } });
    if (left === undefined || right === undefined) return false;
    return condition.negate ? left !== right : left === right;
  }
  if (condition.type === 'instanceExists') {
    const instance = contextualInstance(condition.instance, actor, target, context?.world ?? reaction?.world, reaction);
    note(scope, { category: 'condition', status: 'evaluated', instanceIds: instance ? [instance.id] : [], data: { found: instance?.id } });
    return condition.negate ? instance === undefined : instance !== undefined;
  }
  if (condition.type === 'stateEquals') {
    const world = context?.world ?? reaction?.world;
    if (!world) throw new Error('Narrative state requires world context');
    const owner = stateOwner(condition.state, actor, target, world, reaction);
    return owner !== undefined && evaluateState(world, owner, condition, scope);
  }
  if (condition.type === 'alive') {
    const entity = character(condition.entity, actor, target, reaction);
    const hp = entity.hp;
    note(scope, { category: 'condition', status: 'evaluated', instanceIds: [entity.id], data: { hp } });
    return hp > 0;
  }
  const ctx = requireContext(context);
  const mission = contextMission(ctx);
  if (condition.type === 'missionStatus') return condition.statuses.includes(mission?.status ?? 'available');
  return !pendingMission(ctx.world, actor.id, ctx.contractorId);
}
function apply(operation: Operation, actor: EntityState, target: EntityState, context?: RuleContext, reaction?: ReactionContext, scope?: AuditScope, sampleUnit?: EventSample) {
  if (operation.type === 'setState' || operation.type === 'incrementState') {
    const world = context?.world ?? reaction?.world;
    if (!world) throw new Error('Narrative state requires world context');
    const owner = stateOwner(operation.state, actor, target, world, reaction);
    if (owner === undefined) throw new Error(`Missing owner for narrative state property "${operation.state.key}"`);
    changeState(world, owner, operation, scope);
    return;
  }
  if (operation.type === 'instantiateComposition') {
    if (!context || reaction || !sampleUnit) throw new Error('instantiateComposition requires a command with world context');
    return instantiateForEvent(context.world, operation, actor, target, sampleUnit, scope);
  }
  if (operation.type === 'transfer') {
    if (!transferResources(operation, actor, target, scope)) {
      return { executed: false, reason: 'transferUnavailable', message: operation.message } as const;
    }
    return;
  }
  if (operation.type === 'spendResources') {
    if (!context || reaction) throw new Error('spendResources requires a command with world context');
    if (!spendResources(context.world, operation, character(operation.entity, actor, target), scope)) {
      return { executed: false, reason: 'resourcesUnavailable', message: operation.message } as const;
    }
    return;
  }
  if (operation.type === 'relocate') {
    if (!context || reaction) throw new Error('relocate requires a command with world context');
    if (!relocateCharacter(context.world, character(operation.entity, actor, target), operation.to, scope)) {
      return { executed: false, reason: 'destinationUnavailable', message: operation.message } as const;
    }
    return;
  }
  if (operation.type === 'adjustRelation') {
    const { world, from, to, relation } = directed(operation, actor, target, context, reaction);
    if (relation) addRelationDelta(world, relation.id, operation.amount, scope);
    else createRelation(world, operation.definitionId, from, to, operation.amount, scope);
    return;
  }
  if (operation.type === 'setReference') {
    const entity = character(operation.entity, actor, target, reaction);
    const before = entity.references[operation.key];
    entity.references[operation.key] = character(operation.value, actor, target, reaction).id;
    mutation(scope, entity, `references.${operation.key}`, before, entity.references[operation.key], operation.type);
    return;
  }
  if (operation.type === 'damage') {
    const before = target.hp;
    const amount = read(operation.amount, actor, target, context, reaction);
    if (amount === undefined) throw new Error('Damage based on distance requires participants in the same space');
    target.hp = Math.max(0, target.hp - Math.max(0, amount));
    mutation(scope, target, 'hp', before, target.hp, operation.type);
    return;
  }
  if (operation.type === 'attributeReward') {
    const value = read(operation.value, actor, target, context, reaction);
    if (value === undefined) throw new Error('Reward based on distance requires participants in the same space');
    const reward = operation.bands.find(band => value >= band.min && value <= band.max)?.amount ?? 0;
    const before = actor.attributes[operation.key];
    actor.attributes[operation.key] = Math.min(operation.max, (actor.attributes[operation.key] ?? 0) + reward);
    mutation(scope, actor, `attributes.${operation.key}`, before, actor.attributes[operation.key], operation.type);
    return;
  }
  const ctx = requireContext(context);
  const { world } = ctx;
  switch (operation.type) {
    case 'relation': {
      const relation = requireRelation(world, 'reputation', factionId(ctx, operation.faction), actor.id);
      addRelationDelta(world, relation.id, operation.amount, scope);
      break;
    }
    case 'missionStatus': {
      const mission = contextMission(ctx);
      if (!mission || operation.status === 'available') throw new Error('Invalid mission status operation');
      const before = mission.status;
      mission.status = operation.status;
      mutation(scope, mission, 'status', before, mission.status, operation.type);
      break;
    }
    case 'spawnTarget': {
      if (pendingMission(world, actor.id, ctx.contractorId)) throw new Error('Mission already pending for contractor');
      const definition = world.missionDefinitions.find(item => item.id === ctx.offer.mission);
      const targetDefinition = world.objectDefinitions[ctx.offer.target];
      if (!definition || !targetDefinition) throw new Error('Unknown mission or target definition');
      resolve(world, actor.id, 'character');
      const opponentId = factionId(ctx, 'opponent');
      factionId(ctx, 'faction');
      const entity = createCharacterInstance(world, { definitionId: targetDefinition.id, position: ctx.offer.spawn, factionId: opponentId }, scope);
      const mission: MissionState = {
        ...identity(world, definition.id, scope), kind: 'mission', status: definition.initialStatus,
        executorId: actor.id, contractorId: ctx.contractorId, targetId: entity.id,
        opponentId, name: ctx.offer.name,
      };
      registerInstance(world, mission, scope);
      const beforeMission = ctx.missionId;
      ctx.missionId = mission.id;

      note(scope, { category: 'operation', status: 'applied', instanceIds: [mission.id, entity.id], data: { auxiliary: { mapCharacterAdded: entity.id, contextMissionBefore: beforeMission, contextMissionAfter: ctx.missionId } } });
      break;
    }
  }
}

export function applyOperations(operations: readonly Operation[], actor: EntityState, target: EntityState, context?: RuleContext, reaction?: ReactionContext, scope?: AuditScope, sampleUnit?: EventSample) {
  for (const operation of operations) {
    const refusal = audited(auditSource(context?.world ?? reaction?.world ?? {}, scope),
      { category: 'operation', instanceIds: [actor.id, target.id], data: { operation } },
      current => apply(operation, actor, target, context, reaction, current ? { ...current, operation: operation.type } : undefined, sampleUnit),
      result => result ? 'rejected' : 'completed');
    if (refusal) return refusal;
  }
}

// No rendering dependency. Inject randomness for reproducible tests.
export function executeEvent(event: EventDefinition, actor: EntityState, target: EntityState, random: () => number = Math.random, context?: RuleContext, scope?: AuditScope): EventResult {
  return audited(auditSource(context?.world ?? {}, scope), { category: 'command', instanceIds: [actor.id, target.id], definitionIds: [event.id], data: { stage: 'eventExecution' } }, current => {
  if (context?.offer) {
    resolve(context.world, context.contractorId, 'character');
    if (resolve(context.world, actor.id, 'character') !== actor) throw new Error('Actor is not the registered instance');
    if (target.id !== context.contractorId || resolve(context.world, target.id, 'character') !== target) throw new Error('Interaction contractor mismatch');
    const mission = contextMission(context);
    if (mission) {
      if (mission.executorId !== actor.id) throw new Error('Mission executor mismatch');
      resolve(context.world, mission.targetId, 'character');
      resolve(context.world, mission.opponentId, 'faction');
    }
  }
  const checks = [...(event.when ?? []), ...event.conditions];
  const checkAdmission = (): Refusal | undefined => {
    const failed = checks.find(condition => !matches(condition, actor, target, context, undefined, current));
    if (failed === undefined) return undefined;
    return typeof failed === 'string' ? { executed: false, reason: failed }
      : { executed: false, reason: failed.type, message: failed.message };
  };
  const reject = (refusal: Refusal) => {
    note(current, { category: 'command', status: 'rejected', instanceIds: [actor.id, target.id], definitionIds: [event.id], data: { reason: refusal.reason, message: refusal.message } });
    return refusal;
  };
  const initialRefusal = checkAdmission();
  if (initialRefusal) return reject(initialRefusal);
  const total = event.outcomes.reduce((sum, outcome) => sum + outcome.weight, 0);
  if (!event.outcomes.length || !Number.isFinite(total) || event.outcomes.some(outcome => !Number.isFinite(outcome.weight) || outcome.weight <= 0)) {
    throw new Error(`Invalid outcomes for event ${event.id}`);
  }
  const sampleUnit = () => {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('Random sample must be in [0, 1)');
    return value;
  };
  const sample = sampleUnit();
  let roll = sample * total;
  const outcome = event.outcomes.find(candidate => (roll -= candidate.weight) < 0) ?? event.outcomes[event.outcomes.length - 1];
  note(current, { category: 'outcome', status: 'selected', definitionIds: [event.id], data: { sample, total, weights: event.outcomes.map(item => ({ id: item.id, weight: item.weight })), outcomeId: outcome.id } });
  // A caller-supplied draw may have changed admission before an exclusive operation.
  const operation = outcome.operations[0];
  if (operation?.type === 'transfer' || operation?.type === 'spendResources' || operation?.type === 'instantiateComposition' || operation?.type === 'relocate') {
    const refusal = checkAdmission();
    if (refusal) return reject(refusal);
  }
  const drawCandidate: EventSample = () => {
    const value = sampleUnit();
    return checkAdmission() ?? value;
  };
  const before = target.hp;
  const refusal = applyOperations(outcome.operations, actor, target, context, undefined, current, drawCandidate);
  if (refusal) return reject(refusal);
  const killed = before > 0 && target.hp === 0;
  const damage = before - target.hp;
  const emitted = (event.emits ?? []).filter(emission => {
    switch (emission.on) {
      case 'targetDeath': return killed;
      case 'targetDamaged': return damage > 0;
      case 'transferApplied': return outcome.operations.some(op => op.type === 'transfer');
      default: return emission.on === undefined;
    }
  });
  const facts = [...new Set(emitted.map(emission => emission.type))].map(type => ({ type, actorId: actor.id, targetId: target.id }));
  for (const fact of facts) {
    const cause = note(current, { category: 'fact', status: 'emitted', instanceIds: [actor.id, target.id], definitionIds: [event.id], data: fact });
    current?.log.remember(fact, cause);
  }
  const result: EventResult = {
    executed: true, eventId: event.id, outcomeId: outcome.id,
    damage, targetHp: target.hp, killed,
    feedback: { ...outcome.feedback },
    facts,
  };
  note(current, { category: 'command', status: 'result', definitionIds: [event.id], data: { outcomeId: outcome.id, damage: result.damage, targetHp: result.targetHp, killed: result.killed } });
  return result;
  }, result => result.executed ? 'accepted' : 'rejected');
}
