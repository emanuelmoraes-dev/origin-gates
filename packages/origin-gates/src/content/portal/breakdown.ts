import { createAuthoringModule, relationTotal, target } from '@origin-gates/narrative-engine';
import { bankParameters, layOutBank } from './bank';
import { adjacentLiving, obstructionOfTargetBank, problemResolved } from './passage';

const author = createAuthoringModule('portal/breakdown');
export const breakdownParameters = bankParameters();

export const breakdown = author.composition({ id: 'portalBreakdown' }, (scope, local) => {
  const repairService = local.relation({ id: 'repairService' }, {
    name: 'responsável pelo reparo', unique: true, sourceKinds: ['character'], targetKinds: ['character'], reactions: [],
  });
  const technician = local.character({ id: 'portalTechnician' }, own => ({
    name: 'Técnico', maxHp: 100, color: '#d0b578', attackable: false,
    interactions: [own.event({ id: 'portalRepair' }, {
      when: [relationTotal(repairService, 'target', target).atLeast(1)],
      conditions: [...adjacentLiving, obstructionOfTargetBank.atLeast(1, 'O componente desta margem já funciona.')],
      emits: [{ type: problemResolved, on: 'transferApplied' }],
      outcomes: [{
        id: 'repaired', weight: 1,
        operations: [{
          type: 'transfer', legs: [{ from: 'actor', to: 'target', resource: 'alloy', amount: 1 }],
          message: 'Você precisa de uma peça de liga para este reparo.',
        }],
        feedback: { color: '#d0b578', durationMs: 0, message: 'A peça foi entregue. O componente desta margem voltou a funcionar.' },
      }],
    })],
  }));
  const { desk, obstacle } = layOutBank(scope, breakdownParameters, technician);
  scope.relation({ definition: repairService, source: desk, target: obstacle, intensity: 1 });
});
