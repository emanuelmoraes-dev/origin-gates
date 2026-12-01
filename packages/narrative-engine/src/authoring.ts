import { ownData, type DefinitionBatch } from './definitions.js';
import type { CompositionConfig, CompositionDefinition, CompositionOwnerRef, CompositionReference, InstantiateCompositionOperation } from './composition-types.js';
import type { Condition, EventDefinition, Operation, ReactionDefinition } from './events.js';
import type { CapturedParameterRef, CommandParticipant, ContextualReference, MatchingCompositionRef } from './contextual.js';
import { InstanceExpression } from './expressions.js';
import type { StateAddress, StateCondition, StateOperation, StateSchema } from './narrative-state.js';
import { validateName, type ReferenceInput } from './references.js';
import type { InteractionBinding, ObjectDefinition, RelationDefinition, WorldInstance } from './state.js';

type Category = 'characters' | 'relations' | 'events' | 'reactions' | 'compositions';
type InstanceKind = WorldInstance['kind'];

class Declaration<K extends Category> {
  declare private readonly declaration: void;
  constructor(readonly category: K, readonly id: string) { Object.freeze(this); }
}
export type AuthoredDefinition<K extends Category = Category> = Declaration<K>;
export type DefinitionLink<K extends Category> = string | AuthoredDefinition<K>;
/** A local name derives its ID from the module path. Use an explicit ID to retain a published identity. */
export type AuthoringName = string | { readonly id: string };

type Link = <K extends Category>(category: K, definition: DefinitionLink<K>) => string;
type Canonical<K extends Category> = NonNullable<DefinitionBatch[K]>[number];
type Body<K extends Category> = Omit<Canonical<K>, 'id'>;
type BatchDraft = { [K in Category]: Canonical<K>[] };
interface Entry {
  readonly source: string;
  readonly dependencies: readonly AuthoredDefinition[];
  readonly append?: (batch: BatchDraft) => void;
}
const entries = new WeakMap<AuthoredDefinition, Entry>();

class Symbolic<K extends InstanceKind> {
  declare private readonly symbol: void;
  constructor(readonly kind: K, readonly key: string) { Object.freeze(this); }
}
/** A recipe-local token. Only its enclosing composition can lower it to a local reference. */
export type AuthoredSymbol<K extends InstanceKind = InstanceKind> = Symbolic<K>;
type LocalReference<K extends InstanceKind = InstanceKind> = CompositionReference | AuthoredSymbol<K>;
type Interaction = DefinitionLink<'events'> | (Omit<InteractionBinding, 'event'> & { readonly event: DefinitionLink<'events'> });
type CharacterSource = Omit<ObjectDefinition, 'id' | 'interactions'> & { readonly interactions?: readonly Interaction[] };
type RelationSource = Omit<RelationDefinition, 'id' | 'reactions'> & { readonly reactions: readonly DefinitionLink<'reactions'>[] };

type Linked<T, K extends Category> = T extends { definitionId: string }
  ? Omit<T, 'definitionId'> & { readonly definitionId: DefinitionLink<K> }
  : T;
type Compare = Extract<Condition, { type: 'compare' }>;
export type AuthoredNumericValue = Linked<Compare['left'], 'relations'>;
type CompositionLink = DefinitionLink<'compositions'>;
export type AuthoredContext = ContextualReference<CompositionLink>;
type InstanceCondition = Extract<Condition, { type: 'sameInstance' | 'instanceExists' }>;
export type AuthoredCondition = Exclude<Condition, Compare | InstanceCondition | StateCondition>
  | (Omit<Compare, 'left' | 'right'> & { readonly left: AuthoredNumericValue; readonly right: AuthoredNumericValue })
  | (Omit<Extract<InstanceCondition, {type: 'sameInstance'}>, 'left' | 'right'> & { left: AuthoredContext; right: AuthoredContext })
  | (Omit<Extract<InstanceCondition, {type: 'instanceExists'}>, 'instance'> & { instance: AuthoredContext })
  | StateCondition<CompositionLink>;
type Binding = InstantiateCompositionOperation['bindings'][string];
type Choice = Extract<Binding, { choose: unknown }>;
type AuthoredBinding = Exclude<Binding, Choice> | {
  readonly choose: Omit<Choice['choose'], 'relation'> & { readonly relation: DefinitionLink<'relations'> };
};
type AuthoredChoice = Extract<AuthoredBinding, { choose: unknown }>;
type CommandCharacter = InstanceExpression<'character', CommandParticipant>;
type BindingSource<K extends InstanceKind> = K extends 'character' ? CommandCharacter | AuthoredChoice
  : K extends 'composition' ? InstanceExpression<'composition', CompositionOwnerRef> : never;
type BindingData<Source> = Source extends InstanceExpression<InstanceKind, infer Ref> ? Ref : Source;
interface ParameterBinding<Value> {
  readonly parameter: AuthoredParameter<InstanceKind>;
  readonly value: Value;
}
const parameterOwners = new WeakMap<AuthoredParameter<InstanceKind>, AuthoredDefinition<'compositions'>>();

export class AuthoredParameter<K extends InstanceKind> extends Symbolic<K> {
  captured(): InstanceExpression<K, CapturedParameterRef<CompositionLink>> {
    const owner = parameterOwners.get(this);
    if (!owner || !entries.has(owner)) throw new Error(`Unattached composition parameter "${this.key}"`);
    return new InstanceExpression<K, CapturedParameterRef<CompositionLink>>(Object.freeze({ binding: this.key, definitionId: owner }));
  }
  bind<Source extends BindingSource<K>>(source: Source): ParameterBinding<BindingData<Source>> {
    const value = source instanceof InstanceExpression ? source.reference : source;
    return Object.freeze({ parameter: this, value: value as BindingData<Source> });
  }
  external(reference: ReferenceInput): ParameterBinding<ReferenceInput> {
    return Object.freeze({ parameter: this, value: reference });
  }
}
export function parameter<K extends InstanceKind>(name: string, kind: K): AuthoredParameter<K> {
  validateName(name);
  return new AuthoredParameter(kind, name);
}
function collectBindings<Value>(definition: AuthoredDefinition<'compositions'>, bindings: readonly ParameterBinding<Value>[]) {
  const values: Record<string, Value> = Object.create(null);
  for (const binding of bindings) {
    const { parameter, value } = binding;
    if (parameterOwners.get(parameter) !== definition || !entries.has(definition)) {
      throw new Error(`Parameter "${parameter.key}" does not belong to ${definition.id}`);
    }
    if (Object.hasOwn(values, parameter.key)) throw new Error(`Duplicate binding "${parameter.key}" for ${definition.id}`);
    values[parameter.key] = value;
  }
  return values;
}
export function matchingComposition(definition: AuthoredDefinition<'compositions'>, bindings: readonly ParameterBinding<CommandParticipant>[]) {
  const reference: MatchingCompositionRef<CompositionLink> = Object.freeze({
    matchingComposition: definition, bindings: Object.freeze(collectBindings(definition, bindings)),
  });
  return new InstanceExpression<'composition', MatchingCompositionRef<CompositionLink>>(reference);
}
export function instantiate(definition: AuthoredDefinition<'compositions'>, bindings: readonly ParameterBinding<AuthoredBinding>[], message?: string): AuthoredOperation {
  return { type: 'instantiateComposition', definitionId: definition, bindings: collectBindings(definition, bindings),
    ...(message === undefined ? {} : { message }) };
}
export function chooseFrom(participant: CommandCharacter, relation: DefinitionLink<'relations'>, filter: { readonly alive?: boolean } = {}): AuthoredChoice {
  return { choose: { ...filter, from: participant.reference, relation } };
}
export function compositionConfig(definition: AuthoredDefinition<'compositions'>, config: Omit<CompositionConfig, 'definitionId' | 'bindings'>,
  bindings: readonly ParameterBinding<ReferenceInput>[]): CompositionConfig {
  return { ...config, definitionId: definition.id, bindings: collectBindings(definition, bindings) };
}
type AdjustRelation = Extract<Operation, { type: 'adjustRelation' }>;
export type AuthoredOperation = Exclude<Operation, AdjustRelation | InstantiateCompositionOperation | StateOperation>
  | StateOperation<CompositionLink>
  | Linked<AdjustRelation, 'relations'>
  | (Omit<Linked<InstantiateCompositionOperation, 'compositions'>, 'bindings'> & {
    readonly bindings: Readonly<Record<string, AuthoredBinding>>;
  });
type EventSource = Omit<Body<'events'>, 'when' | 'conditions' | 'outcomes'> & {
  readonly when?: readonly AuthoredCondition[];
  readonly conditions: readonly AuthoredCondition[];
  readonly outcomes: readonly (Omit<EventDefinition['outcomes'][number], 'operations'> & { readonly operations: readonly AuthoredOperation[] })[];
};
type ReactionSource = Omit<ReactionDefinition, 'id' | 'when' | 'operations'> & {
  readonly when: readonly AuthoredCondition[];
  readonly operations: readonly AuthoredOperation[];
};

type CharacterMember = Omit<NonNullable<CompositionDefinition['characters']>[number], 'key' | 'definitionId' | 'interactions' | 'faction'> & {
  readonly definition: DefinitionLink<'characters'>;
  readonly interactions?: readonly Interaction[];
  readonly faction?: LocalReference<'faction'>;
};
type RelationMember = Omit<NonNullable<CompositionDefinition['relations']>[number], 'definitionId' | 'source' | 'target'> & {
  readonly definition: DefinitionLink<'relations'>;
  readonly source: LocalReference;
  readonly target: LocalReference;
};

export interface CompositionAuthor {
  readonly self: AuthoredSymbol<'composition'>;
  parameter<K extends InstanceKind>(key: string, kind: K): AuthoredSymbol<K>;
  parameter<K extends InstanceKind>(definition: AuthoredParameter<K>): AuthoredParameter<K>;
  state(schema: StateSchema): void;
  character(key: string, options: CharacterMember): AuthoredSymbol<'character'>;
  relation(options: RelationMember): void;
}

type CompositionRecipe = (scope: CompositionAuthor, local: AuthoringModule) => undefined;
export interface AuthoringModule {
  character(name: AuthoringName, body: CharacterSource | ((local: AuthoringModule) => CharacterSource)): AuthoredDefinition<'characters'>;
  relation(name: AuthoringName, body: RelationSource | ((self: AuthoredDefinition<'relations'>, local: AuthoringModule) => RelationSource)): AuthoredDefinition<'relations'>;
  event(name: AuthoringName, body: EventSource): AuthoredDefinition<'events'>;
  reaction(name: AuthoringName, body: ReactionSource): AuthoredDefinition<'reactions'>;
  composition(name: AuthoringName, build: CompositionRecipe): AuthoredDefinition<'compositions'>;
}

function interactions(list: readonly Interaction[] | undefined, link: Link) {
  return list === undefined ? {} : {
    interactions: list.map(binding => typeof binding === 'string' || binding instanceof Declaration
      ? { event: link('events', binding) }
      : { ...binding, event: link('events', binding.event) }),
  };
}

function lowerContext(reference: AuthoredContext, link: Link): ContextualReference {
  if (typeof reference === 'string') return reference;
  if ('matchingComposition' in reference) return { ...reference, matchingComposition: link('compositions', reference.matchingComposition) };
  if ('definitionId' in reference && reference.definitionId !== undefined) {
    return { ...reference, definitionId: link('compositions', reference.definitionId) };
  }
  return reference as ContextualReference;
}
function lowerState(address: StateAddress<CompositionLink>, link: Link): StateAddress {
  return { ...address, owner: address.owner === 'world' ? 'world' : lowerContext(address.owner, link) };
}
function lowerCondition(condition: AuthoredCondition, link: Link): Condition {
  if (typeof condition === 'string') return condition;
  if (condition.type === 'sameInstance') return { ...condition, left: lowerContext(condition.left, link), right: lowerContext(condition.right, link) };
  if (condition.type === 'instanceExists') return { ...condition, instance: lowerContext(condition.instance, link) };
  if (condition.type === 'stateEquals') return { ...condition, state: lowerState(condition.state, link) };
  if (condition.type !== 'compare') return condition;
  const lower = (value: AuthoredNumericValue): Compare['left'] => typeof value === 'object' && 'definitionId' in value
    ? { ...value, definitionId: link('relations', value.definitionId) }
    : value;
  return { ...condition, left: lower(condition.left), right: lower(condition.right) };
}

function lowerOperation(operation: AuthoredOperation, link: Link): Operation {
  if (operation.type === 'setState' || operation.type === 'incrementState') return { ...operation, state: lowerState(operation.state, link) };
  if (operation.type === 'adjustRelation') {
    return { ...operation, definitionId: link('relations', operation.definitionId) };
  }
  if (operation.type === 'instantiateComposition') {
    const bindings = Object.fromEntries(Object.entries(operation.bindings).map(([name, source]) => [
      name, typeof source === 'object' && 'choose' in source
        ? { choose: { ...source.choose, relation: link('relations', source.choose.relation) } }
        : source,
    ]));
    return { ...operation, definitionId: link('compositions', operation.definitionId), bindings };
  }
  return operation;
}

function compositionBody(build: CompositionRecipe, link: Link, local: AuthoringModule, owner: AuthoredDefinition<'compositions'>): Body<'compositions'> {
  const parameters: Record<string, { kind: InstanceKind }> = Object.create(null);
  const characters: NonNullable<CompositionDefinition['characters']>[number][] = [];
  const relations: NonNullable<CompositionDefinition['relations']>[number][] = [];
  const symbols = new Set<string>();
  const references = new Map<AuthoredSymbol, CompositionReference>();
  let state: StateSchema | undefined;
  let active = true;
  const requireRecipe = () => {
    if (!active) throw new Error(`Composition recipe for ${owner.id} has finished`);
  };
  const resolveLocal = (reference: LocalReference): CompositionReference => {
    if (!(reference instanceof Symbolic)) return reference;
    const local = references.get(reference);
    if (local === undefined) throw new Error(`Symbol "${reference.key}" belongs to a different composition recipe`);
    return local;
  };
  function reference<K extends InstanceKind>(kind: K, key: string, data: CompositionReference): AuthoredSymbol<K> {
    validateName(key);
    const token = new Symbolic(kind, key);
    references.set(token, data);
    return token;
  }
  function symbol<K extends InstanceKind>(kind: K, key: string): AuthoredSymbol<K> {
    requireRecipe();
    if (symbols.has(key)) throw new Error(`Duplicate composition symbol "${key}"`);
    const token = reference(kind, key, key);
    symbols.add(key);
    return token;
  }
  function addParameter<K extends InstanceKind>(key: string, kind: K): AuthoredSymbol<K>;
  function addParameter<K extends InstanceKind>(definition: AuthoredParameter<K>): AuthoredParameter<K>;
  function addParameter<K extends InstanceKind>(definition: string | AuthoredParameter<K>, kind?: K): AuthoredParameter<K> {
    requireRecipe();
    const token = typeof definition === 'string' ? parameter(definition, kind!) : definition;
    if (!(token instanceof AuthoredParameter)) throw new Error('Expected an authored parameter');
    const previous = parameterOwners.get(token);
    if (previous !== undefined && entries.has(previous) && previous !== owner) {
      throw new Error(`Parameter "${token.key}" already belongs to ${previous.id}`);
    }
    if (Object.hasOwn(parameters, token.key)) throw new Error(`Duplicate composition parameter "${token.key}"`);
    parameterOwners.set(token, owner);
    references.set(token, { parameter: token.key });
    parameters[token.key] = { kind: token.kind };
    return token;
  }
  const scope: CompositionAuthor = Object.freeze({
    self: symbol('composition', 'self'),
    parameter: addParameter,
    state(schema: StateSchema) {
      requireRecipe();
      if (state !== undefined) throw new Error('Composition state was already declared');
      state = schema;
    },
    character(key: string, options: CharacterMember) {
      const { definition, interactions: bindings, faction, ...body } = options;
      const token = symbol('character', key);
      characters.push({ ...body, key, definitionId: link('characters', definition), ...interactions(bindings, link),
        ...(faction === undefined ? {} : { faction: resolveLocal(faction) }) });
      return token;
    },
    relation({ definition, source, target, ...body }: RelationMember) {
      requireRecipe();
      if (body.key !== undefined) symbol('relation', body.key);
      relations.push({ ...body, definitionId: link('relations', definition), source: resolveLocal(source), target: resolveLocal(target) });
    },
  });
  try {
    if (build(scope, local) !== undefined) throw new Error('Composition recipe must finish synchronously without returning a value');
  } finally {
    active = false;
  }
  return {
    ...(state === undefined ? {} : { state }),
    ...(Object.keys(parameters).length ? { parameters } : {}),
    ...(characters.length ? { characters } : {}),
    ...(relations.length ? { relations } : {}),
  };
}

/** Build declarations in ordinary TS modules. Creating one does not register it or create an instance. */
export function createAuthoringModule(path: string) {
  for (const segment of path.split('/')) validateName(segment);
  return authoringModule(path);
}
function authoringModule(path: string): AuthoringModule {
  function declare<K extends Category>(category: K, name: AuthoringName,
    build: (self: AuthoredDefinition<K>, link: Link, local: () => AuthoringModule) => Body<K>): AuthoredDefinition<K> {
    const prefix = `${path}/${category}`;
    const id = typeof name === 'string' ? `${prefix}/${name}` : name.id;
    const source = typeof name === 'string' ? id : `${prefix} [${id}]`;
    const self = new Declaration(category, id);
    const dependencies = new Set<AuthoredDefinition>();
    const link: Link = (expected, definition) => {
      if (typeof definition === 'string') return definition;
      if (!entries.has(definition) || definition.category !== expected) {
        throw new Error(`Expected a reference to ${expected}, got ${entries.get(definition)?.source ?? 'an unknown declaration'}`);
      }
      dependencies.add(definition);
      return definition.id;
    };
    entries.set(self, { source, dependencies: [] });
    try {
      if (typeof name === 'string') validateName(name);
      if (typeof id !== 'string' || !id.trim()) throw new Error('Expected a nonempty definition ID');
      const local = () => authoringModule(typeof name === 'string' ? id : `${prefix}/@${encodeURIComponent(id)}`);
      const data = ownData({ ...build(self, link, local), id }) as Canonical<K>;
      entries.set(self, { source, dependencies: [...dependencies], append: batch => batch[category].push(data) });
      return self;
    } catch (error) {
      entries.delete(self);
      throw new Error(`${source}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  const module: AuthoringModule = {
    character(name, input) {
      return declare('characters', name, (_self, link, local) => {
        const { interactions: bindings, ...body } = typeof input === 'function' ? input(local()) : input;
        return { ...body, ...interactions(bindings, link) };
      });
    },
    relation(name, body) {
      return declare('relations', name, (self, link, local) => {
        const data = typeof body === 'function' ? body(self, local()) : body;
        return { ...data, reactions: data.reactions.map(reaction => link('reactions', reaction)) };
      });
    },
    event(name: AuthoringName, { when, conditions, outcomes, ...body }: EventSource) {
      return declare('events', name, (_self, link) => ({
        ...body,
        ...(when === undefined ? {} : { when: when.map(condition => lowerCondition(condition, link)) }),
        conditions: conditions.map(condition => lowerCondition(condition, link)),
        outcomes: outcomes.map(outcome => ({ ...outcome, operations: outcome.operations.map(operation => lowerOperation(operation, link)) })),
      }));
    },
    reaction(name: AuthoringName, { when, operations, ...body }: ReactionSource) {
      return declare('reactions', name, (_self, link) => ({
        ...body,
        when: when.map(condition => lowerCondition(condition, link)),
        operations: operations.map(operation => lowerOperation(operation, link)),
      }));
    },
    composition(name, build) {
      return declare('compositions', name, (self, link, local) => compositionBody(build, link, local(), self));
    },
  };
  return Object.freeze(module);
}

/** Follow direct references from the selected roots and emit ordinary, detached definition data. */
export function compileDefinitions(roots: readonly AuthoredDefinition[]): Readonly<DefinitionBatch> {
  const batch: BatchDraft = {
    characters: [], relations: [], events: [], reactions: [], compositions: [],
  };
  const seen = new Set<AuthoredDefinition>();
  const identities = new Map<string, string>();
  const pending = [...roots];
  for (const definition of pending) {
    if (seen.has(definition)) continue;
    const entry = entries.get(definition);
    if (!entry?.append) throw new Error(`Incomplete or unknown authored definition "${definition?.id ?? '?'}"`);
    const key = `${definition.category}:${definition.id}`;
    const previous = identities.get(key);
    if (previous !== undefined) throw new Error(`Duplicate definition "${definition.id}" in ${previous} and ${entry.source}`);
    identities.set(key, entry.source);
    seen.add(definition);
    entry.append(batch);
    for (const dependency of entry.dependencies) pending.push(dependency);
  }
  for (const definitions of Object.values(batch)) Object.freeze(definitions);
  return Object.freeze(batch);
}
