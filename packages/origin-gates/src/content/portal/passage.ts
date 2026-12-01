import { createAuthoringModule } from '@origin-gates/narrative-engine';

const author = createAuthoringModule('portal/passage');
export const problemResolved = 'portalProblemResolved';
export const adjacentLiving = ['actorAlive', 'targetAlive', 'adjacent'] as const;
export const passageSymbols = { gate: 'gate', keeper: 'keeper' } as const;

export const obstruction = author.relation({ id: 'portalObstruction' }, self => ({
  name: 'bloqueio da passagem',
  unique: true,
  sourceKinds: ['composition'],
  targetKinds: ['character'],
  intensity: { min: 0, max: 1 },
  reactions: [author.reaction({ id: 'portalUnblock' }, {
    on: problemResolved,
    when: [
      { type: 'sameInstance', left: { compositionOf: 'target' }, right: 'relation.source' },
      { type: 'compare', left: { source: 'relationIntensity' }, operator: 'gte', right: 1 },
    ],
    operations: [{ type: 'adjustRelation', definitionId: self, from: 'relation.source', to: 'relation.target', amount: -1 }],
  })],
}));

export const obstructionOfTargetBank = {
  source: 'relationTotal', definitionId: obstruction, endpoint: 'source', participant: { compositionOf: 'target' },
} as const;

const managedPassage = author.relation({ id: 'managedPassage' }, {
  name: 'passagem sob guarda', unique: true, sourceKinds: ['character'], targetKinds: ['character'], reactions: [],
});

export const portalSite = author.composition({ id: 'portalSite' }, scope => {
  const gate = scope.character(passageSymbols.gate, {
    position: { x: 4, y: 4 },
    definition: author.character({ id: 'portalGate' }, {
      name: 'Portal', maxHp: 100, color: '#a791ec', attackable: false,
      interactions: [author.event({ id: 'portalCross' }, {
        when: [{
          type: 'compare',
          left: { source: 'relationTotal', definitionId: managedPassage, endpoint: 'target', participant: 'target' },
          operator: 'gte', right: 1,
        }],
        conditions: [...adjacentLiving, {
          type: 'compare',
          left: { source: 'relationTotal', definitionId: obstruction, endpoint: 'target', participant: 'target' },
          operator: 'lte', right: 0, message: 'A travessia está interditada até que as duas margens estejam livres.',
        }],
        outcomes: [{
          id: 'admitted', weight: 1, operations: [],
          feedback: { color: '#a791ec', durationMs: 0, message: 'Travessia autorizada. As duas margens estão livres.' },
        }],
      })],
    }),
  });
  const keeper = scope.character(passageSymbols.keeper, {
    position: { x: 4, y: 7 },
    definition: author.character({ id: 'portalKeeper' }, {
      name: 'Nara', maxHp: 100, color: '#95bdb8', attackable: false,
      interactions: [author.event({ id: 'portalExplain' }, {
        conditions: adjacentLiving,
        outcomes: [{
          id: 'explained', weight: 1, operations: [],
          feedback: {
            color: '#95bdb8', durationMs: 0,
            message: 'Nara administra os dois postos. Resolva os dois problemas para liberar o portal. Os acordos são opcionais.',
          },
        }],
      })],
    }),
  });
  scope.relation({ definition: managedPassage, source: keeper, target: gate, intensity: 1 });
});
