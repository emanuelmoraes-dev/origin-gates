# EXP-A02 — Autoria semântica e estado narrativo

A **Narrative Engine 0.9.0** acrescenta esquemas de estado e referências autorais ligadas a um contexto. O acordo do Portal das Duas Margens agora guarda seu ciclo de vida na própria composição experimental. O jogo de produção continua carregando o Portal JSON.

## Diagnóstico e decisão

Na 0.8.0, `portalAgreementState` desempenhava três funções. Ligava o posto ao executor, inscrevia as reações e usava intensidade de 0 a 3 para representar o ciclo de vida. Era preciso seguir a chave textual `problem` entre montagem, comparação e assinatura. A condição para cobrar comparava a intensidade duas vezes para expressar igualdade.

Considerei guardar um enum na relação que inscreve a reação. Isso reduziria a mudança de contexto, mas o ciclo de vida continuaria pertencendo a um vínculo auxiliar. Também considerei selecionar um acordo pelo ID da definição, o que deixaria a referência ambígua quando a dupla assina nas duas margens. A solução usa o estado da composição, com duas formas explícitas de resolver sua instância. O comando procura os bindings concretos de posto e executor. A reação usa a composição criadora da relação inscrita.

O vínculo `portalAgreementLink` tem intensidade 1 e conserva as inscrições e a unicidade por posto e executor. `portalObstruction` conserva intensidade variável porque representa o bloqueio que cada problema impõe a uma passagem. A cobrança continua transferindo duas fichas do caixa do posto. O status `fulfilled` indica o crédito e a quantidade vem da transferência declarada.

| Intensidade na referência 0.7 e 0.8 | Estado na composição 0.9 | Significado |
|---:|---|---|
| 1 | `active` | Acordo assinado, aguardando resolução |
| 2 | `fulfilled` | Executor resolveu o problema e tem direito a receber |
| 0 | `cancelled` | Terceiro resolveu, sem crédito para o executor |
| 3 | `paid` | Transferência realizada e crédito consumido |

## Autoria na prática

Antes, o pagamento testava o mesmo `directedRelation` com `gte 2` e `lte 2`. A nova declaração lê o status do acordo localizado pelos participantes do comando.

```ts
const agreementAtDesk = matchingComposition(agreement, [desk.bind(target), executor.bind(actor)]);
const { status: statusAtDesk } = stateAt(agreementAtDesk, lifecycle);
// Na declaração de pagamento
when: [statusAtDesk.isEqual('fulfilled')]
```

Na reação, a mesma API de estado usa outra referência concreta. `problem` é o objeto `parameter('problem', 'composition')` que a receita anexa. O mesmo objeto aparece em `problem.bind(compositionOf(target))` quando a assinatura captura o problema. Durante a reação, `problem.captured()` produz a referência que o interpretador compara.

```ts
const { status } = stateAt(compositionOf(currentRelation), lifecycle);
const theAgreedProblem = problem.captured().isEqual(compositionOf(target));
// Na reação que reconhece a autoria
when: [theAgreedProblem, executor.captured().isEqual(actor), status.isEqual('active')],
operations: [status.set('fulfilled')]
```

Os parâmetros distinguidos pelo objeto de autoria resolvem para chaves e referências canônicas. O compilador verifica o proprietário quando monta os pares. O registro valida a propriedade referida na composição conhecida e a inscrição verifica se a reação está associada à composição que declarou o parâmetro. Os módulos do Portal usam `compositionConfig` para ligar as margens a personagens resolvidos pelo handle da passagem. [Acordos](../packages/origin-gates/src/content/portal/agreements.ts) · [Montagem](../packages/origin-gates/src/content/portal/index.ts).

Os callbacks de autoria de personagem, relação e composição fornecem escopos locais. Eventos particulares podem repetir o nome em pais distintos. Seus IDs incluem o caminho da declaração que os contém. O Portal conserva IDs publicados de eventos e reações para comparação e apresentação. O caminho autoral independe da procedência estrutural de uma instância. `compileDefinitions` converte as referências e entrega o lote congelado ao registro canônico. Os mesmos mecanismos aceitam JSON.

## Estado, validação e limites

Personagens, relações, composições e a partida aceitam esquemas de campos escalares. O esquema exige inicial válido, aceita números finitos com limites inclusivos, booleanos, strings e enums de strings. Uma consulta sem estado disponível devolve um snapshot vazio para uma instância válida. Uma regra com proprietário resolvido e campo inexistente produz erro. Consultas são destacadas e não disparam reações. `stateAt` oferece autocomplete e valida o tipo do valor. O registro e o executor validam dados recebidos de JSON ou de código JavaScript.

O registro verifica as referências quando conhece a definição do proprietário. Durante a execução, uma seleção de composição sem correspondência não satisfaz `stateEquals`. Uma seleção ambígua produz erro. Escritas exigem proprietário e campo válidos. Uma alteração rejeitada conserva o campo correspondente. Alterações anteriores podem permanecer, conforme a execução sequencial existente. O estado usa um caminho de escrita próprio e audita antes e depois em `state.<campo>`, com identidade do proprietário e a causa da operação. Os saldos usam as operações de transferência já validadas.

Esta versão usa seleção de composição por igualdade de bindings de personagens. Uma varredura do registro local atende ao experimento. Campos aninhados, referências persistidas em estado e inicialização parcial ficam para avaliações futuras. A API de autoria ainda usa IDs para tipos de fato e dados de domínios que já têm contrato próprio. [Contrato 0.9.0](../packages/narrative-engine/docs/ENGINE_CONTRACT.md#estado-narrativo-e-referências-autorais--090).

## Provas comportamentais

- Interdição e Avaria foram executadas com RNG controlado contra o Portal JSON e o lote da referência 0.8. A fixture recompila os corpos canônicos que o EXP-A01 demonstrou idênticos ao JSON, usando as formas de autoria da 0.8. Isso preserva as comparações anteriores sem copiar toda a narrativa.
- Os testes comparam decisões, resultados, fatos, posições, recursos, vínculos e bindings após cada ação. Incluem assinatura simultânea, resolução Leste antes de Oeste, intervenção de um terceiro, cobrança independente, tentativa duplicada e travessia sem acordo ou pagamento. A comparação projeta o status legado para o enum e equipara os vínculos `portalAgreementState` e `portalAgreementLink` por suas pontas, identidade de instância e procedência. Os traces novos identificam a composição do acordo e sua alteração de estado no encadeamento causal.
- Em ambos os cenários, drenar o caixa antes de cobrar preserva `fulfilled`. Depois de restaurar o caixa, uma tentativa de cobrança aninhada pelo RNG paga uma vez. O pedido externo registra recusa pelo novo predicado `stateEquals`, equivalente à recusa pela comparação numérica da referência.
- As provas independentes verificam estado de mundo, personagem e relação, igualdade numérica `eq`, inicialização isolada, snapshots congelados, rejeição de campos e valores inválidos, chaves iguais com proprietários distintos e escopos particulares determinísticos. A paridade com e sem auditoria é coberta nos dois caminhos do Portal. [Testes do Portal](../packages/origin-gates/tests/portal-state.test.ts) · [Contexto e autoria](../packages/narrative-engine/tests/contextual-authoring.test.ts) · [Estado narrativo](../packages/narrative-engine/tests/narrative-state.test.ts).

## Continuidade

- O caminho de escrita de estado poderá receber observadores de transição, valores derivados e emissão de fatos por transições.
- O despacho poderá ganhar inscrições filtradas pelo contexto dos fatos, reações que emitam fatos e uma fila causal com limites configuráveis por reação, orçamento global e diagnóstico de ciclos.
- Callbacks personalizados durante a execução serão avaliados separadamente. Relações e comportamentos atribuídos por papéis, além de vínculos com papéis independentemente de ocupantes, também ficam para outros experimentos.
- A unificação das definições de ataque e a travessia física com continuidade entre regiões ou dimensões têm escopo próprio.

## Leitura recomendada

1. Leia a declaração do estado, uma reação de mérito e a seleção no pagamento no mesmo módulo. [Acordos em TypeScript](../packages/origin-gates/src/content/portal/agreements.ts).
2. Compare o status enumerado com a intensidade e as condições antigas. [Portal JSON](../packages/origin-gates/src/data/portal.json).
3. Siga o vínculo de bloqueio e seus usos nas duas variantes. [Passagem](../packages/origin-gates/src/content/portal/passage.ts) · [Interdição](../packages/origin-gates/src/content/portal/interdiction.ts) · [Avaria](../packages/origin-gates/src/content/portal/breakdown.ts).

## Verificação final

| Verificação | Resultado |
|---|---|
| `npm test` | 395 testes na referência `8bab6cc`. 415 testes na candidata, em 32 arquivos. |
| `npm run typecheck` | Tipos da engine, das provas e do jogo aprovados. |
| `npm run build` | Build aprovado com o aviso de tamanho do JavaScript principal, de 369,67 kB com gzip. |
| `npm run test:consumer` | A API pública do tarball 0.9.0 compilou e executou uma seleção e alteração de estado com parâmetros. |
| `git diff --check` | Sem erros de whitespace. |

As provas estabelecem a equivalência dos percursos cobertos. A legibilidade do módulo de acordos e da API de autoria fica para a avaliação do criador.
