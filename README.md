# Origin Gates e EchoWeave

**EchoWeave 0.11.0** é a engine narrativa declarativa deste repositório. **Origin Gates** é o jogo que a usa. A versão 0.11.0 acrescenta acesso ao terreno por capacidade, mudanças de estado com custo e fatos por dano efetivo. [README da EchoWeave](packages/echoweave/README.md) · [Quick Start](packages/echoweave/docs/QUICK_START.md) · [Manual](packages/echoweave/docs/ENGINE_GUIDE.md).

**EXP-005 · A Expedição ao Fragmento.** Em **08 — A Expedição ao Fragmento**, procure a fonte de um sinal perdido em Véspera e decida como se preparar para a Fenda de Sal. [Como jogar sem spoilers](docs/EXP-005.md#jogar-sem-spoilers).

**EXP-004 · A Cidade Esquecida.** Em **07 — A Cidade Esquecida**, explore a Vigília, o Esteiro de Vidro e a Cidade do Véu. Decida onde instalar uma lente, descubra a escada de maré e volte com o ritmo que destranca o Arquivo. [Jornada e percursos de jogo](docs/EXP-004.md).

Os experimentos [EXP-A01](docs/EXP-A01.md) e [EXP-A02](docs/EXP-A02.md) registram a evolução da autoria, dos parâmetros e dos estados do Portal.

**EXP-003 · O Portal das Duas Margens.** Em **06 — Portal das Duas Margens**, resolver as duas situações abre a passagem. Nara oferece um acordo por margem, com autoria e pagamento independentes. [Relatório e percursos de jogo](docs/EXP-003.md).

**EXP-002 · O mundo antes da missão.** Em **05 — Passagem das Salinas**, duas feras já ameaçam a caravana. Você pode liberar as trilhas por conta própria ou aceitar uma escolta com Iara. O acordo identifica uma fera específica e quem se comprometeu a derrotá-la. [Percursos e resultados do EXP-002](docs/EXP-002.md).

**EXP-001 · O mundo que se lembra de você.** Em **04 — Cais da Estiva**, você pode enfrentar o cobrador, comprar cordas e ajudar uma balsa comunitária. Lia, Nilo e a balsa atribuem consequências diferentes às suas escolhas. [Percursos de teste e resultados do experimento](docs/EXP-001.md).

Monorepositório npm com dois workspaces. Requer Node.js 22.12+ e npm compatível com workspaces.

```text
packages/
  echoweave/           @echoweave/engine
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

Origin Gates depende do ponto de entrada público `@echoweave/engine`, que fornece JavaScript ESM e declarações TypeScript. A EchoWeave pode ser usada em um projeto TypeScript independente. [Consumo com tarball local](packages/echoweave/README.md#consumir-em-outro-projeto).

## Executar na raiz

```sh
npm install
npm run dev
```

O comando compila a engine, inicia seu `tsc --watch` e o Vite do jogo. Alterações na engine recompilam seus artefatos públicos; o Vite observa o pacote compilado sem alias para `src`. Use o endereço exibido pelo Vite, normalmente http://localhost:5173/; se a porta estiver ocupada, será escolhida outra. Ctrl+C encerra os dois processos.

WASD/setas movem e apontam para um vizinho. Espaço confirma a interação e R reinicia o cenário atual. O seletor oferece oito cenários. [Controles e regras do jogo](packages/origin-gates/README.md).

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
npm run build --workspace=@echoweave/engine
npm test --workspace=@echoweave/engine
npm run build --workspace=@origin-gates/game
npm test --workspace=@origin-gates/game
```

Os comandos do jogo constroem primeiro a dependência pública. Para conferir os tipos isoladamente, execute `npm run build:engine` e então `npm run typecheck --workspace=<nome>`.

## Conteúdo, API e diagnósticos

- [Contrato técnico da EchoWeave](packages/echoweave/docs/ENGINE_CONTRACT.md#custos-capacidades-de-terreno-e-dano--0110).
- [Exemplo completo de consumidor](scripts/consumer/index.ts), compilado e executado pela prova do tarball.
- [Exemplo de composições](packages/echoweave/examples/compositions.ts).
- [Configurações dos cenários 01 a 05](packages/origin-gates/src/data/scenarios.json).
- [Composições de produção](packages/origin-gates/src/data/compositions.json): personagens, facções, relações e ofertas locais.
- [Regras do Cais da Estiva](packages/origin-gates/src/data/quay.json).
- [Ofertas, acordo, reconhecimento e pagamento nas Salinas](packages/origin-gates/src/data/salinas.json).
- [Autoria e montagem de produção do Portal](packages/origin-gates/src/content/portal/index.ts).
- [Autoria e montagem da Cidade Esquecida](packages/origin-gates/src/content/forgotten-city/index.ts).
- [Autoria e montagem da Expedição ao Fragmento](packages/origin-gates/src/content/expedition/index.ts).
- [Adaptador](packages/origin-gates/src/content/originGates.ts) registra o catálogo e monta o cenário selecionado.
- [Renderer](packages/origin-gates/src/render/OriginScene.ts): usa consultas narrativas destacadas e IDs para os elementos visuais.
- [Painel](packages/origin-gates/src/dev/AuditPanel.ts): usa somente auditoria, inspeção e exportação públicas. Continua exclusivo de desenvolvimento; a coleta permanece desligada em produção.

Consultas narrativas não dependem da auditoria. O painel preserva filtros, árvore causal, retenção, exportação, limpeza e troca de mundo. A sobreposição visual conhecida de legendas na região JSON permanece fora do escopo.

## Cobertura e limites

A candidata preserva os 429 testes da 0.10.0 e acrescenta provas de custos, terreno e percursos da Expedição. Os testes de produção e de apresentação ficam no jogo e usam exclusivamente a API pública.

| Local | Testes atuais |
|---|---:|
| Engine, incluindo autoria, estado e capacidades de terreno | 352 |
| Jogo, incluindo equivalência no Portal e percursos das jornadas | 81 |
| Fronteira arquitetural na raiz | 10 |
| Total | 443 |

A equivalência dos três primeiros cenários compara identidades correspondentes, vínculos e propriedades. No cais, nas Salinas e no portal, os testes repetem o mesmo percurso com a auditoria ligada e desligada e comparam o estado final. Na Cidade Esquecida, viagens preservam o estado em memória e uma nova partida monta instâncias próprias.
