import type { CharacterView, NarrativeWorld } from '@echoweave/engine';
import { pointPrompt } from './directions';

const banks = [{ key: 'west', name: 'Oeste' }, { key: 'east', name: 'Leste' }];
export function portalPanel(world: NarrativeWorld, player: CharacterView, nearby: readonly CharacterView[], target?: CharacterView) {
  const gate = world.resolveReference('portal#gate').id;
  const payment = world.definitions.events.portalPay.outcomes[0].operations[0];
  const reward = payment.type === 'transfer' ? payment.legs[0].amount : 0;
  const agreementStatus = new Map([
    ['cancelled', 'encerrado sem crédito'],
    ['active', 'acordo em aberto'],
    ['fulfilled', `${reward} fichas a receber`],
    ['paid', 'pagamento recebido'],
  ]);
  const broken = world.query.compositions({ definitionId: 'portalBreakdown' }).length > 0;
  const blockers = world.query.relations({ definitionId: 'portalObstruction', targetId: gate });
  const sides = banks.map(({ key, name }) => {
    const desk = world.resolveReference(`${key}#desk`);
    const problem = world.query.character(desk.id)!.createdByCompositionId!;
    const blocked = blockers.some(row => row.sourceId === problem && row.intensity > 0);
    const [agreement] = world.query.compositions({ definitionId: 'portalAgreement', bindings: { desk: desk.id, executor: player.id } });
    const status = agreement?.state?.status;
    const description = (typeof status === 'string' ? agreementStatus.get(status) : undefined)
      ?? (blocked ? 'acordo disponível' : 'sem acordo');
    return { id: desk.id, name, blocked, agreement: description };
  });
  const count = sides.filter(side => side.blocked).length;
  const side = sides.find(item => item.id === target?.id);
  const event = target && world.query.interaction(player.id, target.id)?.eventId;
  const prompts: Record<string, string> = {
    portalCross: 'Tentar atravessar o portal',
    portalSign: `Aceitar o acordo de Nara · ${side?.name}`,
    portalPay: `Receber as fichas · ${side?.name}`,
    portalReview: `Consultar o posto · ${side?.name}`,
    portalExplain: 'Falar com Nara',
    portalClear: 'Enfrentar a fera',
    portalRepair: 'Entregar uma peça de liga para o reparo',
  };
  const reason = broken ? 'componente avariado' : 'ameaça presente';
  const resources = `Bolsa ${player.resources.token ?? 0}${broken ? ` · Liga ${player.resources.alloy ?? 0}` : ''}`;
  return {
    action: event ? `Espaço · ${prompts[event]}` : pointPrompt(player, nearby),
    status: [
      ...sides.map(item => `${item.name} · ${item.blocked ? reason : 'livre'} · ${item.agreement}`),
      `Portal · ${count ? `bloqueado (${count} ${count === 1 ? 'problema pendente' : 'problemas pendentes'})` : 'liberado'}     ${resources}`,
    ],
  };
}
