# Origin Gates — consumidor da engine

Este workspace contém conteúdo, adaptação e apresentação do jogo. Consome a EchoWeave pelo pacote público `@echoweave/engine` 0.11.0, resolvido pelo npm workspace. [Documentação da EchoWeave](../echoweave/README.md).

Na raiz, `npm run dev` mantém a compilação da engine e o Vite ativos. `npm run build --workspace=@origin-gates/game` e `npm test --workspace=@origin-gates/game` também constroem a dependência primeiro.

## Jogar

WASD ou setas movem um tile por pressionamento. A direção aponta para um alvo adjacente e Espaço interage. Com vários vizinhos, os cenários 04 a 08 aguardam a escolha de um alvo. R reinicia. Clique na área do jogo caso o foco esteja em outro controle.

- **01 — Campo de treinamento:** aproxime-se do Guardião. Há 50% de acerto e 50% de esquiva; acertos causam 10 HP. Vermelho/branco são feedback temporário. Mortos desaparecem e deixam de bloquear o tile.
- **02 — Lealdades rivais:** aceite uma missão de um representante, elimine o alvo e volte ao contratante para entregar. Há uma missão pendente por representante, missões simultâneas e repetição com novos alvos. Reputações começam em 50; entregar soma 20 ao contratante e subtrai 15 ao adversário, entre 0–100. Abaixo de 20, novas missões são recusadas. Bônus de dano usa a reputação posterior à entrega e acumula até 50.
- **03 — Reatividade social:** ataque a vítima. Acerto e esquiva admitidos produzem `attackAttempted`. A fica hostil ao agressor; B–E permanecem neutros conforme intensidade, ausência, distância ou direção do vínculo. Limiar 70 e alcance Manhattan 3, inclusivos, continuam nos dados. Não há perseguição ou contra-ataque.
- **04 — Cais da Estiva.** Você chega com seis fichas e uma corda. Do ponto inicial, aponte → para Tranca, ↓ para Lia ou ← para Dora. Veja a ação ao pé do mapa e confirme com Espaço. Quando há vários vizinhos, o cais espera sua escolha. Lia pode rever o preço, Nilo pode ficar hostil e a balsa reconhece cordas efetivamente entregues. [Percursos e contrafactuais](../../docs/EXP-001.md).
- **05 — Passagem das Salinas.** Aponte ↓ para Iara, ← para Poente ou → para Nascente. Espaço aceita o serviço indicado, enfrenta a fera ou recebe o pagamento, conforme o vizinho e o estado do acordo. Você pode liberar os dois caminhos antes de falar com Iara. [Três percursos para validação](../../docs/EXP-002.md).
- **06 — Portal das Duas Margens.** Aponte ↑ para o portal, ← para o posto Oeste ou → para o Leste. Saia pelo corredor ao sul para chegar aos obstáculos. A partida sorteia duas ameaças ou dois reparos. Resolver os dois problemas libera o portal. [Percursos para as duas situações](../../docs/EXP-003.md).
- **07 — A Cidade Esquecida.** Fale com Ina, teste o Arquivo ou tome a balsa para o Esteiro de Vidro. Abra o Caderno de viagem acima do mapa para rever o que descobriu. Por padrão, R sorteia a maré de novo. Use `?exp004=nevoa` ou `?exp004=vazante` na URL e selecione o cenário 07 para reproduzir a condição. [Percursos e pistas](../../docs/EXP-004.md#jogar).
- **08 — A Expedição ao Fragmento.** O Farol se apagou. Explore Véspera e a Fenda de Sal, observe os avisos de ataque e decida como se preparar. T aguarda e Q chama Sena durante o confronto. Use `?exp005=vazante` ou `?exp005=ressaca` na URL para reproduzir uma circunstância. [Como jogar sem spoilers](../../docs/EXP-005.md#jogar-sem-spoilers).

## Editar o conteúdo

`src/data/scenarios.json` configura o jogador e as composições dos cinco primeiros cenários. `src/data/compositions.json` declara membros, referências locais, relações iniciais e ofertas. As posições das composições são locais e somadas à origem do cenário. O jogador é um binding externo nas reputações do cenário 02.

Os JSONs de objetos, eventos, missões, relações, facções e reações conservam as regras anteriores. O mapa fixo continua em `src/content/map.ts`. `src/content/originGates.ts` não monta tabelas simbólicas; essa resolução é responsabilidade da engine.

Em `src/data/quay.json` ficam os preços, as condições de observação e as regras próprias do cais. As quantidades iniciais vêm das instâncias declaradas em `scenarios.json` e `compositions.json`.

Em `src/data/salinas.json` ficam as regras e a definição do acordo. A montagem `saltPass` de `compositions.json` declara quais ameaças afetam a guia. Outra fera ligada por `routeRisk` entra na descoberta sem que a seleção precise saber seu nome.

O cenário 06 usa `src/content/portal/` para autorar as regras, sortear a variante e montar as margens. O painel consulta o status da composição de compromisso por posto e executor. A configuração e as regras JSON anteriores ficam nas fixtures de regressão. [Validação manual do Portal](../../docs/ECHOWEAVE-0.9.1.md#conferência-manual-do-portal).

O cenário 07 usa `src/content/forgotten-city/` para os mapas, as fontes de conhecimento e as relações que reagem às instalações de lentes e às travessias. A montagem cria a Cidade do Véu uma vez e liga suas entradas às instâncias do esteiro. [Decisões do EXP-004](../../docs/EXP-004.md#arquitetura).

O cenário 08 usa `src/content/expedition/` para mapas, opções de preparação, autoria de ações e ordem dos turnos. O controlador de turnos solicita ações pelos contratos públicos. [Decisões do EXP-005](../../docs/EXP-005.md#arquitetura).

## Diagnósticos

Em desenvolvimento, **Abrir inspetor** mantém lista/árvore causal, filtros, seleção, JSON de instâncias, retenção, exportação e limpeza. Trocar cenário ou reiniciar troca o mundo e desmonta a assinatura anterior. Exportar solicita download do histórico completo retido e snapshots, sem filtros. Em produção, painel e coleta permanecem desativados por padrão.

O renderer usa `world.query`, `mapFor`, `move`, `interact` e `react`. O painel usa `audit`, `inspect` e `diagnostics`. A sobreposição visual conhecida de legendas na região JSON do inspetor permanece registrada.
