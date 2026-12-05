import { actor, createAuthoringModule, defineState, stateAt } from '@echoweave/engine';
import player from '../../data/objects/player.json';

export const author = createAuthoringModule('forgotten-city');
export const adjacentLiving = ['actorAlive', 'targetAlive', 'adjacent'] as const;
export const feedback = (message: string) => ({ message, color: '#e9d59a', durationMs: 0 });

export const notes = {
  legend: 'Ina conta que as janelas da Cidade do Véu continuaram acesas depois que ela sumiu dos mapas.',
  tideVerse: 'O caderno ensina a descer a Escada de Maré: siga o som dos sinos baixos e pare quando o som dobrar.',
  cityVisited: 'Você chegou à Cidade do Véu. O Arco de Retorno leva ao Esteiro de Vidro.',
  archiveRhythm: 'Na Mesa dos Ecos, o relevo do sino da vila traz o ritmo do Arquivo: curto, longo, curto.',
  cityHistory: 'A inscrição conta que os moradores deixaram a cidade voluntariamente. As lâmpadas acesas marcavam o caminho de volta.',
} as const;

const knowledge = defineState({
  legend: { type: 'boolean', initial: false },
  tideVerse: { type: 'boolean', initial: false },
  cityVisited: { type: 'boolean', initial: false },
  archiveRhythm: { type: 'boolean', initial: false },
  cityHistory: { type: 'boolean', initial: false },
});
export const known = stateAt(actor, knowledge);
export const traveler = author.character('traveler', { ...player, state: knowledge });

export function readClue(key: Exclude<keyof typeof knowledge, 'cityVisited'>) {
  return [
    author.event(key, {
      when: [known[key].isEqual(false)],
      conditions: adjacentLiving,
      outcomes: [{ id: 'learned', weight: 1, operations: [known[key].set(true)], feedback: feedback(notes[key]) }],
    }),
    author.event(`${key}Review`, {
      conditions: adjacentLiving,
      outcomes: [{ id: 'reviewed', weight: 1, operations: [], feedback: feedback(notes[key]) }],
    }),
  ];
}
