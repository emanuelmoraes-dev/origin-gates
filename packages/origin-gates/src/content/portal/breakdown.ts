import { createAuthoringModule } from '@origin-gates/narrative-engine';
import { layOutBank } from './bank';
import { adjacentLiving, obstructionOfTargetBank, problemResolved } from './passage';

const author = createAuthoringModule('portal/breakdown');

export const breakdown = author.composition({ id: 'portalBreakdown' }, scope => {
  const repairService = author.relation({ id: 'repairService' }, {
    name: 'responsável pelo reparo', unique: true, sourceKinds: ['character'], targetKinds: ['character'], reactions: [],
  });
  const technician = author.character({ id: 'portalTechnician' }, {
    name: 'Técnico', maxHp: 100, color: '#d0b578', attackable: false,
    interactions: [author.event({ id: 'portalRepair' }, {
      when: [{
        type: 'compare',
        left: { source: 'relationTotal', definitionId: repairService, endpoint: 'target', participant: 'target' },
        operator: 'gte', right: 1,
      }],
      conditions: [...adjacentLiving, {
        type: 'compare', left: obstructionOfTargetBank, operator: 'gte', right: 1, message: 'O componente desta margem já funciona.',
      }],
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
  });
  const { desk, obstacle } = layOutBank(scope, technician);
  scope.relation({ definition: repairService, source: desk, target: obstacle, intensity: 1 });
});
