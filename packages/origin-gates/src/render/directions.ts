import type { CharacterView } from '@origin-gates/narrative-engine';

/** Name the neighbors the player can point at from this tile. */
export function pointPrompt(player: CharacterView, nearby: readonly CharacterView[]) {
  if (!nearby.length) return 'Aproxime-se de um personagem.';
  return 'Aponte para escolher: ' + nearby.map(entity => {
    const dx = entity.position.x - player.position.x;
    const dy = entity.position.y - player.position.y;
    const arrow = dx < 0 ? '←' : dx > 0 ? '→' : dy < 0 ? '↑' : '↓';
    return `${arrow} ${entity.label ?? entity.name}`;
  }).join('    ');
}
