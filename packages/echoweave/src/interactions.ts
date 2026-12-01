import { evaluateCondition, matches, type EventContext, type EventDefinition } from './events.js';
import { pendingMission, resolve, type EntityState, type GameState, type InteractionBinding } from './state.js';
import { audited, auditSource, note, type AuditScope } from './audit.js';

// The only context adapter currently needed. Association is explicit, never
// inferred from the target's role, faction, or a mission's representative.
export function resolveContext(world: GameState, actor: EntityState, target: EntityState, binding: InteractionBinding): EventContext | undefined {
  if (!binding.context) return undefined;
  resolve(world, target.id, 'character');
  if (!target.offer) throw new Error('Missing interaction offer');
  if (!world.missionDefinitions.some(item => item.id === target.offer!.mission)) throw new Error(`Unknown interaction mission: ${target.offer.mission}`);
  const mission = pendingMission(world, actor.id, target.id);
  return { world, contractorId: target.id, offer: target.offer, missionId: mission?.id };
}

export interface SelectedInteraction { event: EventDefinition; context?: EventContext }

// First applicable binding wins. Validation belongs to executeEvent, so a
// selected event's refusal must not fall through to another candidate.
export function findInteraction(world: GameState, actor: EntityState, target: EntityState, definitions: Readonly<Record<string, EventDefinition>>, scope?: AuditScope): SelectedInteraction | undefined {
  if (resolve(world, target.id, 'character') !== target) throw new Error('Target is not the registered instance');
  const check = scope ? matches : evaluateCondition;
  for (const binding of target.interactions ?? target.definition.interactions ?? []) {
    const event = definitions[binding.event];
    if (!event) throw new Error(`Unknown interaction event: ${binding.event}`);
    const context = resolveContext(world, actor, target, binding);
    note(scope, { category: 'selection', status: 'considered', definitionIds: [event.id], data: { binding } });
    if ((event.when ?? []).every(condition => check(condition, actor, target, context ?? { world }, undefined, scope))) {
      note(scope, { category: 'selection', status: 'selected', definitionIds: [event.id] });
      return { event, context };
    }
  }
  return undefined;
}

export function selectInteraction(world: GameState, target: EntityState, definitions: Readonly<Record<string, EventDefinition>>, scope?: AuditScope, actor = world.player): SelectedInteraction | undefined {
  return audited(auditSource(world, scope), { category: 'selection', instanceIds: [actor.id, target.id] },
    current => findInteraction(world, actor, target, definitions, current),
    selected => selected ? 'selected' : 'unavailable');
}
