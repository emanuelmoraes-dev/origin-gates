# Manual da EchoWeave

Este manual descreve a API pública vigente. O tutorial introdutório executa uma entrega e acompanha sua consequência antes de apresentar composições e contextos. [Quick Start](QUICK_START.md).

## Comece pelo acontecimento

Ao planejar uma narrativa, descreva primeiro a ação que alguém pode tentar. Defina as condições, os possíveis resultados e os fatos observáveis. Em seguida, decida quem se importa com esses fatos, por qual relação e sob quais condições. Uma entrega, por exemplo, pode confirmar um compromisso em uma composição e alterar o estado de uma encarregada em outra.

| Conceito | Exemplo |
|---|---|
| Ação | A jogadora tenta entregar uma peça a uma técnica por meio de `world.interact`. |
| Evento | A definição da entrega especifica admissão, resultado, operação material e feedback. |
| Fato | `partDelivered` identifica o acontecimento, com os IDs de quem entregou e recebeu. |
| Reação | Uma relação inscreve uma regra que verifica o fato e aplica operações contextualizadas. |
| Estado resultante | O campo `ready` da encarregada passa a `true`. A apresentação pode consultar esse valor. |

## Definições, instâncias e mundos

A definição é reutilizável. Ela descreve um tipo de personagem, facção, relação, evento, reação, composição ou missão legada. Ao montar um mundo, cada entidade concreta recebe seu próprio `id` e conserva o `definitionId` que identifica seu modelo. Guarde o mundo junto aos IDs concretos. Duas partidas independentes podem gerar a mesma string de ID.

```ts
import { createEngine } from '@echoweave/engine';

const engine = createEngine();
engine.registerDefinitions({
  characters: [{ id: 'citizen', name: 'Cidadã', maxHp: 20, color: '#f5d547' }],
  factions: [{ id: 'dock', name: 'Porto' }],
});
const world = engine.createWorld({
  map: [['land', 'land', 'water']],
  player: { definitionId: 'citizen', position: { x: 0, y: 0 } },
  audit: { enabled: true, capacity: 500 },
});
const dock = world.createFaction('dock', { key: 'dock' });
const resident = world.createCharacter({
  definitionId: 'citizen', position: { x: 1, y: 0 }, factionId: dock.id,
});
```

O mapa é retangular, indexado por linha (`y`) e coluna (`x`), com tiles `land` e `water`. `world.move(id, dx, dy)` tenta um passo cardinal e retorna se foi possível. Água, limites, personagens vivos que ocupam o destino e a morte do agente impedem o passo. O jogador inicial é um personagem com uma referência raiz própria. Um personagem adicional também pode agir pelo mesmo contrato de comandos. A facção é uma instância identificável. Relações direcionadas podem representar reputação ou afiliação conforme as regras do conteúdo. [Exemplo programático testado](../examples/programmatic-world.ts).

`engine.registerDefinitions` valida o lote completo com referências cruzadas e publica um catálogo congelado. `engine.createWorld` usa o catálogo atual e cria sua própria partida. `world.registerDefinitions` permite adicionar definições àquele mundo entre execuções. `scenarioId` é metadado diagnóstico. As missões legadas cadastradas podem ser restringidas por `missions` no pedido de criação.

### Viajar dentro de uma partida

Forneça o mapa padrão em `map` e os mapas adicionais em `spaces`, por exemplo `spaces: { island: [['land', 'land']] }`. Uma posição `{ x: 0, y: 0, space: 'island' }` pertence à ilha. Omitir `space` usa o mapa padrão. Ao desenhar o personagem ativo, leia `world.mapFor(character.position.space)` e filtre `world.query.characters()` pelo mesmo `space`. Passos, colisões, adjacência e distâncias em tiles são locais ao mapa. Os membros e spawns de uma composição herdam o espaço de `origin`.

Para uma travessia, ofereça um evento cuja única operação seja `{ type: 'relocate', entity: 'actor', to: { x: 0, y: 0, space: 'island' } }`. Declare `adjacent` e outras condições de acesso conforme o conteúdo. O destino precisa ser terra livre em um mapa registrado. A operação muda a posição do mesmo personagem. Um retorno usa outra operação com seu próprio destino. Os objetos locais e os recursos carregados conservam seu estado ao longo das viagens.

Na raiz do monorepo, rode `npm run build:engine` e `node --experimental-strip-types packages/echoweave/examples/named-spaces.ts`. A saída registra `island | tiles 3 | cordas 1` seguida de `default | tiles 2 | cordas 1`. [Exemplo executável](../examples/named-spaces.ts) · [Garantias da travessia](ENGINE_CONTRACT.md#espaços-nomeados-e-travessia--0100).

## Eventos e comandos

Use `interactions` para listar eventos que um alvo oferece. `world.interact({ actorId, targetId, random })` percorre as associações em ordem e seleciona o primeiro evento cujo `when` se aplica. Omita `targetId` para usar o primeiro personagem vivo adjacente. A aplicação que tem escolha explícita de alvo pode enviar o ID escolhido.

- `when` determina a seleção. `conditions` valida a ação selecionada. Uma recusa encerra a interação.
- `outcomes` descreve resultados exclusivos com pesos positivos. A engine sorteia um resultado. Forneça `random: () => 0` ou outra amostra em `[0, 1)` para testes reproduzíveis.
- `operations` aplica mudanças declaradas. `feedback` dá à interface mensagem, cor e duração. Leia o resultado estruturado para separar execução e recusa.
- `emits` pode publicar fatos em comandos admitidos. `targetDeath`, `targetDamaged` e `transferApplied` condicionam as emissões à morte, à perda efetiva de HP do alvo ou à transferência aplicada.

Use `world.command({ eventId, actorId, targetId, random })` quando a aplicação já sabe qual evento solicitar. Esse método avalia `when` e `conditions` diretamente. Para antecipar a ação de um botão, `query.interaction(actorId, targetId)` informa o evento selecionável sem validar custo ou executar operações. As regras de proximidade devem ser declaradas quando forem pertinentes.

## Fatos, relações e reações

Uma relação tem origem, destino e intensidade. Sua definição declara categorias aceitas em ambas as pontas, limites opcionais de intensidade, unicidade e reações inscritas. Com `unique: true`, a combinação de definição, origem e destino é única. A orientação é significativa. Numa relação de responsabilidade, a encarregada é a origem e a técnica é o destino.

Quando o comando produz um fato, a engine considera as relações inscritas para aquele tipo. Cada regra usa `on`, `when` e `operations`. Use identidades do fato e da relação para limitar a regra ao vínculo que interessa.

| Referência autoral | Quando usar |
|---|---|
| `actor` | A pessoa que age no comando ou que realizou a ação descrita pelo fato. |
| `target` | O personagem visado no comando ou afetado no fato. |
| `currentRelation` | A instância da relação cuja inscrição está avaliando a reação. |
| `relationSource` | A origem da relação atual. No tutorial, identifica a encarregada. |
| `relationTarget` | O destino da relação atual. No tutorial, permite conferir quem recebeu a entrega. |
| `compositionOf(referência)` | A composição que criou o ator, o alvo ou a relação atual, conforme a referência usada. |

Uma reação da encarregada pode testar `relationTarget.isEqual(target)` e escrever em `stateAt(relationSource, schema)`. Se precisa alterar a intensidade de uma relação dirigida única, pode usar `adjustRelation`. Use `relationIntensity` para comparar a intensidade da relação atual e `relationTotal` para somar intensidades por tipo, ponta e participante. `isEqual` produz o operador numérico canônico `eq`.

O despacho acontece no comando que produziu os fatos. Nesta versão, as reações aplicam operações e o processamento encerra nessa etapa. `world.react` executa o percurso de missões legadas. [Entrega e reação executáveis](../examples/quick-start.ts).

## Composições, bindings e papéis

Uma composição é uma unidade de montagem reutilizável. Pode agrupar membros locais, relações e parâmetros que apontam para entidades externas. `world.instantiateComposition({ definitionId, origin, key, bindings })` prepara a montagem, soma a origem às posições locais, valida as referências e cria a instância com seus membros previstos. Uma mesma definição pode montar duas comunidades com símbolos internos iguais e IDs concretos distintos.

`key` identifica o alias de uma montagem quando é fornecido. Use seu handle para resolver um símbolo como `court.resolve('Arthur')`. Use `courtA#Arthur` para identificar o símbolo através do mundo e `root#player` para o jogador inicial. `self` no escopo local designa a própria composição. `world.resolveReference` aceita referências textuais ou estruturadas e um contexto explícito quando necessário.

Um **parâmetro** declara uma entrada com categoria. Um **binding** registra a identidade concreta fornecida para essa entrada na montagem. Em TypeScript, `parameter('desk', 'character')` cria uma declaração que a receita incorpora com `scope.parameter(desk)`. `desk.bind(target)` fornece o alvo de um futuro evento de montagem ou de uma seleção contextual. Para montagem externa, `desk.external(postId)` fornece uma referência existente a `compositionConfig`. Em uma reação, `desk.captured()` consulta a identidade que foi capturada pela composição criadora da relação. Ela carrega também a definição esperada do proprietário.

```ts
// Dentro de um módulo que já declarou o acordo e seus parâmetros.
const agreementAtDesk = matchingComposition(agreement, [
  desk.bind(target), executor.bind(actor),
]);
const status = stateAt(agreementAtDesk, lifecycle).status;
// Na declaração da condição de pagamento
const payable = status.isEqual('fulfilled');
```

`matchingComposition` seleciona uma composição da definição indicada com os bindings concretos informados. Use-o quando o evento precisa identificar o acordo dos participantes atuais. Os critérios aceitam parâmetros de personagem ligados ao ator ou alvo. Ausência torna o teste de estado falso. Mais de uma correspondência é erro. Fora da execução narrativa, use `world.query.compositions({ definitionId, bindings })` para consultar as correspondências.

Um **papel** como `<rei>` é um ponto de referência com zero ou um ocupante atual e categoria declarada. Defina papéis nos dados canônicos e altere seu ocupante por `world.assignRole`. Uma nova resolução de `<rei>` segue o ocupante vigente. Uma relação criada usando o papel guarda o ID da pessoa resolvida naquela criação. Trocar o ocupante deixa a relação e os bindings anteriores ligados às mesmas instâncias. A versão atual também não atribui comportamentos automaticamente por papel.

A **procedência estrutural** é registrada em `createdByCompositionId` nos membros criados pela montagem. Designar alguém para um papel, ligá-lo a uma facção ou passá-lo como binding preserva sua procedência. `compositionOf` lê essa origem. [Exemplo testado de papéis e duas montagens](../examples/compositions.ts) · [Parâmetros e cobrança no Portal](../../origin-gates/src/content/portal/agreements.ts).

## Estado narrativo e recursos

Use o estado próprio da entidade para informações como uma estação pronta ou um acordo pago. Em personagens, relações e composições, declare `state` na definição. No mundo, use `WorldConfig.state`. O esquema exige valor inicial por campo. Ele aceita números finitos com limites opcionais, booleanos, strings e enums de strings. Cada instância inicia com sua própria cópia dos valores.

```ts
const lifecycle = defineState({
  status: enumeration(['active', 'fulfilled', 'paid'], 'active'),
});
const status = stateAt(compositionOf(currentRelation), lifecycle).status;
const fulfill = status.set('fulfilled');
```

`defineState` descreve o formato. `stateAt` liga esse esquema a uma referência de execução. No exemplo, essa referência é a composição que criou a relação inscrita na reação. `set` e `increment` constroem operações, e `isEqual` constrói uma condição. `increment` está disponível para campos numéricos. A engine valida campos e valores. Consulte um snapshot com `world.query.state(instanceId)` ou use `world.query.state()` para o estado da partida.

Recursos materiais têm saldo por personagem. Inicialize o saldo em `resources`. Use a operação `transfer` para mover quantidades inteiras positivas entre ator e alvo. Ela ocupa sozinha o resultado e aceita uma perna por recurso. A engine verifica todas as pernas e a capacidade do destino antes de alterar saldos. Uma transferência recusada preserva os saldos e a regra que depende de `transferApplied` não recebe o fato. O construtor genérico de estado escreve em seu próprio espaço, separado de recursos, HP, intensidade, papéis e identidade.

No Portal, o status do compromisso mora na composição, os bloqueios são relações e as duas fichas saem efetivamente do caixa do posto. Esse arranjo permite resolver um bloqueio sem abrir um compromisso e liberar a travessia sem sacar recompensa. [Montagem do Portal](../../origin-gates/src/content/portal/index.ts) · [Provas de transferência](../tests/resources.test.ts).

### Aplicar um custo e habilitar uma capacidade

`spendResources` debita custos inteiros de um personagem e pode atualizar campos de seu estado na mesma operação. Use-a como única operação do outcome. Por exemplo, `{ type: 'spendResources', entity: 'actor', costs: { stamp: 1 }, state: { permitted: true } }` aplica a credencial somente se o selo estiver disponível e a atualização estiver de acordo com o esquema do personagem. Um `when` ou uma condição pode exigir que a credencial ainda esteja desativada.

Em `WorldConfig.terrainAccess`, `{ water: { key: 'permitted', value: true } }` permite ao personagem caminhar na água enquanto seu campo satisfizer a regra. A autorização vale em todos os espaços da partida que declarar essa configuração. Limites, ocupação e sobrevivência continuam sendo verificados. Use `world.query.distance(fromId, toId)` para ler distância Manhattan em um espaço.

Compare saldos com `{ source: 'resource', entity: 'actor', key: 'stamp' }`. Para uma quantidade declarada no esquema, como alcance ou força variável, use `{ source: 'stateNumber', entity: 'actor', key: 'force' }` em comparações ou operações numéricas. Assim, um mesmo evento pode ler os valores de quem age, seja jogador ou outro personagem.

Na raiz do monorepo, execute `npm run build:engine` e `node --experimental-strip-types packages/echoweave/examples/terrain-access.ts`. O exemplo imprime `Antes da credencial false`, `Credencial ativa. Selos restantes 0` e `Depois da credencial true`. [Exemplo executável](../examples/terrain-access.ts).

## Organize autoria em módulos

Comece com um módulo por responsabilidade. Exporte o que outros módulos precisam compartilhar. Por exemplo, a passagem exporta a definição do bloqueio. Interdição e Avaria usam essa mesma declaração. A assinatura e a cobrança ficam no módulo de acordos.

Use `createAuthoringModule('portal/agreements')` para criar declarações tipadas. Passe uma declaração diretamente em posições como `interactions`, `reactions` ou `scope.character`. Os callbacks de autoria de personagem, relação e composição recebem escopos para definições particulares. Assim, dois personagens podem ter um evento local `inspect` com IDs determinísticos distintos. Use `{ id: 'published-id' }` para preservar um ID de contrato. Os callbacks fazem trabalho de construção e compilação de dados.

`compileDefinitions([raízes])` inclui dependências alcançáveis por referência direta. Um ID escrito como string precisa ser fornecido pelo catálogo ou pelo lote que será registrado. Você pode compilar os módulos TypeScript e agregar seus arrays a definições JSON, como faz Origin Gates. As referências autorais identificam **definições** ou descrevem contextos futuros. As instâncias passam a existir depois da montagem.

## Apresente, inspecione e depure

Mantenha a interface consumindo os snapshots da engine. Use `query.characters`, `query.adjacent`, `query.relations`, `query.factions`, `query.compositions` e `query.state` conforme os dados de que precisa. Envie comandos quando o jogador interagir. Leia de novo depois do resultado para refletir as reações. Desenhe sprites, seleção e feedback na camada de apresentação.

`world.inspect.find(id)` e `world.inspect.list(kind?)` mostram fotografias de instâncias canônicas. Use `world.audit.records()` para o histórico retido de admissões, operações, fatos, reações e mutações, com IDs de trace e pai. `world.diagnostics()` exporta o estado e a auditoria disponíveis. A capacidade do histórico é configurável. O comportamento narrativo pode ser executado com a coleta desligada. O painel do Portal, por exemplo, lê `state.status` da composição consultada publicamente em vez de reconstruir status a partir de registros.

## Garantias e limites

O catálogo só é substituído após a validação do lote. A montagem prepara referências, categorias e ocupação antes de alocar instâncias. As consultas entregam dados destacados e congelados. As operações materiais têm garantias específicas, como a verificação prévia da transferência. Uma sequência com várias operações pode aplicar mudanças anteriores antes de uma falha posterior. A engine não fornece rollback transacional universal.

Nesta versão, estado é escalar e a reação acompanha os fatos emitidos por eventos. Observadores automáticos de estado, valores derivados reativos, emissão em cascata e callbacks arbitrários de gameplay são propostas futuras. Auditoria e inspeção servem ao diagnóstico. As partidas vivem em memória, sem persistência, replay ou event sourcing. O mapa é local à partida e a travessia do Portal é uma decisão narrativa de acesso. [Contrato técnico e evolução](ENGINE_CONTRACT.md).
