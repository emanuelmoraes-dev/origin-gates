import {
  adjustRelation, compositionOf, createAuthoringModule, relationIntensity, relationSource, relationTarget, relationTotal, target,
} from '@origin-gates/narrative-engine';

const author = createAuthoringModule('portal/passage');
export const problemResolved = 'portalProblemResolved';
export const adjacentLiving = ['actorAlive', 'targetAlive', 'adjacent'] as const;
export const passageSymbols = { gate: 'gate', keeper: 'keeper' } as const;

export const obstruction = author.relation({ id: 'portalObstruction' }, (self, own) => ({
  name: 'bloqueio da passagem',
  unique: true,
  sourceKinds: ['composition'],
  targetKinds: ['character'],
  intensity: { min: 0, max: 1 },
  reactions: [own.reaction({ id: 'portalUnblock' }, {
    on: problemResolved,
    when: [relationSource.isEqual(compositionOf(target)), relationIntensity.atLeast(1)],
    operations: [adjustRelation(self, relationSource, relationTarget, -1)],
  })],
}));

export const obstructionOfTargetBank = relationTotal(obstruction, 'source', compositionOf(target));

const managedPassage = author.relation({ id: 'managedPassage' }, {
  name: 'passagem sob guarda', unique: true, sourceKinds: ['character'], targetKinds: ['character'], reactions: [],
});

export const portalSite = author.composition({ id: 'portalSite' }, (scope, local) => {
  const gate = scope.character(passageSymbols.gate, {
    position: { x: 4, y: 4 },
    definition: local.character({ id: 'portalGate' }, own => ({
      name: 'Portal', maxHp: 100, color: '#a791ec', attackable: false,
      interactions: [own.event({ id: 'portalCross' }, {
        when: [relationTotal(managedPassage, 'target', target).atLeast(1)],
        conditions: [...adjacentLiving,
          relationTotal(obstruction, 'target', target).atMost(0, 'A travessia está interditada até que as duas margens estejam livres.')],
        outcomes: [{
          id: 'admitted', weight: 1, operations: [],
          feedback: { color: '#a791ec', durationMs: 0, message: 'Travessia autorizada. As duas margens estão livres.' },
        }],
      })],
    })),
  });
  const keeper = scope.character(passageSymbols.keeper, {
    position: { x: 4, y: 7 },
    definition: local.character({ id: 'portalKeeper' }, own => ({
      name: 'Nara', maxHp: 100, color: '#95bdb8', attackable: false,
      interactions: [own.event({ id: 'portalExplain' }, {
        conditions: adjacentLiving,
        outcomes: [{
          id: 'explained', weight: 1, operations: [],
          feedback: {
            color: '#95bdb8', durationMs: 0,
            message: 'Nara administra os dois postos. Resolva os dois problemas para liberar o portal. Os acordos são opcionais.',
          },
        }],
      })],
    })),
  });
  scope.relation({ definition: managedPassage, source: keeper, target: gate, intensity: 1 });
});
