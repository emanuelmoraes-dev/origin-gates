import { createAuthoringModule } from '@origin-gates/narrative-engine';
import { bankParameters, layOutBank } from './bank';
import { adjacentLiving, problemResolved } from './passage';

const author = createAuthoringModule('portal/interdiction');
export const interdictionParameters = bankParameters();

export const interdiction = author.composition({ id: 'portalInterdiction' }, (scope, local) => {
  const beast = local.character({ id: 'portalThreat' }, own => ({
    name: 'Fera', maxHp: 20, color: '#c58768',
    interactions: [own.event({ id: 'portalClear' }, {
      conditions: [...adjacentLiving, 'targetAttackable'],
      emits: [{ type: 'characterDied', on: 'targetDeath' }, { type: problemResolved, on: 'targetDeath' }],
      outcomes: [{
        id: 'hit', weight: 1,
        operations: [{ type: 'damage', amount: { source: 'attribute', key: 'damage' } }],
        feedback: { color: '#ef5350', durationMs: 500, message: 'A fera foi atingida.' },
      }],
    })],
  }));
  layOutBank(scope, interdictionParameters, beast);
});
