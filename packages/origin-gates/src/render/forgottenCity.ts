import type { CharacterView, NarrativeWorld } from '@echoweave/engine';
import { places } from '../content/forgotten-city/geography';
import { notes } from '../content/forgotten-city/knowledge';
import { recognition } from '../content/forgotten-city/sites';
import { pointPrompt } from './directions';

export function journeyPlace(player: CharacterView) {
  const space = player.position.space;
  if (space === 'veu' || space === 'esteiro') return places[space];
  return places.village;
}

export function forgottenCityPanel(world: NarrativeWorld, player: CharacterView, nearby: readonly CharacterView[], target?: CharacterView) {
  const localState = (ref: string) => world.query.state(world.resolveReference(ref, { kind: 'character' }).id);
  const fog = world.query.state().tide === 'nevoa';
  const space = player.position.space;
  const status = [`${fog ? 'Névoa' : 'Vazante'} · Lentes livres: ${player.resources.lens ?? 0}`];
  if (space === 'veu') status.push('Mesa dos Ecos · Inscrição · Arco de Retorno');
  else if (space === 'esteiro') {
    const portico = localState('estuary#portico').lit ? 'iluminado' : 'escuro';
    const steps = !fog ? 'degraus expostos' : player.state?.tideVerse ? 'verso conhecido' : 'encoberta';
    status.push(`Pórtico ${portico} · Escada ${steps}`);
  } else {
    const archive = localState('village#archive').opened ? 'aberto' : player.state?.archiveRhythm ? 'ritmo conhecido' : 'lacrado';
    const mural = localState('village#mural').lit ? 'iluminado' : 'à sombra';
    status.push(`Arquivo ${archive} · Mural ${mural}`);
  }
  if (space !== 'veu') {
    const keeperRef = space === 'esteiro' ? 'estuary#neri' : 'village#ina';
    const keeper = world.query.character(world.resolveReference(keeperRef).id)!;
    if (world.query.relations({ definitionId: recognition.id, sourceId: keeper.id, targetId: player.id }).length) {
      status.push(`${keeper.name} reconhece seu auxílio.`);
    }
  }

  const action = target ? `Espaço · ${target.label ?? target.name}`
    : nearby.length ? pointPrompt(player, nearby) : 'Aproxime-se de um morador ou objeto.';
  return { action, status };
}

export function updateJourneyJournal(player: CharacterView) {
  const entries: string[] = Object.entries(notes).filter(([key]) => player.state?.[key]).map(([, note]) => note);
  if (player.resources.record) entries.push('Na bolsa: Relato da Vigília.');
  if (!entries.length) entries.push('Nenhuma descoberta registrada.');
  const list = document.querySelector<HTMLUListElement>('#journey-notes')!;
  if (entries.length === list.children.length && entries.every((entry, index) => entry === list.children[index].textContent)) return;
  list.replaceChildren(...entries.map(entry => {
    const item = document.createElement('li');
    item.textContent = entry;
    return item;
  }));
}
