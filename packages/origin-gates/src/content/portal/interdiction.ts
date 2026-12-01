import { createAuthoringModule } from '@origin-gates/narrative-engine';
import { layOutBank } from './bank';
import { adjacentLiving, problemResolved } from './passage';

const author = createAuthoringModule('portal/interdiction');

export const interdiction = author.composition({ id: 'portalInterdiction' }, scope => {
  const beast = author.character({ id: 'portalThreat' }, {
    name: 'Fera', maxHp: 20, color: '#c58768',
    interactions: [author.event({ id: 'portalClear' }, {
      conditions: [...adjacentLiving, 'targetAttackable'],
      emits: [{ type: 'characterDied', on: 'targetDeath' }, { type: problemResolved, on: 'targetDeath' }],
      outcomes: [{
        id: 'hit', weight: 1,
        operations: [{ type: 'damage', amount: { source: 'attribute', key: 'damage' } }],
        feedback: { color: '#ef5350', durationMs: 500, message: 'A fera foi atingida.' },
      }],
    })],
  });
  layOutBank(scope, beast);
});
