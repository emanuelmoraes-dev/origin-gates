import { createAuthoringModule } from '@origin-gates/narrative-engine';
import { adjacentLiving, obstructionOfTargetBank, problemResolved } from './passage';

const author = createAuthoringModule('portal/agreements');
const paymentApplied = 'portalPaymentApplied';
const problemKey = 'problem';
const deskColor = '#8fb1c7';
const reward = 2;
export const deskReserve = { token: reward } as const;

export const delegatedBy = author.relation({ id: 'delegatedBy' }, {
  name: 'posto delegado por', unique: true, sourceKinds: ['character'], targetKinds: ['character'], reactions: [],
});
const agreementState = author.relation({ id: 'portalAgreementState' }, self => {
  const intensity = { source: 'relationIntensity' } as const;
  const open = [
    { type: 'compare', left: intensity, operator: 'gte', right: 1 },
    { type: 'compare', left: intensity, operator: 'lte', right: 1 },
  ] as const;
  const sameProblem = { type: 'sameInstance', left: { compositionOf: 'target' }, right: { binding: problemKey } } as const;
  const sameExecutor = { type: 'sameInstance', left: 'actor', right: 'relation.target' } as const;
  const changeState = { type: 'adjustRelation', definitionId: self, from: 'relation.source', to: 'relation.target' } as const;

  return {
    name: 'situação do acordo', unique: true, sourceKinds: ['character'], targetKinds: ['character'], intensity: { min: 0, max: 3 },
    reactions: [
      author.reaction({ id: 'portalCredit' }, {
        on: problemResolved,
        when: [sameProblem, sameExecutor, ...open],
        operations: [{ ...changeState, amount: 1 }],
      }),
      author.reaction({ id: 'portalClose' }, {
        on: problemResolved,
        when: [sameProblem, { ...sameExecutor, negate: true }, ...open],
        operations: [{ ...changeState, amount: -1 }],
      }),
      author.reaction({ id: 'portalSettle' }, {
        on: paymentApplied,
        when: [
          { type: 'sameInstance', left: 'target', right: 'relation.source' },
          sameExecutor,
          { type: 'compare', left: intensity, operator: 'gte', right: 2 },
          { type: 'compare', left: intensity, operator: 'lte', right: 2 },
        ],
        operations: [{ ...changeState, amount: 1 }],
      }),
    ],
  };
});

const agreement = author.composition({ id: 'portalAgreement' }, scope => {
  scope.parameter('issuer', 'character');
  const executor = scope.parameter('executor', 'character');
  const desk = scope.parameter('desk', 'character');
  scope.parameter(problemKey, 'composition');
  scope.relation({ definition: agreementState, source: desk, target: executor, intensity: 1 });
});
const statusAtDesk = {
  source: 'directedRelation', definitionId: agreementState, from: 'target', to: 'actor', ifMissing: -1,
} as const;

export const agreementDesk = author.character({ id: 'portalDesk' }, {
  name: 'Posto', maxHp: 100, color: deskColor, attackable: false,
  interactions: [
    author.event({ id: 'portalPay' }, {
      when: [
        { type: 'compare', left: statusAtDesk, operator: 'gte', right: 2 },
        { type: 'compare', left: statusAtDesk, operator: 'lte', right: 2 },
      ],
      conditions: adjacentLiving,
      emits: [{ type: paymentApplied, on: 'transferApplied' }],
      outcomes: [{
        id: 'paid', weight: 1,
        operations: [{
          type: 'transfer', legs: [{ from: 'target', to: 'actor', resource: 'token', amount: reward }],
          message: 'O caixa deste posto não cobre o pagamento. Seu crédito continua registrado.',
        }],
        feedback: { color: deskColor, durationMs: 0, message: 'Duas fichas recebidas pelo acordo desta margem.' },
      }],
    }),
    author.event({ id: 'portalSign' }, {
      when: [
        {
          type: 'compare',
          left: { source: 'relationTotal', definitionId: delegatedBy, endpoint: 'source', participant: 'target' },
          operator: 'gte', right: 1,
        },
        { type: 'compare', left: statusAtDesk, operator: 'lte', right: -1 },
        { type: 'compare', left: obstructionOfTargetBank, operator: 'gte', right: 1 },
      ],
      conditions: adjacentLiving,
      outcomes: [{
        id: 'signed', weight: 1,
        operations: [{
          type: 'instantiateComposition', definitionId: agreement,
          bindings: {
            executor: 'actor', desk: 'target', [problemKey]: { compositionOf: 'target' },
            issuer: { choose: { from: 'target', relation: delegatedBy, alive: true } },
          },
          message: 'Nenhum responsável está disponível para firmar o acordo.',
        }],
        feedback: {
          color: deskColor, durationMs: 0,
          message: 'Acordo com Nara registrado neste posto. Ela oferece duas fichas pela resolução deste problema.',
        },
      }],
    }),
    author.event({ id: 'portalReview' }, {
      conditions: adjacentLiving,
      outcomes: [{
        id: 'consulted', weight: 1, operations: [],
        feedback: { color: deskColor, durationMs: 0, message: 'Nenhum novo serviço neste posto. Confira a situação da margem no painel.' },
      }],
    }),
  ],
});
