# Quick Start — Uma entrega que repercute

Uma mensageira entrega uma peça a uma técnica. O recebimento torna a estação pronta, pois a encarregada acompanha as entregas daquela técnica. A ação de entregar conhece quem dá e quem recebe. A regra da encarregada explica a consequência.

## Execute o exemplo

Com Node.js 22.12 ou posterior, execute na raiz do repositório.

```sh
npm install
npm run example:quick-start --workspace=@echoweave/engine
```

O comando compila a EchoWeave e executa o exemplo com Node. Para trabalhar em outro projeto, instale o tarball local e copie o exemplo para a pasta do consumidor. [Código executável completo](../examples/quick-start.ts) · [Instalação pelo tarball](../README.md#consumir-em-outro-projeto).

## 1. Descreva a entrega

`createAuthoringModule('estacao')` cria o espaço de autoria. A técnica declara um evento particular em `interactions`. Ele exige que os participantes estejam vivos e adjacentes. Seu único resultado, chamado `delivered`, transfere uma unidade de `part` do ator para o alvo.

```ts
emits: [{ type: 'partDelivered', on: 'transferApplied' }]
```

`emits` declara o **fato**. A guarda `transferApplied` exige uma transferência concluída. Se o saldo for insuficiente, o comando é recusado e o fato deixa de ser produzido.

## 2. Dê significado ao fato

A encarregada tem um esquema com `ready` inicialmente falso. Uma relação dirigida da encarregada à técnica inscreve uma reação ao fato `partDelivered`. Para uma entrega, `target` é quem recebeu o material e `relationTarget` é a ponta de destino da relação observada.

```ts
on: 'partDelivered',
when: [relationTarget.isEqual(target)],
operations: [stateAt(relationSource, stationState).ready.set(true)]
```

A reação só aplica a consequência se a técnica vinculada recebeu a peça. `relationSource` identifica a encarregada. `stateAt` constrói a operação que escreverá seu campo quando a regra for executada.

## 3. Monte, interaja e consulte

`compileDefinitions` coleta as declarações usadas. `registerDefinitions` valida o lote. Crie um mundo de três tiles, uma instância de cada personagem e a relação dirigida. A mensageira começa com uma peça e interage com a técnica pela API pública.

```ts
const result = world.interact({ actorId: world.player.id, targetId: worker.id });
const stationReady = world.query.state(supervisor.id).ready;
```

`result` informa o resultado do comando e o fato produzido. A consulta lê o estado depois do despacho da reação. A saída mostra a diferença entre a primeira entrega e a tentativa seguinte.

```text
Estação pronta antes da entrega? false
Peça entregue.
Fato emitido partDelivered
Estação pronta depois da entrega? true
Segunda tentativa transferUnavailable
```

Para avançar, veja como relações, composições e parâmetros organizam narrativas maiores. [Manual da EchoWeave](ENGINE_GUIDE.md).
