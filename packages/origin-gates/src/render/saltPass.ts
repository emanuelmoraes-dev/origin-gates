import type { CharacterView, NarrativeWorld } from '@origin-gates/narrative-engine';
import { pointPrompt } from './directions';

const name = (character: CharacterView) => character.label ?? character.name;

export function saltPassPanel(world: NarrativeWorld, player: CharacterView, nearby: readonly CharacterView[], target?: CharacterView) {
  const guide = world.query.character(world.resolveReference('pass#guide').id)!;
  const agreement = world.query.compositions({ definitionId: 'patrolAgreement', bindings: { issuer: guide.id, executor: player.id } })[0];
  const candidates = world.query.candidates(guide.id, { relation: 'routeRisk', alive: true });
  const routes = world.query.candidates(guide.id, { relation: 'routeRisk' });
  const payment = world.definitions.events.patrolPay.outcomes[0].operations.find(op => op.type === 'transfer');
  const fee = payment?.legs.find(leg => leg.resource === 'token' && leg.to === 'actor')?.amount;
  const offer = fee === undefined ? 'Escolta' : `${fee} fichas pela escolta`;
  const relation = (definitionId: string) => world.query.relations({ definitionId, sourceId: guide.id, targetId: player.id })[0];
  const duty = relation('patrolDuty');
  const credit = relation('patrolCredit');
  const eligible = candidates.map(name).join(' ou ');

  let terms = candidates.length ? `Oferta de Iara · ${offer} em ${eligible}` : 'Iara · Trilhas livres, sem serviço de escolta.';
  if (agreement) {
    const route = name(world.query.character(agreement.bindings.subject)!);
    if (duty?.intensity === 1) terms = `Acordo com Iara · Derrote a fera de ${route}.`;
    else if (!credit) terms = `Acordo · Outra pessoa liberou ${route}. Encerrado sem crédito.`;
    else if (credit.intensity > 0) terms = `Acordo cumprido em ${route} · Volte a Iara para receber.`;
    else terms = `Acordo em ${route} · Recompensa já recebida.`;
  }

  let action = pointPrompt(player, nearby);
  if (target) {
    const interaction = world.query.interaction(player.id, target.id);
    switch (interaction?.eventId) {
      case 'patrolAccept':
        action = candidates.length > 1 ? 'Espaço · Aceitar escolta (trilha por sorteio)'
          : candidates.length ? `Espaço · Aceitar a escolta em ${eligible}` : 'Espaço · Consultar Iara sobre as trilhas livres';
        break;
      case 'patrolReport': action = 'Espaço · Consultar o acordo com Iara'; break;
      case 'patrolPay': action = 'Espaço · Receber as fichas de Iara'; break;
      case 'patrolAttack': action = `Espaço · Enfrentar a fera de ${name(target)}`; break;
      default: action = `${name(target)} · Sem interação disponível`;
    }
  }

  return {
    action,
    status: [
      routes.map(route => `${name(route)} · ${route.alive ? `fera com ${route.hp} HP` : 'trilha livre'}`).join('     '),
      terms,
      `Bolsa · ${player.resources.token ?? 0} fichas     A receber · ${credit?.intensity ?? 0}     Caixa de Iara · ${guide.resources.token ?? 0}`,
    ],
  };
}
