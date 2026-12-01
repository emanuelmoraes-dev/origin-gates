# EXP-A02 — Checkpoint

## Referência e investigação

- Revisão `8bab6cc`, v0.8.0, árvore limpa em `master`.
- `npm test` antes das alterações passou em 395 testes, em 29 arquivos.
- Consultados os contratos de registro, identidade, montagem, autoria, eventos, fatos, relações, recursos e auditoria, além dos relatórios e módulos do Portal.

## Desenho

- Estado declarativo plano, inicializado por instância e acessado por condições e operações canônicas específicas. O mundo pode declarar seu próprio esquema. As consultas entregam snapshots.
- O acordo possui um campo enumerado de status. Sua relação de vínculo inscreve as reações e conserva a restrição de unicidade. A cobrança resolve a composição por definição e bindings concretos de posto e executor. As reações usam a composição criadora da relação inscrita.
- Consideradas a intensidade como código, o estado numa relação e uma busca de composição por definição. A composição é o lugar do ciclo de vida. A busca exige critérios explícitos e recusa ambiguidades.
- A autoria terá parâmetros ligados à declaração, referências ao contexto, construtores que emitem dados e escopos locais por declaração. O Portal JSON continuará como fonte de produção.
- Próxima etapa. Exercitar declaração, consulta e mutação do estado pela API pública antes de refatorar os acordos.

## Prova vertical

- Sete testes focados passaram. A autoria compilou leituras, atribuições e incrementos. A execução verificou booleanos, enumerações, strings e números finitos, incluindo limites, isolamento, consulta destacada e auditoria.
- A prova separou uma atualização de estado de uma alteração de HP. Uma operação inválida preservou seu campo e os efeitos anteriores da mesma sequência, conforme o limite de atomicidade.
- Próxima etapa. Aplicar referências de parâmetros e escopos por declaração à composição do acordo e às duas variantes.

## Portal e contrafactuais

- As composições do acordo armazenam `active`, `fulfilled`, `cancelled` e `paid`. A relação conserva as inscrições e o vínculo e usa intensidade constante.
- A consulta da cobrança procura `portalAgreement` pelos bindings de posto e executor. A reação atua no dono estrutural da relação, com autoria comparada aos parâmetros capturados.
- Os 27 casos focados passaram, incluindo Portal JSON, referência 0.8 reconstruída do lote canônico equivalente, Portal 0.9, colisões de escopo, estado de relação e de mundo, transferência recusada e tentativa aninhada de pagamento.
- O `typecheck` encontrou que o marcador privado de categoria não preservava o tipo em `.d.ts`. Um símbolo de tipo preserva a categoria na fronteira pública. O `typecheck` passou após a correção.
- Próxima etapa. Executar a matriz final e documentar as diferenças de representação e os limites.

## Revisão final

- `npm test` passou com 415 testes em 32 arquivos. Passaram `npm run typecheck`, `npm run build`, `npm run test:consumer` e `git diff --check`.
- O consumidor instalado pelo tarball 0.9.0 executou autoria, bindings e atualização de estado com snapshots imutáveis. O build emitiu o aviso de tamanho do JavaScript principal.
- O Portal JSON, o adaptador de produção e o renderer continuam na referência. A API usa um único intérprete, e o estado de composição é exercitado na representação experimental.
- Entregues o [relatório do EXP-A02](EXP-A02.md) e o contrato incremental. Nenhum commit ou tag foi criado. A próxima etapa é avaliar a leitura e a navegação do módulo de acordos.
