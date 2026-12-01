import type { CompositionOwnerRef } from './composition-types.js';

export type CommandParticipant = 'actor' | 'target';
export type ParticipantRef = CommandParticipant | 'relation.source' | 'relation.target';
export type CapturedParameterRef<Definition = string> = { readonly binding: string; readonly definitionId?: Definition };
export type ReactionOwnerRef<Definition = string> = { readonly compositionOf: 'relation'; readonly definitionId?: Definition };
export type MatchingCompositionRef<Definition = string> = {
  readonly matchingComposition: Definition;
  readonly bindings: Readonly<Record<string, CommandParticipant>>;
};
export type ContextualReference<Definition = string> =
  | ParticipantRef | 'relation' | CompositionOwnerRef | ReactionOwnerRef<Definition>
  | CapturedParameterRef<Definition> | MatchingCompositionRef<Definition>;
