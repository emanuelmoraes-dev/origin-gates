import { mutation, note, type AuditScope } from './audit.js';
import type { ContextualReference } from './contextual.js';
import type { GameState, WorldInstance } from './state.js';

export type StateValue = number | boolean | string;
export type StateField =
  | { readonly type: 'number'; readonly initial: number; readonly min?: number; readonly max?: number }
  | { readonly type: 'boolean'; readonly initial: boolean }
  | { readonly type: 'string'; readonly initial: string }
  | { readonly type: 'enum'; readonly values: readonly string[]; readonly initial: string };
export type StateSchema = Readonly<Record<string, StateField>>;
export type StateSnapshot = Readonly<Record<string, StateValue | undefined>>;
export type StateValues = Record<string, StateValue>;

export interface StateAddress<Definition = string> {
  readonly owner: 'world' | ContextualReference<Definition>;
  readonly key: string;
}
export type StateCondition<Definition = string> =
  { type: 'stateEquals'; state: StateAddress<Definition>; value: StateValue; message?: string };
export type StateOperation<Definition = string> =
  | { type: 'setState'; state: StateAddress<Definition>; value: StateValue }
  | { type: 'incrementState'; state: StateAddress<Definition>; delta: number };

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(`Invalid narrative state: ${message}`);
}
export function validateStateKey(key: unknown): asserts key is string {
  check(typeof key === 'string' && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(key), 'expected a state property name');
}
export function validateStateValue(value: unknown): asserts value is StateValue {
  check(typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value), 'expected a string, boolean or finite number');
}
export function validateFieldValue(field: StateField, key: string, value: unknown): asserts value is StateValue {
  if (field.type === 'number') {
    check(typeof value === 'number' && Number.isFinite(value), `"${key}" requires a finite number`);
    check((field.min === undefined || value >= field.min) && (field.max === undefined || value <= field.max), `"${key}" is outside its bounds`);
  } else if (field.type === 'enum') {
    check(typeof value === 'string' && field.values.includes(value), `"${key}" requires one of: ${field.values.join(', ')}`);
  } else {
    check(typeof value === field.type, `"${key}" requires a ${field.type}`);
  }
}
export function validateStateSchema(schema: unknown): asserts schema is StateSchema {
  check(schema && typeof schema === 'object' && !Array.isArray(schema), 'expected a schema object');
  for (const [key, raw] of Object.entries(schema)) {
    validateStateKey(key);
    check(raw && typeof raw === 'object' && !Array.isArray(raw), `expected a declaration for "${key}"`);
    const field = raw as StateField;
    const fields = ['type', 'initial'];
    switch (field.type) {
      case 'number':
        fields.push('min', 'max');
        check(field.min === undefined || Number.isFinite(field.min), `invalid minimum for "${key}"`);
        check(field.max === undefined || Number.isFinite(field.max), `invalid maximum for "${key}"`);
        check(field.min === undefined || field.max === undefined || field.min <= field.max, `reversed bounds for "${key}"`);
        break;
      case 'enum':
        fields.push('values');
        check(Array.isArray(field.values) && field.values.length > 0 && [...field.values].every(value => typeof value === 'string')
          && new Set(field.values).size === field.values.length, `invalid enumeration for "${key}"`);
        break;
      case 'string':
      case 'boolean':
        break;
      default:
        throw new Error(`Invalid narrative state: unknown field type for "${key}"`);
    }
    check(Object.keys(field).every(name => fields.includes(name)), `unknown schema field for "${key}"`);
    validateFieldValue(field, key, field.initial);
  }
}

export function initialState(schema?: StateSchema): { state?: StateValues } {
  if (schema === undefined) return {};
  return { state: Object.fromEntries(Object.entries(schema).map(([key, field]) => [key, field.initial])) };
}

export function requireStateField(schema: StateSchema | undefined, key: string, owner: string): StateField {
  if (schema === undefined || !Object.hasOwn(schema, key)) throw new Error(`Unknown narrative state property "${key}" on ${owner}`);
  return schema[key];
}

export function validateStateOperation(operation: StateCondition | StateOperation, field: StateField): void {
  if (operation.type === 'incrementState') {
    check(field.type === 'number', `"${operation.state.key}" cannot be incremented`);
  } else {
    validateFieldValue(field, operation.state.key, operation.value);
  }
}

type StateOwner = 'world' | WorldInstance;
function stateSchema(world: GameState, owner: StateOwner): StateSchema | undefined {
  if (owner === 'world') return world.stateSchema;
  switch (owner.kind) {
    case 'character': return owner.definition.state;
    case 'relation': return world.relationDefinitions[owner.definitionId].state;
    case 'composition': return world.definitions.catalog().compositions[owner.definitionId].state;
    default: return undefined;
  }
}
function readState(world: GameState, owner: StateOwner, rule: StateCondition | StateOperation) {
  const key = rule.state.key;
  const field = requireStateField(stateSchema(world, owner), key, owner === 'world' ? owner : owner.definitionId);
  validateStateOperation(rule, field);
  const values = owner === 'world' ? world.state : 'state' in owner ? owner.state : undefined;
  if (values === undefined || !Object.hasOwn(values, key)) throw new Error(`Uninitialized narrative state property "${key}"`);
  return { values, field, key, before: values[key] };
}
export function evaluateState(world: GameState, owner: StateOwner, condition: StateCondition, scope?: AuditScope): boolean {
  const { before } = readState(world, owner, condition);
  note(scope, {
    category: 'condition', status: 'evaluated', instanceIds: owner === 'world' ? [] : [owner.id],
    data: { owner: owner === 'world' ? owner : owner.id, state: condition.state, actual: before, expected: condition.value },
  });
  return before === condition.value;
}
export function prepareStateChange(world: GameState, owner: StateOwner, operation: StateOperation, scope?: AuditScope): () => void {
  const { values, field, key, before } = readState(world, owner, operation);
  const after = operation.type === 'incrementState' ? (before as number) + operation.delta : operation.value;
  validateFieldValue(field, key, after);
  return () => {
    values[key] = after;
    const property = `state.${key}`;
    if (owner === 'world') {
      note(scope, { category: 'mutation', status: Object.is(before, after) ? 'unchanged' : 'applied',
        data: { owner: 'world', property, before, after, operation: operation.type } });
    } else {
      mutation(scope, owner, property, before, after, operation.type);
    }
  };
}

export function changeState(world: GameState, owner: StateOwner, operation: StateOperation, scope?: AuditScope): void {
  prepareStateChange(world, owner, operation, scope)();
}
