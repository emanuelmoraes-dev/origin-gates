import {
  actor, adjustRelation, defineState, relationIntensity, relationSource, relationTarget, stateAt, target,
  type AuthoredCondition,
} from '@echoweave/engine';
import player from '../../data/objects/player.json';
import {
  adaptedForce, author, balance, colors, crossSluice, died, enterRift, exchange, explorer, explorerState, fighting,
  interaction, knowledge, returnSluice, returnToOutpost, strike,
} from './rules';

const fixture = { maxHp: 100, attackable: false, color: colors.landmark };
export const traveller = author.character('traveller', { ...player, state: explorerState });
const heardBell = defineState({ bridgeClear: { type: 'boolean', initial: false } });
const chamber = defineState({ quiet: { type: 'boolean', initial: false } });
const handoff = 'expeditionCordShared';
const directed = { sourceKinds: ['character'], targetKinds: ['character'], unique: true } as const;

export const pact = author.relation('pact', (self, own) => ({
  ...directed, name: 'Explora com',
  reactions: [own.reaction('accept', {
    on: handoff, when: [relationSource.isEqual(target), relationTarget.isEqual(actor), relationIntensity.isEqual(0)],
    operations: [adjustRelation(self, relationSource, relationTarget, 1)],
  })],
}));
const hasPact: AuthoredCondition = {
  type: 'compare', left: { source: 'directedRelation', definitionId: pact, from: 'target', to: 'actor', ifMissing: 0 },
  operator: 'gte', right: 1,
};
const requestedCord = exchange('shareCord', 'cord', 'actor',
  'Sena prende a corda de resgate e se junta a você na Fenda.', 'Sena precisa de uma corda de resgate. Há uma no Depósito de Véspera.',
  { emits: handoff });
export const companion = author.character('sena', {
  ...fixture, name: 'Sena', color: colors.ally, attackable: true, maxHp: 52, state: defineState(fighting(22, 2)),
  interactions: [
    interaction('consultSena', 'Sena mantém posição para atacar. Q chama Sena de volta em um turno.', { when: [hasPact] }),
    requestedCord,
  ],
});

const guardianFor = (reach: number) => ({
  ...fixture, name: 'Sentinela', maxHp: 144, attackable: true, color: colors.foe,
  state: defineState(fighting(58, reach)), interactions: [strike],
});
export const guardian = author.character('sentinel', guardianFor(2));
export const stormGuardian = author.character('stormSentinel', guardianFor(3));
const trailLink = author.relation('trailLink', (_self, own) => ({
  ...directed, name: 'Sino ligado à ronda de',
  reactions: [own.reaction('signalClearedBridge', {
    on: died, when: [relationTarget.isEqual(target)],
    operations: [stateAt(relationSource, heardBell).bridgeClear.set(true)],
  })],
}));
const resonanceLink = author.relation('resonanceLink', (_self, own) => ({
  ...directed, name: 'Ressoa com',
  reactions: [own.reaction('quietChamber', {
    on: died, when: [relationTarget.isEqual(target)],
    operations: [stateAt(relationSource, chamber).quiet.set(true)],
  })],
}));

const acceptsFragment = [balance('actor', 'fragment', 1)];
export const deliverMara = exchange('deliverMara', 'fragment', 'actor',
  'Mara encaixa o Fragmento no Farol. O sino guia as primeiras balsas de volta.', 'Você precisa trazer o Fragmento.',
  { when: acceptsFragment });
export const deliverIvo = exchange('deliverIvo', 'fragment', 'actor',
  'Ivo abriga o Fragmento na caixa surda. Fale com ele para ouvir a gravação.', 'Você precisa trazer o Fragmento.',
  { when: acceptsFragment });
const mara = author.character('mara', {
  ...fixture, name: 'Mara', color: '#d0b87e', state: heardBell,
  interactions: [
    deliverMara,
    interaction('farolLit', 'O Farol repete o sino de Véspera. Mara marca as balsas que voltaram.', { when: [balance('target', 'fragment', 1)] }),
    interaction('bridgeClear', 'O sino de ronda silenciou. A ponte da Fenda está livre.', { when: [stateAt(target, heardBell).bridgeClear.isEqual(true)] }),
    interaction('speakMara', 'A luz do Farol se perdeu. O Fragmento na Fenda pode devolver o sinal às balsas.'),
  ],
});
const ivo = author.character('ivo', {
  ...fixture, name: 'Ivo', color: '#a1c9b0',
  interactions: [
    deliverIvo,
    interaction('listenEcho', knowledge.echoHeard, {
      when: [balance('target', 'fragment', 1)],
      operations: [explorer.echoHeard.set(true)],
    }),
    interaction('speakIvo', 'O Fragmento devolve sons que ninguém produziu aqui. Se o trouxer, posso preservar um desses ecos.'),
  ],
});
const cabinet = author.character('cabinet', {
  ...fixture, name: 'Cabine',
  interactions: [
    interaction('saturated', 'O corpo já expressa a adaptação da Marulha. Outra muda igual não produz mudança.', { when: [explorer.aquatic.isEqual(true)] }),
    interaction('incorporate', 'Adaptação incorporada. Você pode atravessar a água. Seu golpe ficou mais fraco.', {
      when: [explorer.analyzed.isEqual(true), balance('actor', 'moult', 1), explorer.aquatic.isEqual(false)],
      operations: [{
        type: 'spendResources', entity: 'actor', costs: { moult: 1 },
        state: { aquatic: true, force: adaptedForce }, message: 'Você precisa da muda para incorporar a adaptação.',
      }],
    }),
    interaction('consultCabinet', 'A Cabine usa uma muda de Marulha analisada. Examine a criatura e recolha sua muda antes de decidir.'),
  ],
});
const store = author.character('store', {
  ...fixture, name: 'Depósito',
  interactions: [exchange('takeCord', 'cord', 'target', 'Você recolheu a corda de resgate. Sena precisa dela na Fenda.', 'A corda deste Depósito já foi recolhida.')],
});
const chart = author.character('chart', {
  ...fixture, name: 'Croqui',
  interactions: [interaction('readChart', knowledge.charted, { operations: [explorer.charted.set(true)] })],
});
export const marulha = author.character('marulha', {
  ...fixture, name: 'Marulha', color: colors.creature,
  interactions: [
    interaction('scanMarulha', knowledge.analyzed, { when: [explorer.analyzed.isEqual(false)], operations: [explorer.analyzed.set(true)] }),
    exchange('takeMoult', 'moult', 'target', 'Você recolheu a muda solta da Marulha. A Cabine pode incorporá-la.',
      'A Marulha desta partida já soltou a única muda.'),
  ],
});
const cache = author.character('chamber', {
  ...fixture, name: 'Fragmento', state: chamber, color: '#d0b87e',
  interactions: [
    exchange('takeQuietFragment', 'fragment', 'target', 'O nicho silenciou. Você recolheu o Fragmento sem sua vibração acompanhante.',
      'O nicho está vazio.', { when: [stateAt(target, chamber).quiet.isEqual(true)] }),
    exchange('takeResonantFragment', 'fragment', 'target', 'Você recolheu o Fragmento entre os pulsos da Fenda.', 'O nicho está vazio.'),
  ],
});
const rails = author.character('rails', { ...fixture, name: 'Trilho', interactions: [enterRift] });
const railsHome = author.character('railsHome', { ...fixture, name: 'Retorno', interactions: [returnToOutpost] });
const sluice = author.character('sluice', { ...fixture, name: 'Calha', interactions: [crossSluice] });
const sluiceBack = author.character('sluiceBack', { ...fixture, name: 'Calha', interactions: [returnSluice] });

export const outpost = author.composition('outpost', scope => {
  scope.character('mara', { definition: mara, position: { x: 5, y: 5 } });
  scope.character('ivo', { definition: ivo, position: { x: 3, y: 5 } });
  scope.character('cabinet', { definition: cabinet, position: { x: 3, y: 2 } });
  scope.character('store', { definition: store, position: { x: 2, y: 7 }, resources: { cord: 1 } });
  scope.character('rails', { definition: rails, position: { x: 6, y: 2 } });
});

export const rift = author.composition('rift', scope => {
  scope.character('sena', { definition: companion, position: { x: 2, y: 3 } });
  scope.character('chart', { definition: chart, position: { x: 2, y: 6 } });
  scope.character('cache', { definition: cache, position: { x: 8, y: 4 }, resources: { fragment: 1 } });
  scope.character('rails', { definition: railsHome, position: { x: 1, y: 5 } });
  scope.character('sluice', { definition: sluice, position: { x: 4, y: 7 } });
  scope.character('sluiceBack', { definition: sluiceBack, position: { x: 7, y: 7 } });
});
export const reactionLinks = { trailLink, resonanceLink };
