import type { CharacterView, NarrativeWorld } from '@origin-gates/narrative-engine';

function units(amount: number, singular: string, plural: string) {
  return `${amount} ${amount === 1 ? singular : plural}`;
}
const ropes = (amount: number) => units(amount, 'corda', 'cordas');
const tokens = (amount: number) => units(amount, 'ficha', 'fichas');

/** This shop quotes the payment leg of the offer actually selected for this visitor. */
function ropePrice(world: NarrativeWorld, player: CharacterView, merchant: CharacterView) {
  const offer = world.query.interaction(player.id, merchant.id);
  if (!offer) return undefined;
  const transfer = world.definitions.events[offer.eventId].outcomes[0].operations.find(op => op.type === 'transfer');
  return transfer?.legs.find(leg => leg.resource === 'token' && leg.from === 'actor')?.amount;
}

export function quayPanel(world: NarrativeWorld, player: CharacterView, nearby: readonly CharacterView[], target?: CharacterView) {
  const id = (key: string) => world.resolveReference(`quay#${key}`).id;
  const merchant = world.query.character(id('merchant'))!;
  const receiver = world.query.character(id('receiver'))!;
  const companion = world.query.character(id('companion'))!;
  const price = ropePrice(world, player, merchant);
  const opinion = (definitionId: string, sourceId: string) =>
    world.query.relations({ definitionId, sourceId, targetId: player.id })[0]?.intensity;
  const gratitude = opinion('gratitude', merchant.id);
  const reputation = opinion('reputation', id('ferry'));
  const status = [
    `Sua bolsa · ${tokens(player.resources.token ?? 0)} e ${ropes(player.resources.rope ?? 0)}`,
    `Lia · ${ropes(merchant.resources.rope ?? 0)} no estoque · ${price === undefined ? 'sem oferta' : tokens(price) + ' por corda'}`,
    `Lia · ${gratitude === undefined ? 'sem vínculo de gratidão' : 'gratidão ' + gratitude}    Nilo · ${companion.references.hostileTo === player.id ? 'hostil a você' : 'neutro com você'}`,
    `Balsa Comum · ${ropes(receiver.resources.rope ?? 0)} no posto · ${reputation === undefined ? 'sem reputação registrada' : 'reputação ' + reputation}`,
  ];

  let action = 'Aproxime-se de alguém no cais.';
  if (target?.id === merchant.id && price !== undefined) action = `Espaço · Comprar de Lia por ${tokens(price)}`;
  else if (target?.id === receiver.id) action = 'Espaço · Doar uma corda à balsa por meio de Dora';
  else if (target?.id === id('collector')) action = 'Espaço · Atacar Tranca, o cobrador';
  else if (target) action = `${target.name} · Sem interação disponível`;
  else if (nearby.length) {
    action = 'Aponte para escolher: ' + nearby.map(entity => {
      const dx = entity.position.x - player.position.x;
      const dy = entity.position.y - player.position.y;
      const arrow = dx < 0 ? '←' : dx > 0 ? '→' : dy < 0 ? '↑' : '↓';
      return `${arrow} ${entity.name}`;
    }).join('    ');
  }
  return { action, status };
}
