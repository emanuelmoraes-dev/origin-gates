import { mutation, type AuditScope } from './audit.js';
import type { CommandParticipant } from './contextual.js';
import { prepareStateChange, type StateValue } from './narrative-state.js';
import type { EntityState, GameState } from './state.js';

export interface TransferOperation {
  type: 'transfer';
  legs: readonly {
    from: 'actor' | 'target'; to: 'actor' | 'target';
    resource: string; amount: number;
  }[];
  message?: string;
}

export interface SpendResourcesOperation {
  type: 'spendResources';
  entity: CommandParticipant;
  costs: Readonly<Record<string, number>>;
  state?: Readonly<Record<string, StateValue>>;
  message?: string;
}

export function spendResources(world: GameState, operation: SpendResourcesOperation, entity: EntityState, scope?: AuditScope): boolean {
  const balances = Object.entries(operation.costs).map(([key, amount]) => {
    const before = entity.resources[key] ?? 0;
    return { key, before, after: before - amount };
  });
  if (balances.some(balance => balance.after < 0)) return false;
  const writes = Object.entries(operation.state ?? {}).map(([key, value]) => prepareStateChange(world, entity, {
    type: 'setState', state: { owner: operation.entity, key }, value,
  }, scope));
  for (const { key, after } of balances) entity.resources[key] = after;
  for (const write of writes) write();
  for (const { key, before, after } of balances) mutation(scope, entity, `resources.${key}`, before, after, operation.type);
  return true;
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
