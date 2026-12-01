import { ownData, type DefinitionBatch } from './definitions.js';
import type { CompositionDefinition, CompositionReference, InstantiateCompositionOperation } from './composition-types.js';
import type { Condition, EventDefinition, Operation, ReactionDefinition } from './events.js';
import { validateName } from './references.js';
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
type ComparisonValue = Linked<Compare['left'], 'relations'>;
export type AuthoredCondition = Exclude<Condition, Compare>
  | (Omit<Compare, 'left' | 'right'> & { readonly left: ComparisonValue; readonly right: ComparisonValue });
type Binding = InstantiateCompositionOperation['bindings'][string];
type Choice = Extract<Binding, { choose: unknown }>;
type AuthoredBinding = Exclude<Binding, Choice> | {
  readonly choose: Omit<Choice['choose'], 'relation'> & { readonly relation: DefinitionLink<'relations'> };
};
type AdjustRelation = Extract<Operation, { type: 'adjustRelation' }>;
export type AuthoredOperation = Exclude<Operation, AdjustRelation | InstantiateCompositionOperation>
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
  character(key: string, options: CharacterMember): AuthoredSymbol<'character'>;
  relation(options: RelationMember): void;
}

function interactions(list: readonly Interaction[] | undefined, link: Link) {
  return list === undefined ? {} : {
    interactions: list.map(binding => typeof binding === 'string' || binding instanceof Declaration
      ? { event: link('events', binding) }
      : { ...binding, event: link('events', binding.event) }),
  };
}

function lowerCondition(condition: AuthoredCondition, link: Link): Condition {
  if (typeof condition === 'string' || condition.type !== 'compare') return condition;
  const lower = (value: ComparisonValue): Compare['left'] => typeof value === 'object' && 'definitionId' in value
    ? { ...value, definitionId: link('relations', value.definitionId) }
    : value;
  return { ...condition, left: lower(condition.left), right: lower(condition.right) };
}

function lowerOperation(operation: AuthoredOperation, link: Link): Operation {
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

function compositionBody(build: (scope: CompositionAuthor) => undefined, link: Link): Body<'compositions'> {
  const parameters: Record<string, { kind: InstanceKind }> = Object.create(null);
  const characters: NonNullable<CompositionDefinition['characters']>[number][] = [];
  const relations: NonNullable<CompositionDefinition['relations']>[number][] = [];
  const symbols = new Set<string>();
  const references = new Map<AuthoredSymbol, CompositionReference>();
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
    if (symbols.has(key)) throw new Error(`Duplicate composition symbol "${key}"`);
    const token = reference(kind, key, key);
    symbols.add(key);
    return token;
  }
  const scope: CompositionAuthor = Object.freeze({
    self: symbol('composition', 'self'),
    parameter<K extends InstanceKind>(key: string, kind: K): AuthoredSymbol<K> {
      if (Object.hasOwn(parameters, key)) throw new Error(`Duplicate composition parameter "${key}"`);
      const token = reference(kind, key, { parameter: key });
      parameters[key] = { kind };
      return token;
    },
    character(key: string, options: CharacterMember) {
      const { definition, interactions: bindings, faction, ...body } = options;
      const token = symbol('character', key);
      characters.push({ ...body, key, definitionId: link('characters', definition), ...interactions(bindings, link),
        ...(faction === undefined ? {} : { faction: resolveLocal(faction) }) });
      return token;
    },
    relation({ definition, source, target, ...body }: RelationMember) {
      if (body.key !== undefined) symbol('relation', body.key);
      relations.push({ ...body, definitionId: link('relations', definition), source: resolveLocal(source), target: resolveLocal(target) });
    },
  });
  if (build(scope) !== undefined) throw new Error('Composition recipe must finish synchronously without returning a value');
  return {
    ...(Object.keys(parameters).length ? { parameters } : {}),
    ...(characters.length ? { characters } : {}),
    ...(relations.length ? { relations } : {}),
  };
}

/** Build declarations in ordinary TS modules. Creating one does not register it or create an instance. */
export function createAuthoringModule(path: string) {
  for (const segment of path.split('/')) validateName(segment);
  function declare<K extends Category>(category: K, name: AuthoringName, build: (self: AuthoredDefinition<K>, link: Link) => Body<K>): AuthoredDefinition<K> {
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
      const data = ownData({ ...build(self, link), id }) as Canonical<K>;
      entries.set(self, { source, dependencies: [...dependencies], append: batch => batch[category].push(data) });
      return self;
    } catch (error) {
      entries.delete(self);
      throw new Error(`${source}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  return Object.freeze({
    character(name: AuthoringName, { interactions: bindings, ...body }: CharacterSource) {
      return declare('characters', name, (_self, link) => ({ ...body, ...interactions(bindings, link) }));
    },
    relation(name: AuthoringName, body: RelationSource | ((self: AuthoredDefinition<'relations'>) => RelationSource)) {
      return declare('relations', name, (self, link) => {
        const data = typeof body === 'function' ? body(self) : body;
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
    composition(name: AuthoringName, build: (scope: CompositionAuthor) => undefined) {
      return declare('compositions', name, (_self, link) => compositionBody(build, link));
    },
  });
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
