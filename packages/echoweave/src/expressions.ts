import { ownData } from './definitions.js';
import type { AuthoredCondition, AuthoredContext, AuthoredNumericValue, AuthoredOperation, DefinitionLink } from './authoring.js';
import type { CompositionOwnerRef } from './composition-types.js';
import type { CommandParticipant, ParticipantRef, ReactionOwnerRef } from './contextual.js';
import { validateFieldValue, validateStateSchema, type StateAddress, type StateField, type StateSchema, type StateValue } from './narrative-state.js';
import type { WorldInstance } from './state.js';

type InstanceKind = WorldInstance['kind'];
type CompositionLink = DefinitionLink<'compositions'>;
declare const instanceKind: unique symbol;

/** A reference evaluated against participants of a future command or fact. */
export class InstanceExpression<K extends InstanceKind, Ref extends AuthoredContext = AuthoredContext> {
  declare readonly [instanceKind]: K;
  constructor(readonly reference: Ref) { Object.freeze(this); }
  isEqual(other: InstanceExpression<NoInfer<K>>): AuthoredCondition {
    return { type: 'sameInstance', left: this.reference, right: other.reference };
  }
  isDifferent(other: InstanceExpression<NoInfer<K>>): AuthoredCondition {
    return { type: 'sameInstance', left: this.reference, right: other.reference, negate: true };
  }
  exists(): AuthoredCondition { return { type: 'instanceExists', instance: this.reference }; }
  isMissing(): AuthoredCondition { return { type: 'instanceExists', instance: this.reference, negate: true }; }
}

export const actor = new InstanceExpression<'character', 'actor'>('actor');
export const target = new InstanceExpression<'character', 'target'>('target');
export const currentRelation = new InstanceExpression<'relation', 'relation'>('relation');
export const relationSource = new InstanceExpression<InstanceKind, 'relation.source'>('relation.source');
export const relationTarget = new InstanceExpression<InstanceKind, 'relation.target'>('relation.target');

type CommandCharacter = InstanceExpression<'character', CommandParticipant>;
export function compositionOf(member: CommandCharacter): InstanceExpression<'composition', CompositionOwnerRef>;
export function compositionOf(member: typeof currentRelation, definition?: CompositionLink): InstanceExpression<'composition', ReactionOwnerRef<CompositionLink>>;
export function compositionOf(member: CommandCharacter | typeof currentRelation, definition?: CompositionLink) {
  const reference: CompositionOwnerRef | ReactionOwnerRef<CompositionLink> = member.reference === 'relation' && definition !== undefined
    ? { compositionOf: member.reference, definitionId: definition }
    : { compositionOf: member.reference };
  return new InstanceExpression<'composition', typeof reference>(Object.freeze(reference));
}

function numeric(left: AuthoredNumericValue) {
  const comparison = (operator: 'eq' | 'gte' | 'lte', right: number, message?: string): AuthoredCondition =>
    ({ type: 'compare', left, operator, right, ...(message === undefined ? {} : { message }) });
  return Object.freeze({
    isEqual: (value: number, message?: string) => comparison('eq', value, message),
    atLeast: (value: number, message?: string) => comparison('gte', value, message),
    atMost: (value: number, message?: string) => comparison('lte', value, message),
  });
}
export const relationIntensity = numeric(Object.freeze({ source: 'relationIntensity' }));
export function relationTotal(
  definition: DefinitionLink<'relations'>, endpoint: 'source' | 'target',
  participant: CommandCharacter | InstanceExpression<'composition', CompositionOwnerRef>,
) {
  return numeric(Object.freeze({ source: 'relationTotal', definitionId: definition, endpoint, participant: participant.reference }));
}
export function adjustRelation(
  definition: DefinitionLink<'relations'>, from: InstanceExpression<InstanceKind, ParticipantRef>,
  to: InstanceExpression<InstanceKind, ParticipantRef>, amount: number,
): AuthoredOperation {
  return { type: 'adjustRelation', definitionId: definition, from: from.reference, to: to.reference, amount };
}

export function defineState<const Schema extends StateSchema>(schema: Schema): Schema {
  const owned = ownData(schema);
  validateStateSchema(owned);
  return owned;
}
export function enumeration<const Values extends readonly string[]>(values: Values, initial: NoInfer<Values[number]>) {
  return { type: 'enum', values, initial } as const;
}
type FieldValue<F extends StateField> = F extends { type: 'enum'; values: readonly (infer V extends string)[] } ? V
  : F extends { type: 'number' } ? number : F extends { type: 'boolean' } ? boolean : string;
type FieldExpression<F extends StateField> = Readonly<{
  isEqual(value: FieldValue<F>, message?: string): AuthoredCondition;
  set(value: FieldValue<F>): AuthoredOperation;
}> & (F extends { type: 'number' } ? Readonly<{ increment(delta: number): AuthoredOperation }> : object);
type StateExpression<Schema extends StateSchema> = { readonly [K in keyof Schema]: FieldExpression<Schema[K]> };

export function stateAt<const Schema extends StateSchema>(owner: 'world' | InstanceExpression<InstanceKind>, schema: Schema): StateExpression<Schema> {
  const reference = owner === 'world' ? owner : owner.reference;
  return Object.freeze(Object.fromEntries(Object.entries(schema).map(([key, field]) => {
    const state: StateAddress<CompositionLink> = Object.freeze({ owner: reference, key });
    return [key, Object.freeze({
      isEqual(value: StateValue, message?: string): AuthoredCondition {
        validateFieldValue(field, key, value);
        return { type: 'stateEquals', state, value, ...(message === undefined ? {} : { message }) };
      },
      set(value: StateValue): AuthoredOperation {
        validateFieldValue(field, key, value);
        return { type: 'setState', state, value };
      },
      ...(field.type === 'number' ? { increment: (delta: number): AuthoredOperation => ({ type: 'incrementState', state, delta }) } : {}),
    })];
  }))) as StateExpression<Schema>;
}
