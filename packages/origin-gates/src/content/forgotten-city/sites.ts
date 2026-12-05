import {
  actor, adjustRelation, defineState, enumeration, parameter, relationSource, relationTarget, stateAt, target,
  type AuthoredCondition, type AuthoredOperation, type Position,
} from '@echoweave/engine';
import { landings } from './geography';
import { adjacentLiving, author, feedback, known, readClue } from './knowledge';

export const tides = ['nevoa', 'vazante'] as const;
export type Tide = (typeof tides)[number];
export const tideSchema = (tide: Tide) => defineState({ tide: enumeration(tides, tide) });
const { tide } = stateAt('world', tideSchema('nevoa'));
export const lightAccess = defineState({ lit: { type: 'boolean', initial: false } });
const archiveState = defineState({ opened: { type: 'boolean', initial: false } });

const fixture = { maxHp: 100, attackable: false, color: '#9ec1d0' } as const;
const keeper = { ...fixture, color: '#b6a7de' };
const lensInstalled = 'forgottenCityLensInstalled';
const crossed = 'forgottenCityCrossed';
const relationDefaults = { unique: true, sourceKinds: ['character'], targetKinds: ['character'] } as const;

function passage(key: string, to: Position, message: string, conditions: readonly AuthoredCondition[] = [], when?: readonly AuthoredCondition[]) {
  return author.event(key, {
    when, conditions: [...adjacentLiving, ...conditions],
    emits: [{ type: crossed }],
    outcomes: [{
      id: 'crossed', weight: 1,
      operations: [{ type: 'relocate', entity: 'actor', to, message: 'O desembarque está ocupado ou bloqueado.' }],
      feedback: feedback(message),
    }],
  });
}

function exchange(key: string, operation: Extract<AuthoredOperation, { type: 'transfer' }>, message: string,
  options: { conditions?: readonly AuthoredCondition[]; emits?: string } = {}) {
  return author.event(key, {
    conditions: [...adjacentLiving, ...(options.conditions ?? [])],
    ...(options.emits === undefined ? {} : { emits: [{ type: options.emits, on: 'transferApplied' }] }),
    outcomes: [{ id: 'transferred', weight: 1, operations: [operation], feedback: feedback(message) }],
  });
}

const sailOut = passage('sailToEstuary', landings.estuary, 'A balsa atracou no Esteiro de Vidro.');
const returnHome = passage('sailToVillage', landings.village, 'Você voltou à Vila da Vigília.');
const backToEstuary = passage('leaveCity', landings.returnToEstuary, 'O Arco de Retorno trouxe você de volta ao esteiro.');
const throughPortico = passage('throughPortico', landings.portico, 'A baliza mostrou o caminho pelo pórtico. Você chegou à Cidade do Véu.', [
  stateAt(target, lightAccess).lit.isEqual(true, 'O pórtico está escuro. Instale uma lente na baliza do esteiro.'),
]);
const throughFog = passage('throughFog', landings.stairs, 'Você seguiu os sinos pela névoa até a Cidade do Véu.', [
  known.tideVerse.isEqual(true, 'A névoa encobre os degraus. Procure o Caderno de Marés no esteiro.'),
], [tide.isEqual('nevoa')]);
const throughLowTide = passage('throughLowTide', landings.stairs, 'A vazante expôs os degraus. Você chegou à Cidade do Véu.', [], [tide.isEqual('vazante')]);

const installLens = exchange('installLens', {
  type: 'transfer',
  legs: [{ from: 'actor', to: 'target', resource: 'lens', amount: 1 }],
  message: 'Você precisa de uma lente livre. A lente instalada permanece na baliza.',
}, 'A lente se encaixou. A baliza acendeu.', { emits: lensInstalled });

const reclaimLens = exchange('takeLens', {
  type: 'transfer',
  legs: [{ from: 'target', to: 'actor', resource: 'lens', amount: 1 }],
  message: 'O estojo já está vazio.',
}, 'Você encontrou uma lente inteira no estojo. Ela cabe em qualquer baliza.');
const takeRecord = exchange('takeRecord', {
  type: 'transfer',
  legs: [{ from: 'target', to: 'actor', resource: 'record', amount: 1 }],
  message: 'Você já recolheu o Relato da Vigília.',
}, 'Você recolheu o Relato da Vigília. Ele registra as viagens que a vila fez para manter o caminho de volta.', {
  conditions: [stateAt(target, archiveState).opened.isEqual(true, 'O Arquivo ainda está trancado.')],
});

const openArchive = author.event('openArchive', {
  when: [stateAt(target, archiveState).opened.isEqual(false)],
  conditions: [...adjacentLiving, known.archiveRhythm.isEqual(true, 'O Arquivo tem um sino sem badalo. Falta descobrir o ritmo que o destranca.')],
  outcomes: [{
    id: 'unlocked', weight: 1, operations: [stateAt(target, archiveState).opened.set(true)],
    feedback: feedback('O ritmo destrancou o Arquivo. Interaja novamente para recolher o Relato da Vigília.'),
  }],
});
const readMural = author.event('readMural', {
  conditions: [...adjacentLiving, stateAt(target, lightAccess).lit.isEqual(true, 'O Mural das Cheias está à sombra. A baliza da vila pode iluminá-lo.')],
  outcomes: [{
    id: 'read', weight: 1, operations: [],
    feedback: feedback('No Mural, uma barqueira deixa uma lâmpada na janela. Abaixo, o sino do Arquivo aguarda três toques.'),
  }],
});

const talkToNeri = author.event('talkToNeri', {
  conditions: adjacentLiving,
  outcomes: [{
    id: 'heard', weight: 1, operations: [],
    feedback: feedback('Neri: A baliza ilumina o pórtico. A escada também leva ao Véu, quando dá para seguir os degraus.'),
  }],
});

const beacon = author.character('beacon', { ...fixture, name: 'Baliza', color: '#edbd62', interactions: [installLens] });
const ina = author.character('ina', { ...keeper, name: 'Ina', interactions: readClue('legend') });
const neri = author.character('neri', { ...keeper, name: 'Neri', interactions: [talkToNeri] });
const archive = author.character('archive', { ...fixture, name: 'Arquivo', state: archiveState, interactions: [openArchive, takeRecord] });
const mural = author.character('mural', { ...fixture, name: 'Mural', state: lightAccess, interactions: [readMural] });
const portico = author.character('portico', { ...fixture, name: 'Pórtico', state: lightAccess, interactions: [throughPortico] });
const steps = author.character('steps', { ...fixture, name: 'Escada', interactions: [throughFog, throughLowTide] });
const ferry = author.character('ferry', { ...fixture, name: 'Balsa', interactions: [sailOut] });
const ferryHome = author.character('ferryHome', { ...fixture, name: 'Balsa', interactions: [returnHome] });
const arch = author.character('returnArch', { ...fixture, name: 'Retorno', interactions: [backToEstuary] });
const echoTable = author.character('echoTable', { ...fixture, name: 'Mesa', interactions: readClue('archiveRhythm') });
const epitaph = author.character('epitaph', { ...fixture, name: 'Inscrição', interactions: readClue('cityHistory') });
export const tideBook = author.character('tideBook', { ...fixture, name: 'Caderno', interactions: readClue('tideVerse') });
export const lensCase = author.character('lensCase', { ...fixture, name: 'Estojo', interactions: [reclaimLens] });

export const recognition = author.relation('recognition', { ...relationDefaults, name: 'Reconhece o auxílio de', reactions: [] });
const receivesLight = author.relation('receivesLight', (_self, own) => ({
  ...relationDefaults, name: 'Recebe luz de',
  reactions: [own.reaction('illuminate', {
    on: lensInstalled, when: [relationTarget.isEqual(target), stateAt(relationSource, lightAccess).lit.isEqual(false)],
    operations: [stateAt(relationSource, lightAccess).lit.set(true)],
  })],
}));
const tendsBeacon = author.relation('tendsBeacon', (_self, own) => ({
  ...relationDefaults, name: 'Cuida de',
  reactions: [own.reaction('recognize', {
    on: lensInstalled, when: [relationTarget.isEqual(target)],
    operations: [adjustRelation(recognition, relationSource, actor, 1)],
  })],
}));
const remembersArrival = author.relation('remembersArrival', (_self, own) => ({
  ...relationDefaults, name: 'Reconhece a chegada por',
  reactions: [own.reaction('arrive', {
    on: crossed, when: [relationSource.isEqual(actor), relationTarget.isEqual(target), known.cityVisited.isEqual(false)],
    operations: [known.cityVisited.set(true)],
  })],
}));

export const village = author.composition('village', scope => {
  const lamp = scope.character('beacon', { definition: beacon, position: { x: 7, y: 4 } });
  const wall = scope.character('mural', { definition: mural, position: { x: 7, y: 2 } });
  const custodian = scope.character('ina', { definition: ina, position: { x: 3, y: 5 } });
  scope.character('archive', { definition: archive, position: { x: 5, y: 5 }, resources: { record: 1 } });
  scope.character('ferry', { definition: ferry, position: { x: 4, y: 2 } });
  scope.relation({ definition: receivesLight, source: wall, target: lamp, intensity: 1 });
  scope.relation({ definition: tendsBeacon, source: custodian, target: lamp, intensity: 1 });
});

export const estuary = author.composition('estuary', scope => {
  const lamp = scope.character('beacon', { definition: beacon, position: { x: 7, y: 4 } });
  const portal = scope.character('portico', { definition: portico, position: { x: 7, y: 2 } });
  const custodian = scope.character('neri', { definition: neri, position: { x: 2, y: 5 } });
  scope.character('steps', { definition: steps, position: { x: 2, y: 2 } });
  scope.character('ferry', { definition: ferryHome, position: { x: 3, y: 8 } });
  scope.relation({ definition: receivesLight, source: portal, target: lamp, intensity: 1 });
  scope.relation({ definition: tendsBeacon, source: custodian, target: lamp, intensity: 1 });
});

export const cityEntrances = {
  explorer: parameter('explorer', 'character'),
  portico: parameter('portico', 'character'),
  steps: parameter('steps', 'character'),
};
export const city = author.composition('city', scope => {
  for (const entry of Object.values(cityEntrances)) scope.parameter(entry);
  scope.character('returnArch', { definition: arch, position: { x: 4, y: 6 } });
  scope.character('echoTable', { definition: echoTable, position: { x: 3, y: 3 } });
  scope.character('epitaph', { definition: epitaph, position: { x: 6, y: 3 } });
  for (const entrance of [cityEntrances.portico, cityEntrances.steps]) {
    scope.relation({ definition: remembersArrival, source: cityEntrances.explorer, target: entrance, intensity: 1 });
  }
});
