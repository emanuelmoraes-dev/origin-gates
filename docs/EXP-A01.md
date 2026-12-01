# EXP-A01 — Modularidade e legibilidade da autoria narrativa

A candidata **0.8.0 da Narrative Engine** acrescenta uma camada opcional de autoria TypeScript. A prova cobre toda a montagem do Portal das Duas Margens, com **Interdição**, **Avaria** e os acordos de Nara. O jogo continua carregando o JSON da 0.7.0 enquanto o criador avalia a nova sintaxe.

## O problema de autoria

Para seguir um bloqueio no JSON, é preciso encontrar a relação `portalObstruction`, seguir o ID de `portalUnblock` até a reação, procurar os usos do mesmo ID nos eventos e localizar a montagem das margens em `scenarios.json`. O formato é adequado ao registro. A dificuldade aparece ao navegar entre declarações e reconhecer quais fazem parte da mesma responsabilidade.

Considerei agrupar objetos tipados com `satisfies` e exportar lotes manuais por módulo. Isso reduziria o volume de cada arquivo, mas o autor ainda teria que enumerar cada dependência e acompanhar IDs textuais nos pontos de ligação. Também considerei uma DSL para escrever condições e operações. Essa opção aumentaria o vocabulário de autoria sem resolver o problema principal. Escolhi conservar o corpo das regras e permitir que seus vínculos usem declarações importáveis ou inline.

## O que foi acrescentado

- `createAuthoringModule(caminho)` cria declarações de personagem, evento, reação, relação e composição. Uma declaração pode referenciar outra diretamente, com verificação de categoria. Um evento particular pode ficar dentro de `interactions` e uma reação particular dentro da relação que a inscreve.
- `compileDefinitions([raízes])` inclui as dependências alcançáveis uma vez por declaração e converte as referências autorais em IDs. O lote contém somente dados canônicos congelados.
- Dentro de uma composição, `scope.parameter`, `scope.character` e `scope.self` oferecem símbolos da receita. `scope.relation` liga esses símbolos e aceita referências externas explícitas. A engine continua preparando, validando e confirmando a montagem.

A camada usa o registro, os bindings, as condições, as operações, o despacho de fatos, as consultas e a auditoria existentes. As receitas síncronas produzem dados quando a declaração é criada. O jogo usa o mesmo interpretador para os dois formatos.

## O mesmo bloqueio nos dois formatos

No JSON, o fragmento da composição associa a relação por ID. A regra vem da lista de reações.

```json
{
  "definitionId": "portalObstruction",
  "source": "self",
  "target": { "parameter": "gate" },
  "intensity": 1
}
```

Na versão TypeScript, a relação compartilhada é uma importação navegável. A ponta `gate` vem do parâmetro declarado na própria receita.

```ts
import { obstruction } from './passage';

const gate = scope.parameter('gate', 'character');
scope.relation({ definition: obstruction, source: scope.self, target: gate, intensity: 1 });
```

O trecho que declara o bloqueio pode manter a reação `portalUnblock` junto dele. O `self` do callback da relação referencia sua **definição** para a operação `adjustRelation`. O `scope.self` da receita referencia a futura **instância da composição**. As duas margens importam a mesma declaração `obstruction`, e a travessia consulta a intensidade dessa relação comum. [Passagem e reação inline](../packages/origin-gates/src/content/portal/passage.ts) · [Montagem das margens](../packages/origin-gates/src/content/portal/bank.ts).

## Escopo e identidade

| Conceito | Exemplo e efeito |
|---|---|
| Escopo de autoria | `portal/passage` organiza a fonte. Imports e escopo léxico decidem quais declarações o módulo compartilha. |
| Símbolo da receita | O `gate` retornado por `scope.parameter` vira `{ parameter: 'gate' }`. Uma receita rejeita tokens provenientes de outra. |
| ID de definição | `portalObstruction` é um ID explícito preservado na comparação. Um nome local como `unblock` pode gerar `portal/passage/reactions/unblock` sem depender da ordem de construção. |
| ID de instância | Cada margem instanciada recebe IDs concretos próprios. O snapshot conserva bindings e procedência estrutural da montagem. |

O compilador descarta repetições da mesma referência e recusa duas declarações distintas com a mesma categoria e ID. Um ID local muda se o autor mover ou renomear seu escopo. Use um ID explícito quando a identidade já fizer parte de um contrato de dados, interface ou diagnóstico. IDs privados continuam visíveis no registro para inspeção.

## Interoperabilidade e limites

O ponto de entrada reutiliza a definição do jogador de `data/objects/player.json`. Ela é registrada junto ao lote produzido em TypeScript. Nos campos que aceitam referências diretas, o consumidor também pode indicar por string um ID fornecido em JSON. O registro valida a disponibilidade e as categorias. O coletor inclui dependências referenciadas por objeto e deixa ao consumidor a composição dos lotes externos.

As referências tipadas ajudam a navegar até a definição e impedem trocas entre categorias como evento e reação. O registro continua validando combinações de pontas de relações e o montador resolve IDs, aliases, papéis e bindings concretos. Fatos e chaves do contexto de reação continuam declarados pelos contratos existentes. A receita oferece personagens, parâmetros e relações. Facções, papéis e ofertas legadas podem ser fornecidos como dados canônicos. Os diagnósticos autorais indicam o escopo e o ID e os diagnósticos do registro conservam a informação canônica.

Uma segunda aplicação poderá mostrar onde vale acrescentar referências diretas, por exemplo ao declarar papéis. Se o criador aprovar a autoria TypeScript após a leitura comparada, uma migração posterior pode selecionar uma única fonte de produção para o Portal.

## Evidências de equivalência

- As **25 definições** do Portal preservam IDs e corpos. A comparação por ID preserva a ordem interna de interações, reações, condições, membros e operações.
- Nas duas variantes, os testes com RNG controlado comparam montagem, posições, recursos, relações, bindings, respostas dos comandos e painel a cada etapa. Os percursos incluem acordos simultâneos, resolução Leste antes de Oeste, autoria por terceiro, cobrança independente, tentativa repetida, entrega efetiva de liga e travessia antes de qualquer pagamento ou sem acordo.
- Os traces coincidem após retirar o prefixo próprio de cada mundo e restringir o registro inicial de catálogo aos IDs do cenário. O jogo de produção carrega também os outros cinco cenários. Com auditoria desligada, as mesmas ações produzem os mesmos snapshots e respostas.
- A prova de integridade verifica nomes locais independentes, reutilização e colisão de definições, categorias incompatíveis, referências externas, rejeição de callbacks como condição, imutabilidade, preparação sem publicação em caso de falha e múltiplas montagens isoladas. [Equivalência do Portal](../packages/origin-gates/tests/portal-authoring.test.ts) · [Integridade da autoria](../packages/echoweave/tests/authoring.test.ts).

## Roteiro de leitura

1. Veja as três raízes do cenário, a escolha da variante e a montagem das duas margens. [Entrada do Portal TypeScript](../packages/origin-gates/src/content/portal/index.ts).
2. Siga `obstruction` até a reação inline e a condição que admite a travessia. Compare com os IDs e a montagem da referência JSON em uso à época. [Passagem](../packages/origin-gates/src/content/portal/passage.ts) · [JSON do Portal](../packages/origin-gates/tests/fixtures/portal.json) · [Configuração histórica do Portal](../packages/origin-gates/tests/fixtures/portal-scenario.json).
3. Compare os caminhos de resolução e a reutilização do mesmo acordo. [Interdição](../packages/origin-gates/src/content/portal/interdiction.ts) · [Avaria](../packages/origin-gates/src/content/portal/breakdown.ts) · [Acordos](../packages/origin-gates/src/content/portal/agreements.ts).

## Verificação final

| Verificação | Resultado |
|---|---|
| Referência 0.7.0, revisão `f28977b` | 381 testes em 27 arquivos |
| `npm test` | 395 testes em 29 arquivos |
| `npm run typecheck` | Tipos da engine, das provas e do jogo aprovados |
| `npm run build` | Build aprovado com o aviso de tamanho do JavaScript principal, 367,59 kB com gzip |
| `npm run test:consumer` | Consumidor ESM instalou o tarball 0.8.0, compilou suas declarações e executou uma interação construída pela API de autoria |
| `git diff --check` | Sem erros de whitespace |

A comparação é automatizada pela API pública. A aprovação da experiência de autoria depende da leitura do criador.
