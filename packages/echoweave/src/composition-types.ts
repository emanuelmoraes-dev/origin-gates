import type { InteractionBinding, Position, WorldInstance } from './state.js';
import type { ReferenceInput, ResolutionContext } from './references.js';
import type { StateSchema } from './narrative-state.js';

/** Parameters are captured concrete instance references, not expressions. */
export type CompositionReference = ReferenceInput | { readonly parameter: string };
type TileOffset = Pick<Position, 'x' | 'y'>;
export interface CompositionOffer {
  readonly mission: string; readonly name: string; readonly target: string;
  readonly opponent: CompositionReference;
  /** Local coordinates, including future spawns. */
  readonly spawn: TileOffset;
}
export interface CompositionDefinition {
  readonly id: string;
  readonly state?: StateSchema;
  readonly characters?: readonly {
    readonly key: string; readonly definitionId: string; readonly position: TileOffset;
    readonly label?: string; readonly faction?: CompositionReference;
    readonly resources?: Readonly<Record<string, number>>;
    readonly interactions?: readonly InteractionBinding[];
    readonly offer?: CompositionOffer;
  }[];
  readonly factions?: readonly { readonly key: string; readonly definitionId: string }[];
  readonly relations?: readonly {
    readonly key?: string; readonly definitionId: string;
    readonly source: CompositionReference; readonly target: CompositionReference;
    readonly intensity: number;
  }[];
  readonly parameters?: Readonly<Record<string, { readonly kind: WorldInstance['kind'] }>>;
  readonly roles?: Readonly<Record<string, {
    readonly kind: WorldInstance['kind']; readonly initial?: CompositionReference;
    readonly allowVacant?: boolean;
  }>>;
}
export interface CompositionConfig {
  definitionId: string;
  key?: string;
  origin: Position;
  bindings?: Readonly<Record<string, ReferenceInput>>;
  /** Only for resolving unqualified references supplied as bindings. */
  context?: ResolutionContext;
}

export interface CandidateFilter {
  readonly relation: string;
  readonly alive?: boolean;
}
type CommandParticipant = 'actor' | 'target';
export interface CompositionOwnerRef {
  readonly compositionOf: CommandParticipant;
}
export interface InstantiateCompositionOperation {
  readonly type: 'instantiateComposition';
  readonly definitionId: string;
  readonly bindings: Readonly<Record<string, CommandParticipant | CompositionOwnerRef | {
    readonly choose: CandidateFilter & { readonly from: CommandParticipant };
  }>>;
  readonly message?: string;
}
