# EchoWeave 0.9.1 — Entrega

Esta consolidação parte da revisão `d5c3a0e` da Narrative Engine 0.9.0 e da autoria aprovada no EXP-A02. **EchoWeave** é a engine. **Origin Gates** é o jogo construído sobre ela.

| Workspace | Pacote |
|---|---|
| `packages/echoweave` | `@echoweave/engine` 0.9.1 |
| `packages/origin-gates` | `@origin-gates/game` 0.7.0, com dependência da EchoWeave 0.9.1 |

O diretório e o nome npm foram atualizados nos workspaces, no lockfile, nos imports, na configuração Vite, nos scripts de desenvolvimento e distribuição, nos testes de fronteira e nos exemplos. A instalação offline confirmou o link do workspace. O tarball é distribuído localmente e os contratos das funções públicas foram preservados. As ocorrências do nome e diretório anteriores são históricas no contrato, nos relatórios e nos arquivos locais de `diffs/`. Os links históricos da documentação apontam para os caminhos atuais.

## Portal de produção

O adaptador compila as declarações do Portal TypeScript e as registra no catálogo comum junto às demais definições. O seletor usa o mesmo carregador de mundo para os seis cenários. O preparo do Portal escolhe sua variante, configura os recursos do jogador e fornece a montagem das duas margens. O painel usa `world.query.compositions` com os bindings de posto e executor e lê `state.status` na composição devolvida.

O JSON anterior e sua configuração de montagem foram preservados em `tests/fixtures`. A referência de autoria 0.8 recompila os mesmos corpos na fixture. Os testes conservam a comparação histórica de dados e traces e confrontam ambos os caminhos com o Portal servido pelo adaptador real. As provas de produção também verificam os textos de acordo aberto, crédito, cancelamento e pagamento no painel. [Adaptador](../packages/origin-gates/src/content/originGates.ts) · [Painel](../packages/origin-gates/src/render/portal.ts) · [Referência JSON](../packages/origin-gates/tests/fixtures/portal.json).

## Primeira leitura

Comece pela apresentação da EchoWeave e siga o tutorial. Depois leia as seções de fatos, relações e composições do manual. O contrato mantém as garantias e as propostas reservadas. As instruções para alterações futuras da API e dos exemplos estão no AGENTS. [README](../packages/echoweave/README.md) · [Quick Start](../packages/echoweave/docs/QUICK_START.md) · [Manual](../packages/echoweave/docs/ENGINE_GUIDE.md) · [Contrato](../packages/echoweave/docs/ENGINE_CONTRACT.md) · [AGENTS](../AGENTS.md).

Execute `npm run example:quick-start --workspace=@echoweave/engine` na raiz. Para outro projeto, gere o tarball com `npm run build --workspace=@echoweave/engine` e `npm pack --workspace=@echoweave/engine --pack-destination .`. Instale o arquivo local `echoweave-engine-0.9.1.tgz` no consumidor ESM e importe de `@echoweave/engine`. [Passos de instalação](../packages/echoweave/README.md#consumir-em-outro-projeto).

## Conferência manual do Portal

Execute `npm run dev` na raiz e selecione **06 — Portal das Duas Margens**. Use **R** para sortear outra partida até obter a segunda variante. Do ponto inicial, **↑** aponta para o portal, **←** para o posto Oeste, **→** para o Leste e **Espaço** interage. Para chegar aos obstáculos, desça ao corredor, vire à esquerda ou à direita e aponte para baixo.

1. **Interdição.** Tente atravessar com as feras vivas. Assine nos dois postos, derrote primeiro a fera de Leste com dois acertos e confira o crédito em Leste e o acordo aberto em Oeste. Derrote Oeste e tente atravessar com a bolsa vazia. Saque em Leste duas vezes e confira que o segundo contato só consulta. Receba Oeste e verifique quatro fichas no total.
2. **Avaria.** Resolva os dois problemas sem assinar. Entregue uma peça a cada técnico e confirme que uma segunda tentativa no mesmo técnico conserva a peça restante. A passagem deve ser autorizada com a bolsa de fichas vazia e sem acordos. Em outra partida, assine antes de reparar para conferir que a peça entregue gera o crédito no posto correspondente.

A travessia autorizada continua sendo uma decisão narrativa de acesso. As provas de teclado e canvas ficam no roteiro manual.

## Verificações

| Comando | Resultado |
|---|---|
| `npm test` | 415 testes em 32 arquivos na referência e na entrega. |
| `npm run typecheck` | Tipagem da EchoWeave, do jogo, dos testes e da raiz aprovada. |
| `npm run build` | Build aprovado. O Vite emitiu aviso de tamanho do JavaScript principal, com 372,48 kB em gzip. |
| `npm run test:consumer` | Instalação offline, compilação e execução no consumidor independente a partir de `echoweave-engine-0.9.1.tgz`. |
| `npm run example:quick-start --workspace=@echoweave/engine` | A entrega emitiu o fato, a reação marcou a estação como pronta e o segundo comando foi recusado por falta de material. A mesma saída foi conferida com o tarball instalado. |
| `git diff --check` | Sem erros de espaços ou marcadores de conflito. |
