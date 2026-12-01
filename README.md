# Origin Gates — Narrative Engine 0.9.0 candidata

**EXP-A02 · Autoria semântica e estado narrativo.** A composição experimental do acordo guarda seu ciclo de vida. O TypeScript liga condições e operações a parâmetros e contextos explícitos. [Relatório e roteiro de leitura](docs/EXP-A02.md).

**EXP-A01 · Autoria narrativa em TypeScript.** A engine oferece autoria opcional com referências diretas, definições inline e símbolos locais. A prova reorganiza o Portal das Duas Margens por responsabilidade e mantém o JSON como fonte do jogo. [Relatório e roteiro de leitura](docs/EXP-A01.md).

**EXP-003 · O Portal das Duas Margens.** Em **06 — Portal das Duas Margens**, resolver as duas situações abre a passagem. Nara oferece um acordo por margem, com autoria e pagamento independentes. [Relatório e percursos de jogo](docs/EXP-003.md).

**EXP-002 · O mundo antes da missão.** Em **05 — Passagem das Salinas**, duas feras já ameaçam a caravana. Você pode liberar as trilhas por conta própria ou aceitar uma escolta com Iara. O acordo identifica uma fera específica e quem se comprometeu a derrotá-la. [Percursos e resultados do EXP-002](docs/EXP-002.md).

**EXP-001 · O mundo que se lembra de você.** Em **04 — Cais da Estiva**, você pode enfrentar o cobrador, comprar cordas e ajudar uma balsa comunitária. Lia, Nilo e a balsa atribuem consequências diferentes às suas escolhas. [Percursos de teste e resultados do experimento](docs/EXP-001.md).

Monorepositório npm com dois workspaces. Requer Node.js 22.12+ e npm compatível com workspaces.

```text
packages/
  narrative-engine/    @origin-gates/narrative-engine
    src/               engine, espaço 2D, composições e consultas
    tests/             unidades internas e provas da API pública
    examples/          consumidores do pacote
    docs/ENGINE_CONTRACT.md
  origin-gates/        @origin-gates/game
    src/data/          JSONs do jogo e composições de produção
    src/content/       carregamento pela API pública
    src/render/        Phaser
    src/dev/           painel e consultas diagnósticas de apresentação
    tests/             regressão dos cenários reais, equivalência e diagnósticos
tests/                 proteção da fronteira entre pacotes
scripts/               desenvolvimento e prova de consumo do tarball
```

A dependência é `Origin Gates → @origin-gates/narrative-engine`. O pacote de engine exporta somente `.`, com JavaScript ESM e declarações TypeScript de `dist`. O jogo não importa seus internos, nem por tipos ou aliases. A engine não depende de Phaser, DOM ou conteúdo do jogo.

## Executar na raiz

```sh
npm install
npm run dev
```

O comando compila a engine, inicia seu `tsc --watch` e o Vite do jogo. Alterações na engine recompilam seus artefatos públicos; o Vite observa o pacote compilado sem alias para `src`. Use o endereço exibido pelo Vite, normalmente http://localhost:5173/; se a porta estiver ocupada, será escolhida outra. Ctrl+C encerra os dois processos.

WASD/setas movem e apontam para um vizinho. Espaço confirma a interação e R reinicia o cenário atual. O seletor oferece seis cenários. [Controles e regras do jogo](packages/origin-gates/README.md).

## Verificações

```sh
npm test
npm run typecheck
npm run build
npm run test:consumer
```

O build respeita a ordem engine → jogo. `test:consumer` cria um tarball local com `npm pack`, instala-o offline em um diretório temporário fora do workspace, compila um consumidor TypeScript contra suas declarações e executa o JavaScript em Node. Não publica nada no npm e remove somente seu diretório temporário.

Comandos independentes por workspace:

```sh
npm run build --workspace=@origin-gates/narrative-engine
npm test --workspace=@origin-gates/narrative-engine
npm run build --workspace=@origin-gates/game
npm test --workspace=@origin-gates/game
```

Os comandos do jogo constroem primeiro a dependência pública. Para conferir os tipos isoladamente, execute `npm run build:engine` e então `npm run typecheck --workspace=<nome>`.

## Conteúdo, API e diagnósticos

- [Contrato técnico da engine](packages/narrative-engine/docs/ENGINE_CONTRACT.md#estado-narrativo-e-referências-autorais--090).
- [Exemplo completo de consumidor](scripts/consumer/index.ts), compilado e executado pela prova do tarball.
- [Exemplo de composições](packages/narrative-engine/examples/compositions.ts).
- [Cenários](packages/origin-gates/src/data/scenarios.json): jogador, missões habilitadas e instanciações das composições.
- [Composições de produção](packages/origin-gates/src/data/compositions.json): personagens, facções, relações e ofertas locais.
- [Regras do Cais da Estiva](packages/origin-gates/src/data/quay.json).
- [Ofertas, acordo, reconhecimento e pagamento nas Salinas](packages/origin-gates/src/data/salinas.json).
- [Bloqueios, acordos e travessia no Portal das Duas Margens](packages/origin-gates/src/data/portal.json).
- [Prova de autoria TypeScript do Portal](packages/origin-gates/src/content/portal/index.ts), carregada pelos testes de equivalência.
- [Adaptador](packages/origin-gates/src/content/originGates.ts): organiza os JSONs, registra definições, cria o mundo e chama `instantiateComposition`.
- [Renderer](packages/origin-gates/src/render/OriginScene.ts): usa consultas narrativas destacadas e IDs para os elementos visuais.
- [Painel](packages/origin-gates/src/dev/AuditPanel.ts): usa somente auditoria, inspeção e exportação públicas. Continua exclusivo de desenvolvimento; a coleta permanece desligada em produção.

Consultas narrativas não dependem da auditoria. O painel preserva filtros, árvore causal, retenção, exportação, limpeza e troca de mundo. A sobreposição visual conhecida de legendas na região JSON permanece fora do escopo.

## Cobertura e limites

A reorganização preserva os 302 testes anteriores. As unidades que antes usavam o adaptador interno agora usam as fixtures literais TypeScript já existentes, sem carregar JSONs de produção; elas continuam dentro do pacote da engine e mantêm suas asserções. Os testes de produção e de apresentação ficam no jogo e usam exclusivamente a API pública.

| Local | Testes atuais |
|---|---:|
| Engine, incluindo autoria, contexto e estado narrativo | 338 |
| Jogo, incluindo equivalência semântica no Portal | 67 |
| Fronteira arquitetural na raiz | 10 |
| Total | 415 |

A equivalência dos três primeiros cenários compara identidades correspondentes, vínculos e propriedades. No cais, nas Salinas e no portal, os testes repetem o mesmo percurso com a auditoria ligada e desligada e comparam o estado final. A partida vive em memória e reinicia ao trocar de cenário.
