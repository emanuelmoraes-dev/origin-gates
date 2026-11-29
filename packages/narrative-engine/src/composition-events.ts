import { note, type AuditScope } from './audit.js';
import type { CandidateFilter, InstantiateCompositionOperation } from './composition-types.js';
import { instantiateComposition } from './compositions.js';
import { validateCandidateFilter } from './definitions.js';
import type { EventSample } from './events.js';
import { compositionOwner, resolve, type EntityState, type GameState } from './state.js';

/** One candidate per concrete character, in order of first outgoing edge. */
export function discoverCandidates(world: GameState, sourceId: string, filter: CandidateFilter): EntityState[] {
  resolve(world, sourceId, 'character');
  validateCandidateFilter(filter, world.definitions.catalog());
  const candidates = new Map<string, EntityState>();
  for (const relation of world.relationInstances) {
    if (relation.definitionId !== filter.relation || relation.sourceId !== sourceId) continue;
    const target = world.instances[relation.targetId];
    if (target.kind === 'character' && (filter.alive === undefined || filter.alive === (target.hp > 0))) {
      candidates.set(target.id, target);
    }
  }
  return [...candidates.values()];
}

export function instantiateForEvent(world: GameState, operation: InstantiateCompositionOperation, actor: EntityState, target: EntityState, sampleUnit: EventSample, scope?: AuditScope) {
  const participants = { actor, target };
  const bindings: Record<string, string> = Object.create(null);
  for (const [parameter, source] of Object.entries(operation.bindings)) {
    if (typeof source === 'string') {
      bindings[parameter] = participants[source].id;
      continue;
    }
    if ('compositionOf' in source) {
      const participant = participants[source.compositionOf];
      const owner = compositionOwner(world, participant);
      if (!owner) return { executed: false, reason: 'missingCompositionOwner', message: operation.message } as const;
      bindings[parameter] = owner.id;
      continue;
    }
    const { from, ...filter } = source.choose;
    const origin = participants[from];
    let candidates = discoverCandidates(world, origin.id, filter);
    let sample: number | undefined;
    if (candidates.length > 1) {
      const draw = sampleUnit();
      if (typeof draw !== 'number') return draw;
      sample = draw;
      // An injected RNG can call back into the world. Bind only to a participant
      // still eligible after that callback; this final list also feeds the trace.
      candidates = discoverCandidates(world, origin.id, filter);
    }
    const ids = candidates.map(item => item.id);
    note(scope, { category: 'selection', status: 'discovered', instanceIds: [origin.id, ...ids], data: { parameter, selector: source.choose, candidates: ids } });
    if (!candidates.length) return { executed: false, reason: 'noEligibleCandidate', message: operation.message } as const;
    const chosen = candidates[Math.floor((sample ?? 0) * candidates.length)];
    bindings[parameter] = chosen.id;
    note(scope, { category: 'selection', status: 'selected', instanceIds: [chosen.id], data: { parameter, sample, chosenId: chosen.id } });
  }
  instantiateComposition(world, { definitionId: operation.definitionId, bindings, origin: target.position }, scope);
}
