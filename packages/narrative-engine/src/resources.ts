import { mutation, type AuditScope } from './audit.js';
import type { EntityState } from './state.js';

export interface TransferOperation {
  type: 'transfer';
  legs: readonly {
    from: 'actor' | 'target'; to: 'actor' | 'target';
    resource: string; amount: number;
  }[];
  message?: string;
}

/** Definition validation ensures each resource appears just once in the deal. */
export function transferResources(operation: TransferOperation, actor: EntityState, target: EntityState, scope?: AuditScope): boolean {
  if (actor.id === target.id) return false;
  const participants = { actor, target };
  const changes: { entity: EntityState; key: string; before: number | undefined; after: number }[] = [];
  for (const { from, to, resource, amount } of operation.legs) {
    const source = participants[from];
    const recipient = participants[to];
    const available = source.resources[resource];
    const received = recipient.resources[resource];
    const after = (received ?? 0) + amount;
    if (available === undefined || available < amount || !Number.isSafeInteger(after)) return false;
    changes.push({ entity: source, key: resource, before: available, after: available - amount });
    changes.push({ entity: recipient, key: resource, before: received, after });
  }
  for (const { entity, key, after } of changes) entity.resources[key] = after;
  for (const { entity, key, before, after } of changes) mutation(scope, entity, `resources.${key}`, before, after, operation.type);
  return true;
}
