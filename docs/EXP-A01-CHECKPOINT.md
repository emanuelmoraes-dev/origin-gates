# EXP-A01 — Checkpoint

## Referência e investigação

- Revisão inicial `f28977b` em `master`, árvore limpa. A 0.7.0 é a referência validada manualmente pelo criador.
- `npm test` passou em 381 testes, em 27 arquivos, antes das alterações.
- Consultados AGENTS, os contratos de registro, composições, referências e operações, o relatório do EXP-003 e o carregamento JSON dos dois mundos possíveis do Portal.
- O registro aceita um lote com referências adiantadas e o valida antes de substituir o catálogo. A autoria pode montar esse lote sem participar da execução.

## Desenho

- Provar declarações TypeScript ligadas por referências tipadas, com uma conversão para o lote já aceito por `registerDefinitions`. A montagem conserva os símbolos locais canônicos.
- Identidades privadas derivadas de escopo explícito e nome local. A prova do Portal poderá conservar IDs existentes.
- Considerados objetos `satisfies` com listas manuais e uma DSL extensa. A primeira opção mantém a montagem do grafo manual. A segunda repete contratos que a engine já valida.
- Próxima etapa. Montar uma pequena composição com reação inline e exercitá-la pela API pública antes de escrever a alternativa completa do Portal.

## Primeira prova funcional

- A prova vertical passou pela API pública. Uma composição capturou um parâmetro, referenciou um personagem local e instalou uma relação com reação inline. O evento do personagem emitiu um fato e a reação alterou as duas intensidades esperadas, com registro no trace.
- O consumidor informou apenas a composição de entrada. O coletor incluiu as declarações diretamente referenciadas. O parâmetro e o personagem local viraram referências canônicas distintas.
- A prova ainda exigia `.id` dentro da operação da reação. Para o Portal, referências de definição também serão aceitas nos campos de comparação e nas operações de relação e montagem que conectam os módulos.

## Expansão

- As duas variantes e os acordos usam módulos de autoria. Passagem, acordos, margens e variantes têm responsabilidades separadas. O ponto de entrada combina o jogador do JSON existente com as três raízes autorais.
- Os 14 testes focados passaram. As 25 definições do Portal mantêm IDs e conteúdo. A equivalência cobre decisões, estados por etapa, painel e auditoria nas duas variantes.
- A versão do pacote da engine passou para 0.8.0. O jogo conserva a versão 0.7.0 e o carregamento JSON, com a dependência atualizada para a candidata.
- Próxima etapa. Conferir a suíte completa, os tipos, o build e a API de autoria instalada pelo tarball.

## Revisão final

- `npm test` passou em 395 testes, em 29 arquivos. `npm run typecheck`, `npm run build`, `npm run test:consumer` e `git diff --check` passaram.
- O consumidor independente exerceu composição, evento e dependências autorais a partir do export público da engine instalada. O Vite emitiu o aviso de tamanho do bundle principal.
- O Portal em TypeScript cobre os dois caminhos de resolução e os acordos. `portal.json`, `scenarios.json` e o adaptador de produção permanecem como na referência. O interpretador é o mesmo.
- Documentação entregue em [EXP-A01.md](EXP-A01.md) e no contrato 0.8.0. A próxima etapa é a avaliação do criador. Nenhum commit ou tag foi criado.
