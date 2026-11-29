# EXP-002 — Checkpoint operacional

Referência inicial: v0.5.0, revisão `8d4b5f8` em `master`, árvore de trabalho limpa. Candidata solicitada: v0.6.0.

## Abertura

- Objetivo: quinto cenário com duas situações preexistentes, aceitação que vincula uma identidade concreta e reconhecimento condicionado ao cumprimento pelo executor.
- Decisões: preservar os quatro cenários e verificar primeiro a experiência nova. Avaliar a migração de Lealdades rivais depois da demonstração jogável.
- Concluído: leitura do pedido e verificação do Git. Implementação ainda não iniciada.
- Verificações: bateria inicial solicitada, resultado pendente.
- Próximo passo: examinar contratos, composições, despacho de fatos e legado, registrar o desenho e implementar a menor extensão comprovável.

## Investigação concluída

- `npm test` na revisão inicial: **348/348**, 22 arquivos. Foram examinados os contratos históricos e as fontes de montagem, despacho, consultas, missões e apresentação.
- Cenário escolhido: **05 — Passagem das Salinas**. Iara e duas feras da mesma definição existem desde a montagem. A oferta lista ameaças vivas ligadas a Iara. A aceitação sorteia entre IDs elegíveis e cria uma composição sem personagens novos. Um compromisso por dupla guia/executor nessa visita.
- Contrato acordado: operação exclusiva `instantiateComposition` em um resultado de evento; parâmetros vinculados a `actor`, `target` ou uma escolha entre destinos de relação; consultas puras `candidates` e `compositions`. A relação criada pelo compromisso pode comparar `actor`/`target` a um `{binding}` capturado por sua composição. O despacho continua sendo o das relações.
- Cumprimento: somente a derrota da fera vinculada pelo executor encerra o dever com crédito. Um terceiro pode liberar a passagem e encerrar o dever sem mérito para o executor. O crédito reconhecido será pago depois, com transferência efetiva de três fichas. A segunda natureza de compromisso será testada com contribuição material.
- Em andamento: montador e consultas na engine, referências de reação, conteúdo e painel do cenário, provas pela API pública. A avaliação final de migração está reservada para depois da jogabilidade. Ainda não foi executada verificação da candidata.

## Primeira implementação jogável

- No disco: cenário `salinas` no seletor, painel e controles, definições `salinas.json`, montagem inicial `saltPass` e composição `patrolAgreement` criada durante a aceitação. A implementação reutiliza o despacho de fatos, o montador canônico e a transferência material do cais.
- A primeira compilação da engine 0.6.0 passou. A prova material independente de Phaser passou em 4/4 casos no arquivo `bound-reactions.test.ts`. As provas da passagem estão em `packages/origin-gates/tests/salinas.test.ts`.
- Revisão em andamento: o comando de saque passou a exigir dever encerrado além de crédito. Estamos verificando se callbacks de RNG que alteram o mundo podem invalidar uma escolha ou provocar pagamento duplicado antes da confirmação.
- Próximo passo: consolidar as provas de produção e da seleção, avaliar o legado à luz do cenário funcionando, executar toda a matriz de verificações e escrever o relatório. A validação visual permanece pendente.

## Revisão da candidata

- Passaram os primeiros 9 casos de `salinas.test.ts`, os 8 casos focados de `selected-compositions.test.ts` e os 4 casos de `bound-reactions.test.ts`. Essas execuções antecedem o endurecimento final das condições após callback de RNG.
- A revisão encontrou uma janela entre validar o crédito e pagar: um consumidor poderia usar seu RNG para receber o mesmo crédito dentro de outro comando. A engine agora revalida as condições depois de cada amostra. Foi adicionado um teste para demonstrar um único saque nesse caso. A descoberta também confirma a lista elegível após o callback.
- Migração C avaliada após a prova jogável. O cenário 02 precisa criar um alvo a cada aceitação, conserva missões simultâneas e repetíveis com IDs próprios, aceita morte sem fato pelo polling e remunera por faixas após alterar duas reputações. A composição do cenário 05 vincula alvos existentes e atribui autoria. Traduzir o legado preservando esses contratos exigiria trabalho adicional em spawn, projeção pública e critérios de conclusão. Decisão: manter o processamento legado somente nos cenários que habilitam missões.
- Próxima etapa: verificações gerais, conferência do servidor e documentação final.

## Fechamento — candidata 0.6.0

- A primeira execução integral da candidata detectou uma regressão de observabilidade. Reavaliar a admissão após todo sorteio fazia um ataque comum registrar cinco leituras de HP onde o teste legado exigia três. A correção restringiu a revalidação às operações exclusivas de montagem e transferência. O teste original foi preservado. O novo teste de pagamento reentrante também passou.
- A suíte final passou em **370/370 testes, 25 arquivos**, sobre a referência de 348. Passaram também `npm run typecheck`, `npm run build`, `npm run test:consumer` e `git diff --check`. O build sinalizou o tamanho do JavaScript principal (364,92 kB com gzip). O consumidor independente exerceu a engine 0.6.0 instalada do tarball.
- Verificação local em `http://127.0.0.1:5173/` com HTTP 200 para a página, o ponto de entrada, o módulo do painel e os dados das Salinas. A composição do texto e o estado do painel foram testados pela API. O teclado e o layout no canvas aguardam validação humana.
- Entregues o quinto cenário, a prova programática de contribuição material, os testes de regressão, o contrato técnico e o [relatório com três percursos](EXP-002.md). A decisão sobre o cenário 02 está registrada no relatório. A árvore contém as mudanças da candidata, sem criação de commit ou tag.
- Implementação e revisão técnica concluídas. A próxima etapa é o criador jogar o primeiro percurso e verificar se o alvo combinado, o crédito e o recebimento ficam claros.
