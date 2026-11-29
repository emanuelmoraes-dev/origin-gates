# EXP-003 — Checkpoint

## Referência

- Revisão `370ccec`, candidata 0.6.0 validada, árvore limpa em `master`.
- `npm test` antes das alterações passou em 370 testes, em 25 arquivos.
- Consultados AGENTS, contrato 0.6.0, relatório do EXP-002, Salinas e os caminhos de montagem, resolução, admissão, operações e reações.

## Desenho

- Um responsável delega a contratação e o caixa a dois postos. Cada posto pertence à composição preexistente de um problema. Um acordo anônimo captura o responsável, o executor e a composição concreta do problema. A relação de estado, criada pelo acordo, é identificada univocamente por posto e executor.
- Avaliada a relação com o próprio acordo como ponta. O posto fixo já fornece o endereço exato para contratar, consultar e cobrar. Usar diretamente a composição do acordo na interação exigiria procurar essa composição por bindings a cada comando.
- O portal lê a soma dos bloqueios vivos no estado relacional. O término de um problema altera seu bloqueio independentemente de acordos. O recibo de uma transferência admitida baixa apenas o crédito do posto pagador.
- Em andamento a implementação de Interdição e provas focadas. Depois será avaliada a variante Avaria. A travessia será uma interação admitida ou recusada.

## Primeira implementação jogável

- Interdição montada no cenário 06, com Phaser usando as consultas públicas no painel. Dois postos independentes, duas ameaças, contratos opcionais e travessia validada pela engine.
- A compilação da engine passou. Os dois arquivos focados passaram em 11 testes, incluindo os seis casos novos de Interdição e os cinco testes de produção.
- A variante Avaria cabe no mesmo modelo. O sorteio ocorrerá na montagem. A entrega admitida emitirá o mesmo fato narrativo que a derrota na Interdição.

## Revisão concluída

- Avaria implementada no mesmo cenário. Um sorteio na montagem escolhe as duas composições de margem. Os dois técnicos recebem materiais por transferências validadas, com as mesmas regras de resolução, crédito e acesso.
- A candidata 0.7.0 passou em **381 testes, em 27 arquivos**. Passaram `npm run typecheck`, `npm run build`, `npm run test:consumer` e `git diff --check`. O build emitiu aviso de tamanho do JavaScript principal.
- HTTP 200 para página, módulos e JSON do portal em `http://127.0.0.1:5173/`. A automação do navegador não conseguiu se conectar ao serviço de controle, de modo que a verificação de canvas e teclado fica nos [percursos manuais](EXP-003.md#percursos-manuais).
- Implementação, verificações e documentação entregues. A árvore contém as mudanças da candidata. Nenhum commit ou tag foi criado.
