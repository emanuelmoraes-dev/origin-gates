# EchoWeave 0.11.0

**Declarative Narrative Engine** para mundos que reagem ao que acontece neles. Echo é o acontecimento que reverbera. Weave é a trama de entidades, estados, relações e regras que dá significado a essas consequências.

Você descreve o que um personagem pode tentar, em que condições e quais resultados são possíveis. Uma **ação** passa por essas regras. Quando ela produz um **fato**, entidades ligadas à situação podem reagir. A **consequência** pode pertencer a alguém que nem participou da ação. Por exemplo, entregar uma peça a uma técnica muda o estado da encarregada por meio da relação entre as duas.

Escreva as declarações em JSON ou componha-as em TypeScript com referências tipadas, módulos e definições particulares. Os dois caminhos produzem os mesmos tipos de dados para o interpretador. A versão atual é experimental e distribuída pelo repositório e por tarball local. O pacote expõe JavaScript ESM e declarações TypeScript como `@echoweave/engine`.

Origin Gates é um jogo construído sobre a EchoWeave. Sua apresentação usa Phaser. Os exemplos da engine rodam em Node.js, sem Phaser, DOM ou conteúdo do jogo.

Mapas nomeados preservam instâncias e estado nas viagens. A versão 0.11.0 acrescenta acesso ao terreno por capacidade, aplicação de estado com custo e emissão de fatos por dano efetivo. [Exemplo de ida e volta](examples/named-spaces.ts) · [Exemplo de acesso ao terreno](examples/terrain-access.ts).

## Primeiro exemplo

Requer Node.js 22.12 ou posterior e npm. Execute na raiz deste repositório.

```sh
npm install
npm run example:quick-start --workspace=@echoweave/engine
```

O exemplo mostra uma entrega de material, o fato emitido e a mudança observada em outro personagem. [Quick Start](docs/QUICK_START.md) · [Código executável](examples/quick-start.ts).

## Consumir em outro projeto

Construa o pacote e gere o tarball na raiz do repositório.

```sh
npm run build --workspace=@echoweave/engine
npm pack --workspace=@echoweave/engine --pack-destination .
```

Em outro projeto ESM, instale o arquivo local. Use o caminho absoluto para o tarball gerado.

```sh
npm init -y
npm pkg set type=module
npm install --offline "/caminho/absoluto/echoweave-engine-0.11.0.tgz"
```

Importe somente pelo ponto de entrada público.

```ts
import { createEngine, createAuthoringModule, defineState, compileDefinitions } from '@echoweave/engine';
```

Para experimentar o tutorial nesse projeto, copie `node_modules/@echoweave/engine/examples/quick-start.ts` para a raiz do consumidor e execute `node --experimental-strip-types quick-start.ts`. O mesmo procedimento serve para `named-spaces.ts` e `terrain-access.ts`. Na raiz do monorepo, `npm run test:consumer` verifica a instalação offline, o TypeScript de um consumidor e a execução dos três exemplos do tarball.

## Documentação

- [Quick Start](docs/QUICK_START.md) conduz pela primeira narrativa reativa.
- [Manual da EchoWeave](docs/ENGINE_GUIDE.md) explica o modelo e a API de utilização.
- [Contrato técnico](docs/ENGINE_CONTRACT.md) registra garantias, decisões e histórico.
- [Mais exemplos](examples/) cobre montagem programática, composições e papéis. Os testes exercitam os exemplos pela API pública.
