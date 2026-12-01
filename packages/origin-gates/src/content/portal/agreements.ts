import {
  actor, chooseFrom, compositionOf, createAuthoringModule, currentRelation, defineState,
  enumeration, instantiate, matchingComposition, parameter, relationTotal, stateAt, target,
} from '@origin-gates/narrative-engine';
import { adjacentLiving, obstructionOfTargetBank, problemResolved } from './passage';

const author = createAuthoringModule('portal/agreements');
const paymentApplied = 'portalPaymentApplied';
const deskColor = '#8fb1c7';
const reward = 2;
export const deskReserve = { token: reward } as const;

const lifecycle = defineState({ status: enumeration(['active', 'fulfilled', 'cancelled', 'paid'], 'active') });
const issuer = parameter('issuer', 'character');
const executor = parameter('executor', 'character');
const desk = parameter('desk', 'character');
const problem = parameter('problem', 'composition');

export const delegatedBy = author.relation({ id: 'delegatedBy' }, {
  name: 'posto delegado por', unique: true, sourceKinds: ['character'], targetKinds: ['character'], reactions: [],
});

const agreement = author.composition({ id: 'portalAgreement' }, (scope, local) => {
  scope.state(lifecycle);
  scope.parameter(issuer);
  scope.parameter(executor);
  scope.parameter(desk);
  scope.parameter(problem);

  const { status } = stateAt(compositionOf(currentRelation), lifecycle);
  const theAgreedProblem = problem.captured().isEqual(compositionOf(target));
  const creditedExecutor = executor.captured();

  const participants = local.relation({ id: 'portalAgreementLink' }, (_self, own) => ({
    name: 'acordo do posto', unique: true, sourceKinds: ['character'], targetKinds: ['character'],
    reactions: [
      own.reaction({ id: 'portalCredit' }, {
        on: problemResolved,
        when: [theAgreedProblem, creditedExecutor.isEqual(actor), status.isEqual('active')],
        operations: [status.set('fulfilled')],
      }),
      own.reaction({ id: 'portalClose' }, {
        on: problemResolved,
        when: [theAgreedProblem, creditedExecutor.isDifferent(actor), status.isEqual('active')],
        operations: [status.set('cancelled')],
      }),
      own.reaction({ id: 'portalSettle' }, {
        on: paymentApplied,
        when: [desk.captured().isEqual(target), creditedExecutor.isEqual(actor), status.isEqual('fulfilled')],
        operations: [status.set('paid')],
      }),
    ],
  }));
  scope.relation({ definition: participants, source: desk, target: executor, intensity: 1 });
});

const agreementAtDesk = matchingComposition(agreement, [desk.bind(target), executor.bind(actor)]);
const { status: statusAtDesk } = stateAt(agreementAtDesk, lifecycle);

export const agreementDesk = author.character({ id: 'portalDesk' }, own => ({
  name: 'Posto', maxHp: 100, color: deskColor, attackable: false,
  interactions: [
    own.event({ id: 'portalPay' }, {
      when: [statusAtDesk.isEqual('fulfilled')],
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
    own.event({ id: 'portalSign' }, {
      when: [
        relationTotal(delegatedBy, 'source', target).atLeast(1),
        agreementAtDesk.isMissing(),
        obstructionOfTargetBank.atLeast(1),
      ],
      conditions: adjacentLiving,
      outcomes: [{
        id: 'signed', weight: 1,
        operations: [instantiate(agreement, [
          executor.bind(actor), desk.bind(target), problem.bind(compositionOf(target)),
          issuer.bind(chooseFrom(target, delegatedBy, { alive: true })),
        ], 'Nenhum responsável está disponível para firmar o acordo.')],
        feedback: {
          color: deskColor, durationMs: 0,
          message: 'Acordo com Nara registrado neste posto. Ela oferece duas fichas pela resolução deste problema.',
        },
      }],
    }),
    own.event({ id: 'portalReview' }, {
      conditions: adjacentLiving,
      outcomes: [{
        id: 'consulted', weight: 1, operations: [],
        feedback: { color: deskColor, durationMs: 0, message: 'Nenhum novo serviço neste posto. Confira a situação da margem no painel.' },
      }],
    }),
  ],
}));
