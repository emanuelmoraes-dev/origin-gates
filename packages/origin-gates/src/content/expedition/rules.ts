import {
  actor, createAuthoringModule, defineState, enumeration, stateAt, target,
  type AuthoredCondition, type AuthoredOperation, type Position,
} from '@echoweave/engine';
import { arrival } from './geography';

export const author = createAuthoringModule('expedition');
export const weather = ['vazante', 'ressaca'] as const;
export type Weather = (typeof weather)[number];
export const conditionsAtStart = (initial: Weather) => defineState({ current: enumeration(weather, initial) });
export const current = stateAt('world', conditionsAtStart('vazante')).current;
const number = (initial: number, max: number) => ({ type: 'number', initial, min: 0, max } as const);
const flag = { type: 'boolean', initial: false } as const;
export const normalForce = 18;
export const adaptedForce = 11;
export const fighting = (force: number, reach: number) => ({ force: number(force, 144), reach: number(reach, 3) });
export const explorerState = defineState({
  ...fighting(normalForce, 1), aquatic: flag, charted: flag, analyzed: flag, echoHeard: flag,
});
export const explorer = stateAt(actor, explorerState);
export const terrainAccess = { water: { key: 'aquatic', value: true } } as const;
export const near = ['actorAlive', 'targetAlive', 'adjacent'] as const;
export const colors = { landmark: '#a2c1cd', foe: '#d98a72', ally: '#b3a1e5', creature: '#6cc9c4' };

export const knowledge = {
  analyzed: `Scanner · Marulha viva. Incorporação abre a água. Golpe ${normalForce} → ${adaptedForce}. A muda se solta sem ferir o animal.`,
  charted: 'Croqui · A Calha ao sul liga as margens na vazante. Na ressaca, o conduto fica sob pressão.',
  echoHeard: 'Ivo registrou um sino respondendo sob um céu desconhecido. O Fragmento conserva ecos de outro lugar?',
};

const feedback = (message: string, color = colors.landmark, durationMs = 0) => ({ message, color, durationMs });
type Conditions = readonly AuthoredCondition[];
export function interaction(id: string, message: string, options: {
  operations?: readonly AuthoredOperation[];
  when?: Conditions;
  conditions?: Conditions;
  emits?: readonly { type: string; on?: 'transferApplied' }[];
} = {}) {
  return author.event(id, {
    ...(options.when ? { when: options.when } : {}),
    conditions: [...near, ...(options.conditions ?? [])],
    ...(options.emits ? { emits: options.emits } : {}),
    outcomes: [{ id: 'applied', weight: 1, operations: options.operations ?? [], feedback: feedback(message) }],
  });
}
export function balance(entity: 'actor' | 'target', key: string, minimum: number): AuthoredCondition {
  return { type: 'compare', left: { source: 'resource', entity, key }, operator: 'gte', right: minimum };
}
export function exchange(id: string, resource: string, from: 'actor' | 'target', message: string, refused: string,
  options: { when?: Conditions; emits?: string } = {}) {
  return interaction(id, message, {
    when: options.when,
    operations: [{ type: 'transfer', legs: [{ resource, amount: 1, from, to: from === 'actor' ? 'target' : 'actor' }], message: refused }],
    ...(options.emits ? { emits: [{ type: options.emits, on: 'transferApplied' }] } : {}),
  });
}

export const died = 'characterDied';
export const strike = author.event('strike', {
  conditions: [
    'actorAlive', 'targetAlive', 'targetAttackable', actor.isDifferent(target),
    { type: 'compare', left: { source: 'distance', from: 'actor', to: 'target' }, operator: 'lte',
      right: { source: 'stateNumber', entity: 'actor', key: 'reach' }, message: 'Alvo fora de alcance.' },
  ],
  emits: [{ type: 'attackAttempted' }, { type: 'characterDamaged', on: 'targetDamaged' }, { type: died, on: 'targetDeath' }],
  outcomes: [{
    id: 'hit', weight: 1, operations: [{ type: 'damage', amount: { source: 'stateNumber', entity: 'actor', key: 'force' } }],
    feedback: feedback('Golpe acertou.', '#ef5350', 350),
  }],
});

function passage(id: string, to: Position, message: string, conditions: Conditions = []) {
  return interaction(id, message, {
    conditions, operations: [{ type: 'relocate', entity: 'actor', to, message: 'Desembarque ocupado.' }],
  });
}
export const enterRift = passage('enterRift', arrival.rift, 'Os trilhos descem à Fenda de Sal.');
export const returnToOutpost = passage('returnToOutpost', arrival.outpost, 'Você voltou ao Ancoradouro de Véspera.');
const openSluice: Conditions = [
  current.isEqual('vazante', 'A ressaca pressiona a Calha. Procure outra maneira de atravessar.'),
  explorer.charted.isEqual(true, 'As manivelas têm símbolos gastos. Um croqui da Fenda mostraria a ordem.'),
];
export const crossSluice = passage('crossSluice', arrival.farBank, 'A Calha abre para a outra margem.', openSluice);
export const returnSluice = passage('returnSluice', arrival.nearBank, 'Você regressou pela Calha.', openSluice);
