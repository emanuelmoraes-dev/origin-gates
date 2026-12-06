import type { CharacterView, NarrativeWorld } from '@echoweave/engine';
import { riftSpace } from '../content/expedition/geography';
import { knowledge, strike } from '../content/expedition/rules';
import { deliverIvo, deliverMara } from '../content/expedition/sites';
import { reach, type ExpeditionTurns } from '../content/expedition/turns';
import { pointPrompt } from './directions';
import { showJournal } from './journal';

const prompts: Record<string, string> = {
  [strike.id]: 'Golpear a Sentinela',
  [deliverMara.id]: 'Entregar o Fragmento ao Farol',
  [deliverIvo.id]: 'Entregar o Fragmento a Ivo',
  'expedition/events/incorporate': 'Incorporar a muda',
  'expedition/events/scanMarulha': 'Analisar a Marulha viva',
  'expedition/events/takeMoult': 'Recolher a muda',
  'expedition/events/shareCord': 'Oferecer a corda a Sena',
};

export function expeditionPlace(player: CharacterView) {
  return player.position.space === riftSpace ? 'Fenda de Sal' : 'Ancoradouro de Véspera';
}

export function expeditionPanel(world: NarrativeWorld, player: CharacterView, nearby: readonly CharacterView[],
  target?: CharacterView, turns?: ExpeditionTurns) {
  if (!turns) throw new Error('Missing expedition turns');
  const read = (ref: string) => world.query.character(world.resolveReference(ref).id)!;
  const high = world.query.state().current === 'ressaca';
  const sena = turns.companion;
  const guard = turns.guardian;
  const companion = !sena.alive ? 'caiu' : turns.companionJoined ? `${sena.hp}/${sena.maxHp} HP` : 'aguarda corda';
  const mara = read('outpost#mara');
  const ivo = read('outpost#ivo');
  const supplies = `Muda ${player.resources.moult ?? 0} · Corda ${player.resources.cord ?? 0}`;
  const fragment = player.resources.fragment ? 'na bolsa' : mara.resources.fragment ? 'no Farol' : ivo.resources.fragment ? 'com Ivo' : 'na Fenda';
  const status = [`Golpe ${player.state?.force} · Água ${player.state?.aquatic ? 'transitável' : 'bloqueada'} · ${supplies}`];
  if (player.position.space === riftSpace) {
    status.push(`Sentinela ${guard.hp}/${guard.maxHp} HP · alcance ${reach(guard)} · Sena ${companion}`);
    const posture = turns.posture;
    if (posture.phase === 'aiming' && player.alive) {
      const marked = posture.targetId === player.id ? 'no seu tile' : 'no tile de Sena';
      status.push(`Próximo turno · Pulso ${marked}`);
    } else if (posture.phase === 'recovering' && guard.alive && player.alive) status.push('Sentinela se recompõe.');
    else status.push(`Calha ${high ? 'submersa' : player.state?.charted ? 'rota conhecida' : 'sem instruções'} · Fragmento ${fragment}`);
  } else {
    status.push(`${high ? 'Ressaca' : 'Vazante'} · Sena ${companion} · Fragmento ${fragment}`);
    if (mara.state?.bridgeClear) status.push('O sino de ronda confirmou que a ponte está livre.');
  }

  const event = target && world.query.interaction(player.id, target.id)?.eventId;
  const action = !player.alive ? 'Expedição encerrada · R reinicia'
    : target ? `Espaço · ${(event && prompts[event]) || target.name}`
      : nearby.length ? pointPrompt(player, nearby) : 'Aproxime-se de um morador ou ponto de interesse.';
  return { action, status };
}

export function updateExpeditionJournal(player: CharacterView) {
  showJournal(Object.entries(knowledge).filter(([key]) => player.state?.[key]).map(([, text]) => text));
}
