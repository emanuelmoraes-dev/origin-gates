import { parameter, type AuthoredDefinition, type CompositionAuthor } from '@origin-gates/narrative-engine';
import { agreementDesk, delegatedBy, deskReserve } from './agreements';
import { obstruction } from './passage';

export function bankParameters() {
  return { issuer: parameter('issuer', 'character'), gate: parameter('gate', 'character') };
}
/** Each bank owns a desk and one problem, linked to the same passage. */
export function layOutBank(scope: CompositionAuthor, parameters: ReturnType<typeof bankParameters>, problem: AuthoredDefinition<'characters'>) {
  const issuer = scope.parameter(parameters.issuer);
  const gate = scope.parameter(parameters.gate);
  const desk = scope.character('desk', { definition: agreementDesk, position: { x: 0, y: 0 }, resources: deskReserve });
  const obstacle = scope.character('obstacle', { definition: problem, position: { x: 0, y: 2 } });
  scope.relation({ definition: delegatedBy, source: desk, target: issuer, intensity: 1 });
  scope.relation({ definition: obstruction, source: scope.self, target: gate, intensity: 1 });
  return { desk, obstacle };
}
