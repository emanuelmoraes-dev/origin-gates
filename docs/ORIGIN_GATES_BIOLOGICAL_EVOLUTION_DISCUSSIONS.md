# Origin Gates — Repertório de design: evolução biológica, combate e progressão

**Aditivo de 05/12/2026 · Revisão 1.0**  
**Destinatários:** criador, agentes de design e implementação, responsável pelo Documento Mestre de Desenvolvimento Autônomo de 13/12/2026.  
**Natureza:** referência de design autossuficiente; não é especificação de implementação, contrato da EchoWeave, lista de tarefas ou cânone definitivo.

## 1. Como utilizar este documento

Este repertório preserva as discussões sobre progressão biológica, suas motivações, riscos e alternativas. O agente não precisa recuperar conversas ou documentos externos para compreendê-lo. O escopo e os critérios de entrega de cada intervenção são determinados pelo prompt da jornada e pelas orientações vigentes do repositório. Para decisões arquiteturais, consultar `docs/ECHOWEAVE_ARCHITECTURE_DISCUSSIONS.md` e os contratos efetivamente disponíveis no checkout. A ausência deste repertório arquitetural em outro ambiente não impede compreender os princípios de design aqui descritos.

Classificação adotada:

- **Princípio de design:** orientação criativa consolidada nas discussões; preservar a intenção, sem pressupor uma implementação determinada.
- **Experimento:** capacidade cuja demonstração jogável é desejável quando integra o objetivo de uma jornada; os requisitos obrigatórios são definidos no prompt específico.
- **Proposta:** alternativa ainda não escolhida como solução definitiva; pode ser adotada, adaptada, combinada ou descartada com justificativa.
- **Questão aberta:** decisão a investigar separadamente; não preencher a lacuna como se houvesse uma definição aprovada.

**Regra de prioridade para o EXP-005 — A Expedição ao Fragmento:** o objetivo é uma jornada integrada de preparação, risco, estratégia, cooperação e superação de um desafio. DNA é uma das formas de preparação, não o objetivo exclusivo. Não sacrificar combate bilateral, aliados reais, alternativas de investigação, consequências persistentes ou a entrega jogável para implementar integralmente este repertório. Uma regra experimental pequena, explícita, testável e substituível é suficiente. Não desenvolver o modelo genético definitivo nesta etapa. Não transformar todos os itens abaixo em critérios de aceitação.

O agente pode incorporar um subconjunto das propostas, ou até um conjunto maior quando isso for simples, útil e coerente com a experiência solicitada. Não existe prêmio por implementar mais itens. Se a implementação de uma proposta exigir esforço relevante sem demonstrar uma nova possibilidade narrativa, adiá-la e registrar o motivo. A autonomia arquitetural continua ampla; a implementação de um mecanismo experimental não o torna cânone ou balanceamento definitivo.

## 2. Origem e finalidade da progressão

### 2.1 Princípios de design

Origin Gates pretende produzir personagens cuja identidade decorre da história que viveram. O tempo investido não deve, por si só, determinar o poder alcançado. Dois jogadores podem enfrentar desafios em quantidades semelhantes e desenvolver capacidades, relações, conhecimentos e patrimônios muito diferentes.

A progressão pode ocorrer por cinco vias complementares:

- **Biológica:** transformação de características corporais e capacidades mediante incorporação de DNA.
- **Intelectual:** descoberta de informações, técnicas, mistérios, rotas e soluções.
- **Social:** confiança, reconhecimento, reputação, alianças, influência e acesso a organizações.
- **Material:** recursos, equipamentos, objetos, riqueza e oportunidades econômicas.
- **Experiencial:** proficiência, prática e domínio de estratégias; nenhuma fórmula de XP ou de proficiência está definida.

Essas vias podem alimentar umas às outras. Uma adaptação aquática pode permitir recuperar um objeto raro; sua venda pode financiar uma expedição; a relação com um comerciante pode permitir obter uma amostra de DNA sem combater. Guerreiro, explorador e comerciante são possíveis identidades emergentes, não classes necessariamente escolhidas antes de jogar.

O jogador não precisa tornar-se um combatente para participar de todas as histórias. Pode desenvolver força para proteger uma comunidade, superar um guardião, conquistar prestígio, explorar uma região ou atender a objetivos próprios. A narrativa principal não deve converter todo o universo em uma sequência obrigatória de níveis.

### 2.2 Repetição, esforço e grind

O problema não é a repetição de uma atividade, mas a repetição compulsória de uma solução trivial como pedágio para chegar à experiência desejada. Combater muitas vezes, negociar frequentemente ou aperfeiçoar uma habilidade pode ser divertido quando existem decisões, contextos e consequências diferentes. Também é legítimo repetir por prazer ou escolher deliberadamente uma trajetória violenta. Não proibir grind nem exigir que toda atividade cotidiana seja complexa.

Evitar o incentivo sistêmico a derrotar centenas de inimigos fracos apenas para acumular força. Evitar também substituir esse grind por sorteios repetidos de DNA ou por exploração cega de dezenas de dimensões. Esforço deve ter sentido na jornada; uma conquista difícil pode exigir preparação, risco e perseverança sem exigir repetição artificial.

A imperfeição é parte da experiência: não é preciso fornecer ao jogador a configuração ideal no início, nem garantir que ela exista em toda partida. Distinguir imperfeição interessante de inviabilidade frustrante. Oferecer alternativas narrativas e meios de progredir com uma configuração suficientemente competente.

## 3. Identidade biológica e variabilidade procedural

**Princípio:** a evolução altera o espaço de possibilidades do personagem, não apenas o valor de seus atributos. Progressão horizontal (respirar sob a água, voar, camuflar-se, perceber certos fenômenos) pode coexistir com progressão quantitativa (força, resistência, mobilidade, proficiência).

A distribuição de espécies, indivíduos, habitats e características deve oferecer oportunidades diferentes a cada partida. A criatura encontrada cedo pode possuir uma adaptação rara que mude toda a trajetória de um jogador. Espécies semelhantes podem ter indivíduos distintos. A inspiração em Pokémon é a distinção conceitual entre características individuais inatas e desenvolvimento adquirido, não uma reprodução das fórmulas de IV/EV. A inspiração em Minecraft é a variabilidade associada à geração e às sementes; a referência a Dark Souls ilustra identidade de builds e possíveis confrontos entre personagens, não constitui uma decisão de implementar invasões ou multiplayer.

**Proposta:** a identidade de uma criatura pode incluir características expressas e potenciais latentes, ambos relevantes para análise e incorporação. O potencial de uma amostra não precisa ser igual ao atributo de combate observado na criatura. Uma espécie inofensiva pode possuir DNA raríssimo e útil. Não fazer da qualidade biológica uma função exclusiva de um nível global de combate.

A meta é uma diversidade percebida, com trajetórias e combinações particulares. Não é requisito matemático tornar impossível a existência de duas builds iguais; nem é desejável produzir diferenças numéricas imperceptíveis apenas para alegar unicidade. Sementes e fontes controladas de aleatoriedade são úteis para reproduzir testes.

## 4. Análise, confronto, extração e incorporação

**Princípio:** vencer um combate não altera automaticamente o DNA do vencedor. São acontecimentos distintos:

| Acontecimento | Resultado possível |
|---|---|
| Analisar | Conhecer as características, limitações e potenciais de uma criatura. |
| Combater | Defender-se ou perseguir um objetivo; pode resultar em vitória, fuga, derrota ou morte. |
| Extrair | Obter material biológico de uma fonte. |
| Incorporar | Consumir material e transformar voluntariamente o próprio organismo. |

Uma batalha de autodefesa não deve obrigar o jogador a incorporar DNA indesejado. Uma derrota de criatura não precisa sempre permitir extração. Material pode ser obtido, conforme futuras regras, de fontes vivas, restos biológicos, pesquisa, captura, comércio, trocas ou recompensas. Essas alternativas à eliminação são propostas, não mecanismos já definidos.

### 4.1 Scanner biológico

**Experimento:** disponibilizar informações suficientes para decidir se determinada fonte interessa ao jogador antes de realizar uma incorporação. Preferência por analisar criaturas vivas, antes do confronto, quando possível. A inspiração em Chaotic é a exploração em busca de criaturas e o escaneamento como fonte de conhecimento estratégico, não a reprodução de seu universo, personagens ou sistema de batalhas simuladas.

O equipamento pode revelar características expressas, potencial de transferência, benefícios, contrapartidas e previsão da transformação para o personagem atual. A análise pode ter condições de alcance, segurança ou acesso, sem necessariamente exigir uma luta. Analisar uma criatura perigosa pode ser uma aventura por si só. Uma coleção de registros biológicos pode orientar futuras expedições.

**Questões abertas:** o equipamento é inicial ou adquirido na primeira jornada? Quanta informação fornece? Pode exigir análise de amostra para certas propriedades? Há módulos, custos ou precisão variável? Para o primeiro experimento, um scanner simples e acessível basta; não exigir uma árvore tecnológica.

### 4.2 Exploração orientada por informação

Investigar habitats, ouvir pesquisadores, consultar catálogos e negociar com comerciantes são formas propostas de localizar fontes desejadas. Se o jogador precisar respirar sob a água, deve poder procurar pistas sobre criaturas aquáticas ou amostras disponíveis, em vez de atravessar portais aleatoriamente até obter uma combinação específica. Não garantir a combinação perfeita; oferecer caminhos inteligíveis e alternativas suficientes.

## 5. Transformação limitada pelo potencial da fonte

**Princípio central:** DNA transforma, não acrescenta indefinidamente pontos de experiência. Uma fonte fraca não deve permitir crescimento arbitrário pela repetição da mesma absorção. Uma fonte pode fornecer benefícios e reduzir capacidades existentes. A incorporação é deliberada, com informação suficiente para avaliar suas consequências.

**Proposta de modelo:** cada característica tende a um potencial determinado pela fonte. Se força atual = 30, velocidade = 70 e potencial da criatura = força 80, velocidade 20, a transformação pode aumentar força e reduzir velocidade. Repetir a mesma fonte não deveria ultrapassar seu potencial de força apenas por repetição; uma fonte com potencial abaixo do atributo atual pode reduzi-lo quando incorporada. Não usar necessariamente um nível global: o limite pode ser próprio de cada característica ou conjunto biológico. Uma fonte de baixa força pode trazer adaptação aquática útil a um personagem já muito forte.

Uma fórmula ilustrativa discutida foi:

```text
novo_atributo = atual + taxa * (potencial_da_fonte - atual)
```

Para taxa de 0,35, uma primeira incorporação do exemplo produziria força 47,5 e velocidade 52,5. Com taxas constantes entre zero e um, aplicações repetidas convergem ao potencial da fonte. Não se trata de fórmula aprovada. A convergência assintótica pode produzir incentivo a repetir por ganhos minúsculos; estudar saturação efetiva, arredondamento, limiares ou limites discretos. O experimento pode utilizar uma atualização simples e finita que demonstre a intenção sem resolver essas questões.

O combate também pode oferecer aprendizado ou proficiência, quando pertinente, mas não transformar a derrota de cada inimigo em aumento automático ilimitado de atributos biológicos.

## 6. Contrapartidas, compatibilidades e modulação

O criador identificou dois extremos indesejáveis:

- Se for possível selecionar livremente apenas as melhores características de cada fonte, o jogador pode alternar espécies complementares até acumular vantagens sem custo.
- Se toda incorporação substituir indiscriminadamente todas as capacidades, o jogador pode perder sua identidade biológica e precisar encontrar uma fonte extremamente específica para qualquer melhoria.

**Princípio:** dar ao jogador controle significativo, mas não necessariamente controle absoluto. Preservar adaptações úteis quando biologicamente compatíveis; permitir escolhas com contrapartidas quando existirem restrições relevantes. A aceitação da imperfeição torna novas descobertas valiosas. Nem toda melhoria precisa ter uma penalidade equivalente.

### 6.1 Características vinculadas e independentes

**Propostas:** distinguir características relativamente independentes de características que compartilham restrições de massa, mobilidade, energia, metabolismo, proteção ou capacidade de incorporação. Exemplos ilustrativos: musculatura muito densa pode favorecer força e dificultar agilidade; voo pode depender de estrutura corporal e energia; respiração aquática pode coexistir com força ou velocidade, conforme a regra biológica escolhida.

A proposta do criador foi restringir combinações extremas de força e velocidade também na geração das criaturas. A ressalva discutida é que força e velocidade não precisam ser universalmente inversas: uma origem biológica diferente pode permitir uma combinação excepcional e rara. O vínculo exato entre atributos não é definido. Regras de compatibilidade precisam considerar tanto criaturas geradas quanto organismos resultantes da incorporação pelo jogador. Restringir apenas as fontes não impede que a combinação de fontes ultrapasse seus limites.

Alternativas a investigar incluem conjuntos de adaptações biologicamente associadas, limites de capacidade, custos metabólicos, incompatibilidades, especializações e raridade. Não obrigar toda capacidade independente a entrar em um orçamento artificial comum. Nenhuma destas alternativas foi escolhida como modelo final.

### 6.2 Dispositivo de modulação

**Propostas do criador:** permitir que um equipamento exclua uma propriedade da incorporação, com número limitado de exclusões, ou atenue parcialmente o efeito sobre características selecionadas. A redução de 60% foi apenas um exemplo. A preferência inicial discutida foi a atenuação parcial, porque permite preservar parte de uma build sem apagar integralmente o custo da transformação. Não está decidido se exclusão total existirá, nem quantos campos poderão ser modulados, nem se o equipamento terá progressão.

Se a modulação reduzir a taxa de transformação de velocidade de 0,35 para 0,14 (proteção ilustrativa de 60%), a primeira aplicação do exemplo anterior produz força 47,5 e velocidade 63, em vez de 52,5. Com repetições suficientes, a velocidade ainda tende a 20; proteção parcial altera a velocidade de convergência, não necessariamente o destino final. Proteção integral pode anular completamente a contrapartida. Uma redução por aplicação não equivale a uma restrição global do organismo.

**Risco importante:** alternar uma fonte forte/lenta e outra rápida/fraca com modulação seletiva pode produzir uma estratégia dominante. Testar sequências de fontes, não apenas repetir uma fonte isolada. Não pressupor que a saturação por fonte resolve sozinha o balanceamento de todas as combinações. Uma regra experimental pode evitar o problema por construção simples, declarando seus limites e sem se apresentar como solução universal.

## 7. Amostras, armazenamento, dosagem e transformação posterior

**Proposta:** amostras de DNA podem existir independentemente da criatura original e do organismo do jogador. Podem ser coletadas, transportadas, compradas, vendidas, conservadas, consumidas ou descartadas. Guardar DNA permite preparar-se para objetivos futuros e experimentar mudanças de build. Não é necessário implementar todas essas operações agora.

Separar conceitualmente:

| Conceito | Significado |
|---|---|
| Identidade e origem | Qual amostra ou lote existe e de onde veio. |
| Composição/potencial | Características transmissíveis da fonte. |
| Quantidade | Material disponível para consumo. |
| Qualidade/eficácia | Potencial preservado nas condições atuais. |
| Dosagem | Fração ou quantidade consumida em uma aplicação. |
| Modulação | Alteração seletiva dos efeitos da incorporação. |

O jogador pode querer aplicar apenas 10% de uma amostra e guardar ou descartar o restante. A dosagem não é equivalente à modulação seletiva. Degradação uniforme reduz a intensidade tanto de benefícios quanto de prejuízos; não melhora automaticamente a proporção entre eles. Se uma fonte possui efeitos positivos e negativos, prever ambos na interface.

**Questões de integridade:** a mesma quantidade de material não pode ser gasta duas vezes. Fracionamento, arredondamentos e reaplicação não devem fabricar DNA nem gerar benefício artificial simplesmente por dividir uma dose. Uma formulação de aproximação sucessiva não é automaticamente equivalente a uma aplicação única de dose total; investigar a semântica pretendida. Evitar que transferir, vender e recomprar amostras resete sua origem, qualidade ou validade quando tais propriedades existirem.

### 7.1 Limites e persistência de identidade

Guardar material não deve tornar possível montar um estoque ilimitado de todas as adaptações e alternar instantaneamente sem custo para a configuração perfeita de cada desafio. Possíveis limites: capacidade de armazenamento, recipientes, equipamento corporal, custo, raridade, conservação, consumo de material e tempo de transformação. Não definir agora o mecanismo obrigatório.

Preferência de design: transformações persistentes o bastante para terem significado na história do personagem. Mudanças posteriores podem ser permitidas e desejáveis, mas devem representar decisões e custos inteligíveis. Não exigir irreversibilidade absoluta. Adaptações temporárias versus permanentes são questão aberta.

### 7.2 Degradação e conservação

**Proposta:** amostras perecíveis perdem eficácia com o tempo, eventualmente tornando-se inutilizáveis. Uma amostra degradada pode ser útil para uma transformação menor; uma amostra próxima da expiração pode ser barata e adequada para uso imediato. Equipamentos ou técnicas de conservação podem retardar a perda. O prazo, a curva de perda, os custos e o efeito de degradação sobre adaptações qualitativas ainda não foram definidos.

Preferência: utilizar tempo simulado do universo, não tempo real com o jogo fechado. O objetivo é criar decisões de planejamento, não punir o jogador por ficar dias sem jogar nem obrigá-lo a gerir dezenas de cronômetros. Não implementar relógio universal ou sistema de validade apenas para completar o EXP-005.

### 7.3 Tecnologia e economia genética

Scanner, extrator, conservador, modulador e incorporador são funções conceituais; podem ser módulos de um único equipamento ou dispositivos distintos. A tecnologia pode oferecer progressão complementar à biológica: melhor análise, armazenamento, controle de dosagem ou preservação. Civilizações podem especializar-se em pesquisa, conservação, comércio e regulamentação de material biológico.

O preço pode considerar qualidade, tempo restante, escassez, procura, capacidade de armazenamento e relações comerciais. Um vendedor pode descontar uma amostra próxima da expiração; um comprador pode escolher qualidade inferior para uso imediato. Não assumir preço fixado exclusivamente pelo tempo, nem introduzir uma economia completa nesta jornada.

## 8. Combate, terreno e aliados

**Princípios:** combate deve ser interessante por suas decisões, e não somente pela recompensa posterior. A inspiração em XCOM é a variedade estratégica: terreno, cobertura, posição, capacidades individuais, composição da equipe e recursos limitados. Não reproduzir integralmente seu sistema tático nem exigir uma escala comparável no protótipo.

Possibilidades a experimentar: combate bilateral; curto/longo alcance; ações com custos distintos; velocidade, mobilidade e força influenciando escolhas; obstáculos e cobertura; água oferecendo vantagens para organismos adaptados; voo temporário ou sustentado; ataques em área ou restrição de movimento; habilidades biologicamente justificadas, como projetar chamas. Magia, tipos de armas, tempos exatos, sistema de turnos versus tempo real e regras definitivas de movimento permanecem abertos. Nenhum catálogo fechado de atributos foi aprovado.

Um inimigo lento e forte pode favorecer distância e posicionamento; um adversário rápido pode exigir controle de mobilidade. A mesma criatura em terrenos diferentes pode apresentar problemas táticos diferentes. A escolha de adaptação precisa ter consequência jogável, não apenas alterar números na interface.

**Aliados:** devem ser participantes concretos da narrativa, capazes de agir e sofrer consequências próprias, não meros modificadores de dano. Cooperação pode permitir superar um desafio que seria difícil individualmente. Comportamento autônomo, motivações conflitantes, reações a acontecimentos e perda de aliados são oportunidades para evolução da EchoWeave. Não é necessário desenvolver IA tática definitiva. Regras de derrota e morte do protagonista permanecem abertas.

## 9. Violência, sociedade e economia narrativa

Não proibir a trajetória de um jogador violento nem criar uma moralidade universal que classifique todos os atos da mesma maneira. O mundo deve reagir conforme leis, valores, interesses, vínculos, testemunhas e conhecimento de cada comunidade. Uma dimensão pode aceitar caça para alimentação, outra proteger espécies, outra reconhecer a eliminação de predadores ameaçadores; certas criaturas podem ser sagradas ou pertencer a sociedades inteligentes. A frequência dessas culturas não foi definida. Eliminar uma pessoa pode constituir crime, provocar perseguição, alterar relações ou fechar oportunidades, conforme o contexto. Não pressupor autoridades oniscientes: ocorrência, testemunho, identificação e propagação de informação são coisas distintas.

Essas consequências não são punições artificiais por escolher uma forma de jogar. São condições para que as escolhas produzam histórias. A separação entre combate e incorporação já reduz o incentivo biológico à violência indiscriminada; as consequências sociais aprofundam essa decisão. Sistemas completos de justiça, papéis institucionais, reputação e conhecimento individual pertencem principalmente ao EXP-006, sem impedir exemplos contextuais anteriores.

Comércio pode ser uma atividade recorrente interessante. Obter um produto por exploração, produção, relações, compra, missão ou apropriação indevida pode gerar custos, riscos e histórias distintos. O comerciante guerreiro é uma trajetória legítima. Negociações simples e momentos de descanso também são válidos; nem toda transação precisa ser um puzzle. O comércio de DNA é uma extensão desse princípio, não um requisito para uma economia definitiva.

## 10. Próxima jornada: preservar o objetivo original

O EXP-004 — A Cidade Esquecida — foi aprovado com EchoWeave 0.10.0 e Origin Gates 0.8.0. Demonstrou curiosidade, pistas opcionais, recurso único com aplicações concorrentes, variações autoradas, caminhos alternativos, conhecimento útil, retorno e efeitos sociais contextuais. Não demonstrou um sistema de genética, combate bilateral ou geração ilimitada de mundos. Sua lição é que poucos elementos interligados podem produzir riqueza narrativa.

O EXP-005 — A Expedição ao Fragmento — deve investigar preparação, risco, aliados e superação. Um objeto raro ou fragmento de importância experimental encontra-se em uma região desafiadora; o jogador pode preparar-se por adaptação biológica, apoio de personagens, informações, recursos ou estratégias de contorno. Esses caminhos podem combinar-se. A origem cosmológica do fragmento não está definida pelo experimento.

| Objetivo | Continuidade | Orientação para o experimento |
|---|---|---|
| Preparação orientada por objetivo | Preservado | Tornar a preparação visivelmente útil no desafio. |
| Combate bilateral, escolhas e risco | Preservado/ampliado | Poucas ações com diferenças estratégicas reais. |
| Aliados, cooperação e autonomia | Preservado | Participantes concretos, capazes de agir e sofrer consequências. |
| Morte e consequências contextuais | Preservado | Uma ocorrência pode alterar vínculos independentes; investigar fatos e cascatas quando necessários. |
| Investigação e alternativa ao confronto | Preservado | Acesso a informações e caminhos diferentes, sem exigir uma sequência fixa. |
| Adaptação biológica | Ampliado | Análise, aquisição e incorporação distinta do combate, transformação limitada, contrapartida e utilidade prática. |
| Variabilidade | Ampliado | Poucas variantes relevantes, com testes reproduzíveis. |
| Papéis e conhecimento institucional | Adiado como objetivo central | EXP-006 é o contexto natural; antecipar somente se a expedição justificar. |
| Modulação e armazenamento | Propostas de apoio | Demonstrar de modo mínimo se útil à preparação, sem sistema completo. |
| Dosagem, perecibilidade e economia genética | Adiado como sistema completo | Preservar a visão; não impedir uma demonstração pequena se ela surgir naturalmente. |
| Modelo matemático definitivo | Adiado deliberadamente | Investigação independente posterior. |
| Multiplayer e geradores definitivos | Adiado | Não implementar por causa destas referências. |

Não é necessário exigir todas as capacidades desta tabela em um único prompt. A delimitação do experimento deve preservar a experiência central. Um cenário com poucos seres, poucas adaptações, uma rota alternativa e um aliado pode ensinar mais do que um grande catálogo de mecanismos desconectados. Não converter esta tabela em backlog obrigatório.

### 10.1 Perguntas de validação para capacidades efetivamente utilizadas

- O jogador compreende por que está se preparando e como suas escolhas ajudam a enfrentar o desafio?
- Combater sem incorporar preserva os atributos biológicos; incorporar modifica capacidades de maneira inteligível?
- A mesma fonte deixa de proporcionar ganho ilimitado? A contrapartida é observável quando aplicável?
- A análise permite uma decisão informada; a descoberta ou obtenção de DNA não exige repetição trivial?
- Há estratégias materialmente diferentes, inclusive sociais ou de investigação? Um aliado age como instância concreta?
- As consequências de morte, vitória, fuga ou obtenção do objeto persistem conforme as regras do experimento?
- Uma adaptação muda alguma ação, posição, acesso ou estratégia de verdade?
- Se houver amostras, modulação ou dosagem: o consumo é consistente, a interface antecipa o efeito e a repetição não explora falhas triviais da regra?

Estes são exemplos de contrafactuais; o prompt da jornada define as validações obrigatórias. Não simular milhares de builds para aprovar uma jornada experimental. Registrar limitações do modelo adotado.

## 11. Investigação matemática futura (não executar como parte automática do EXP-005)

Reservar uma tarefa própria para comparar modelos de transformação e compatibilidade. A instância responsável deverá estudar o comportamento de sequências de incorporações e o equilíbrio entre especializações, não apenas escolher coeficientes isolados. Questões a abordar:

- Domínio, unidade, interpretação e limites de cada característica; potencial de fonte versus valor expresso; capacidades qualitativas versus quantitativas.
- Saturação efetiva e esforço necessário; monotonicidade, estabilidade, casos extremos, arredondamento e comportamento de fontes inferiores.
- Alternância de fontes complementares, proteção seletiva, orçamento de compatibilidade e possibilidade de especializações dominantes.
- Coerência entre regras de geração de criaturas e transformação de jogadores; combinações raras e exceções justificadas.
- Quantidade, qualidade, dosagem, consumo, fracionamento, conservação e efeitos temporais. Distinguir perda uniforme de eficácia de modulação seletiva.
- Efeitos sobre acesso ao ambiente, combate, comércio e alternativas não violentas. Evitar que a busca pela build ideal se torne condição geral de progresso.
- Simulações reproduzíveis, testes de propriedades e análise de trajetórias; identificar situações exploráveis e avaliar experiências de jogo, não apenas equilíbrio numérico abstrato.

Não há porcentagem de modulação, taxa de assimilação, tabela de atributos, fórmula de degradação, limite de amostras ou orçamento biológico aprovado. Os exemplos numéricos deste documento são exclusivamente explicativos. Uma regra provisória deve poder ser substituída sem reescrever toda a jornada ou confundir conteúdo específico com contrato genérico da engine. Não antecipar uma infraestrutura universal de fórmulas apenas para preservar essa possibilidade: uma separação clara entre conteúdo, regra e execução pode bastar.

## 12. Continuidade e Documento Mestre de 13/12

Incorporar este repertório ao Documento Mestre na seção de gameplay, progressão, combate, exploração e economia, preservando o motivo das escolhas e as questões abertas. Não substituir a narrativa central nem as jornadas originalmente planejadas por um tratado de genética. A segunda jornada continua centrada em preparação; a terceira, em justiça, reputação, personalidade, instituições, papéis e conhecimento. Em paralelo, desenvolver propostas concretas de narrativa central, lendas e desfechos. A consolidação de 13/12 deve ocorrer mesmo se alguma intervenção estiver incompleta.

Antes de alterar o objetivo de um experimento, comparar com o plano anterior e classificar cada objetivo relevante como preservado, ampliado, adiado ou abandonado com justificativa. Novas discussões não devem apagar objetivos antigos silenciosamente. Ao concluir uma intervenção, registrar o que foi demonstrado, o que permaneceu hipótese, decisões tomadas, evidências e limitações. Não promover escolhas experimentais a cânone definitivo sem aprovação do criador.

**Síntese de design:** o universo, com suas criaturas, conhecimentos, tecnologias, sociedades e oportunidades, deve constituir o espaço de evolução do personagem. O jogador explora não apenas para descobrir o que existe, mas para descobrir aquilo em que pode se transformar. O objetivo é uma história vivida, não uma barra preenchida.

## 13. Evidências da candidata EXP-005

A Marulha, criatura experimental, pode ser analisada viva. Recolher a muda e confirmar a incorporação na Cabine são decisões distintas. A mudança habilita água e reduz a força de 18 para 11, com uma única aplicação efetiva. O mapa dá utilidade concreta à capacidade, e a relação com Sena permite compensar a perda de força num confronto. Na vazante, o Croqui também abre uma solução por conhecimento. Os valores descrevem o equilíbrio provisório desta jornada. [Relatório e percursos](EXP-005.md).

O mesmo desafio fundamenta justiça e economia posteriores. O material de incorporação tem origem viva e estoque finito. Uma disputa de acesso poderia contrapor os interesses de Véspera, os pesquisadores e quem depende da margem. Por enquanto, quantidade escalar e uma fonte são suficientes. A proveniência de lotes, a alternância entre fontes e o valor de preservar cada contrapartida devem ser reavaliados quando duas ou mais adaptações coexistirem.
