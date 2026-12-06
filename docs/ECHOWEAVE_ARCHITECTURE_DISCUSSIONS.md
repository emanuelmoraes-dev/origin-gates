# EchoWeave — Repertório de discussões arquiteturais e débitos técnicos

**Revisão:** 1.3 · **Data:** 05/12/2026 · **Baseline aprovada:** EchoWeave 0.10.0, validada pelo criador após o EXP-004 e com 429 testes confirmados antes do EXP-005. **Candidata:** EchoWeave 0.11.0, registrada na seção 10. **Arquivo de trabalho para agentes:** `docs/ECHOWEAVE_ARCHITECTURE_DISCUSSIONS.md`.

## 1. Finalidade e instruções de leitura

Este documento reúne o conhecimento técnico acumulado para ser fornecido uma vez ao agente de desenvolvimento e consultado nas delegações seguintes. Não é um prompt para implementar tudo, nem um contrato de API, nem uma especificação fechada do jogo. O objetivo é reduzir decisões humanas intermediárias sem perder os motivos que orientaram a evolução da EchoWeave. O agente pode escolher, adaptar ou rejeitar propostas fundamentadamente e pode introduzir melhorias não listadas. Priorizar a experiência jogável e a adequação semântica, não a imutabilidade da arquitetura atual.

**Autossuficiência:** este arquivo incorpora o repertório técnico, as decisões de autonomia e os exemplos necessários para compreendê-lo. O agente não precisa de acesso a conversas anteriores, arquivos pessoais do criador, kits de consolidação, aditivos externos ou documentos mantidos fora do repositório. Não procurar esses materiais nem interromper uma tarefa por sua ausência. As referências a experimentos anteriores identificam a origem histórica das discussões, não são dependências de leitura.

**Entradas de trabalho:** o prompt da tarefa atual, este documento e o checkout do repositório. Para verificar a implementação efetiva, consultar o código, os testes e a documentação que estiver disponível no checkout. Os caminhos conhecidos na baseline 0.9.1 são:

| Caminho relativo à raiz | Finalidade |
|---|---|
| `AGENTS.md` | Orientações de execução e manutenção do repositório. |
| `packages/echoweave/docs/ENGINE_CONTRACT.md` | Contratos técnicos e histórico da engine. |
| `packages/echoweave/docs/ENGINE_GUIDE.md` | Manual de consumo da API pública. |
| `packages/echoweave/docs/QUICK_START.md` | Tutorial de consumo. |
| `packages/echoweave/README.md` | Apresentação, execução de exemplos e consumo do pacote. |
| `packages/echoweave/src/`, `packages/echoweave/tests/`, `packages/echoweave/examples/` | Implementação, provas e exemplos da engine. |
| `packages/origin-gates/src/`, `packages/origin-gates/tests/` | Consumidor real, cenários e testes de integração. |

Os caminhos são relativos ao monorepo e podem mudar; localize os equivalentes pelo checkout quando necessário. Se algum documento de apoio não existir, use código e testes disponíveis e registre somente a lacuna relevante. Não invente conteúdo de arquivos ausentes. O repertório não substitui a verificação da API real, nem exige que o agente possua documentação histórica externa.

**Precedência:** o prompt e as decisões explícitas vigentes do criador determinam a experiência a entregar; respeitar as instruções do repositório. A implementação e os testes atuais, em conjunto com o contrato vigente, são a base para verificar o que já existe. Divergências entre código, contrato e guia precisam ser investigadas e documentadas, não resolvidas por suposição. Este repertório orienta a evolução e pode ser superado por decisões posteriores justificadas. Propostas técnicas e conteúdo experimental não são automaticamente contratos nem cânone. Se o prompt não resolver uma questão criativa secundária, escolher uma alternativa reversível e identificá-la como experimental. Consultar o criador apenas quando a decisão realmente exigir sua autoridade, conforme a seção 2.2.

**Como consultar:** seção 2 para autonomia; seção 3 para o conflito entre reações (nova discussão); seção 4 para execução de eventos; seção 5 para papéis, referências e conhecimento; seção 6 para o inventário completo DT-01..48, AUT, EST, ENG e PROP; seção 7 para visão de longo prazo; seção 8 para manutenção e fontes. Não é preciso ler todos os detalhes históricos a cada pequena tarefa; para mudanças no núcleo, consultar os tópicos afetados e seus contrafactuais. Os exemplos de código desta discussão são conceituais, exceto quando explicitamente identificados como API vigente.

### Baseline histórica 0.9.1

- `packages/echoweave`, pacote `@echoweave/engine` 0.9.1; Origin Gates é consumidor separado. Um único interpretador para JSON e autoria TypeScript. Catálogo validado e congelado, referências concretas por mundo, consultas destacadas. O Portal TypeScript está em produção; JSON anterior é fixture. Outros cinco cenários preservados.
- Evento é uma ação admitida com condições, um outcome exclusivo sorteado por peso, operações sequenciais, feedback e emissões guardadas. Reações têm `on`, `when` e `operations`, não outcomes probabilísticos genéricos. Despacho síncrono por ocorrência e inscrições de relações, com avaliação do estado corrente; sem arbitragem genérica nem cascatas de emissão por reação. A ordem pode afetar resultados. Não alegar execução paralela ou rollback geral.
- Estados escalares de mundo, personagem, relação e composição. Papéis de composição resolvem para ocupante e capturam ID ao formar vínculos. Não existem referências simbólicas persistentes de cargo, observadores genéricos, trânsito real entre mundos nem sistema de conhecimento distribuído.
- Auditoria causal é diagnóstico; não é memória narrativa, persistência, replay ou controle de execução. Transferências e montagem têm garantias localizadas, não atomicidade universal. O agente deve verificar o checkout atual antes de assumir que estes limites ainda valem em versões posteriores.

## 2. Autonomia técnica e limites aprovados

**Diretriz:** preservar a saúde da arquitetura e a adequação semântica das soluções, não a imutabilidade da implementação atual. A engine pode e deve evoluir quando uma necessidade concreta revela uma abstração ausente, inadequada ou excessivamente especializada. Não exigir que o agente prove ser impossível implementar algo com a API atual antes de melhorá-la.

### Método e direção criativa aplicáveis às delegações

A metodologia aprovada é o **Desenvolvimento por Jornadas Narrativas com Autonomia Delegada**. O agente recebe uma experiência jogável a construir, investiga os mecanismos necessários, cria conteúdo experimental, implementa e testa os percursos e suas alternativas. A engine evolui quando a experiência revelar uma necessidade técnica. A jornada deve deixar uma base reaproveitável e evidências sobre gameplay, não apenas demonstrar uma funcionalidade isolada.

Origin Gates pretende oferecer um mundo reativo no qual o jogador constrói sua própria história. O conteúdo oferece circunstâncias, objetivos possíveis, mistérios, dificuldades e consequências, sem exigir uma sequência fixa de acontecimentos. Uma trajetória demonstrativa serve de teste, não de roteiro obrigatório. Preferir caminhos alternativos, escolhas com efeitos observáveis e consistência de mundo. A existência de uma campanha principal, seus finais e a identidade definitiva de cidades, personagens e artefatos continuam decisões criativas abertas; o agente pode inventar elementos experimentais sem convertê-los em cânone. O prompt específico fornece o escopo da jornada.

O precedente das relações usadas como armazenamento de estado mostra por que essa política importa: a v0.9.0 introduziu estados próprios e a v0.9.1 os integrou no Portal. O motivo interno que levou o agente às soluções anteriores não é conhecido; o episódio demonstra o risco de incentivar contornos semânticos para preservar uma API.

### 2.1. O que o agente pode fazer sem aprovação intermediária

- Criar conteúdos experimentais, ajustar valores provisórios, escolher estruturas de dados, nomes internos e soluções técnicas reversíveis.
- Estender e refatorar significativamente a EchoWeave quando a mudança possuir motivação concreta, melhorar a saúde do núcleo e preservar ou migrar conscientemente os contratos afetados. Mudança grande em linhas de código, por si só, não exige interrupção.
- Escolher qualquer proposta registrada no backlog, ou outra solução identificada durante a investigação, se for adequada à tarefa. O backlog é repertório de conhecimento, não lista obrigatória de implementação nem limite de criatividade.
- Reordenar etapas, corrigir débitos associados e substituir abstrações inadequadas, evitando dois interpretadores permanentes, duplicações de estado, mecanismos de exceção específicos de Origin Gates dentro da engine e complexidade preventiva sem benefício demonstrável.
- Tomar decisões criativas provisórias nos espaços delegados e registrar as suposições. Não alegar aprovação humana inexistente.

### 2.2. Quando interromper excepcionalmente

Se uma investigação revelar uma alteração fundacional cujo resultado mude o significado de narrativas já aprovadas, rompa contratos centrais sem migração proporcional, imponha um compromisso difícil de reverter, dependa de uma decisão criativa reservada ou ameace inviabilizar a entrega, o agente pode propor uma intervenção prioritária antes de continuar. A decisão de interromper depende do impacto, não da quantidade de arquivos modificados.

Nessa situação, apresentar uma única decisão objetiva, contendo: problema observado; por que uma extensão saudável seria preferível; alternativas e suas consequências; recomendação; escopo, regressões e possibilidade de reversão; o que poderá ser entregue caso a proposta não seja aprovada. Se aprovado, executar a melhoria e retomar o objetivo original. Se rejeitado, utilizar alternativa íntegra dentro dos limites aceitos, ou entregar a parte viável e documentar o bloqueio. Não esconder um contorno arquitetural como solução definitiva. Se não houver resposta e a ferramenta permitir continuar, avançar apenas nos trabalhos independentes e seguros; registrar o ponto pendente, sem presumir aprovação.

Evitar interromper por preferências de sintaxe, nomes, índices, estrutura de módulos ou outros detalhes reversíveis que o agente tem condições de decidir. O criador é o gargalo que queremos reduzir. Não criar commits, tags, publicações externas ou gastos sem autorização; preservar alterações preexistentes e manter uma referência recuperável da árvore. Reversibilidade via Git ajuda, mas não elimina custo de retrabalho, regressões semânticas ou risco para alterações não versionadas.

### 2.3. Protocolo de execução

Ler este repertório e as instruções, contrato, documentação e código disponíveis no repositório, conforme a seção 1. O registro completo de débitos está na seção 6 deste arquivo. Confirmar baseline. Identificar experiências prioritárias e contrafactuais. Implementar prova vertical e expandir por etapas coesas, deixando checkpoints recuperáveis e testando a fronteira pública. Ao atingir limite de escopo ou processamento, priorizar uma entrega funcional, não um conjunto incompleto de mudanças profundas. Manter relatório de capacidades implementadas, decisões, divergências, testes, limitações e roteiro manual; atualizar documentação de consumo quando afetada. Não confundir testes reportados pelo agente com testes independentes ou aprovação do criador.

Respeitar os limites de processamento e o modelo selecionado pelo operador. Não aumentar escopo artificialmente para consumir a franquia. O indicador principal é trabalho útil por intervenção humana, com qualidade e continuidade. Não assumir acesso a um modelo específico ou autorização para gastos adicionais.

## 3. Conflitos entre reações, decisões e operações reutilizáveis

**Origem:** discussão do criador em 05/12/2026, durante a revisão de conflitos e comportamentos reutilizáveis. **Estado:** proposta delegada para investigação, não implementada nem aprovada como gramática definitiva. Amplia DT-12 (regras concorrentes) e DT-19 (inscrições), relaciona-se com DT-06/09/16/29, ENG-02/03/06/07..11, PROP-01, AUT-06. Identificadores novos PROP-06 a PROP-09 são atribuídos neste registro para rastreabilidade; não implicam prioridade de execução.

### 3.1. Problema concreto

Um jogador ataca uma vítima. Um terceiro personagem tem amizade com a vítima e medo do jogador. A amizade pode motivar defesa, o medo pode motivar fuga. A mesma vítima pode ser objeto de amizade e mágoa por uma traição anterior; o terceiro pode preferir não arriscar a própria vida. São relações independentes, eventualmente conflitantes, não uma única intensidade global. A engine não deve presumir que amizade, medo e mágoa compartilham escala de utilidade, que todo medo impede defesa ou que toda amizade implica luta.

Na baseline 0.9.1 as reações elegíveis executam operações sequencialmente conforme a ordem das inscrições e as condições são reavaliadas no estado corrente. Uma reação pode escrever `hostileTo`, outra pode sobrescrever um campo ou produzir outro efeito. Não existe arbitragem genérica. Se ambas fizerem atribuições ao mesmo campo, a última escrita admitida pode prevalecer, mas isso NÃO é uma política universal de conflito: uma operação anterior pode já ter consumido recurso, movido personagem, causado dano ou emitido uma consequência. Nem a primeira nem a última reação é automaticamente a vencedora de toda decisão. A fuga, defesa e a IA de NPC são exemplos futuros, não comportamentos já disponíveis.

### 3.2. Dois modos de autoria (PROP-06)

Preservar o modo simples: uma reação que só precisa alterar estado, intensidade, conceder gratidão ou aplicar efeito claramente independente pode continuar contendo suas operações inline. Não exigir que cada mutação passe por um sistema universal de decisão. O modo simples conserva a semântica sequencial documentada, inclusive quando efeitos interagem; o autor assume a responsabilidade pelas condições e pela ordem. Não prometer que colisões são inofensivas ou que a engine pode desfazê-las. Se a exclusividade é requisito de domínio, usar arbitragem explícita ou outra solução comprovada.

Modo refinado opcional: separar motivação/intenção de execução. Relações e reações elegíveis contribuem para candidaturas de comportamento, que ainda não executam seus efeitos exclusivos. Um mecanismo de decisão reúne contribuições pertinentes, avalia compatibilidade e escolhe o comportamento (ou conjunto compatível) antes de aplicar operações. O agente pode modelar isto como ações/intents/decisões/planos ou outra abstração adequada. Não é necessário renomear todas as operações primitivas existentes.

Distinção proposta pelo assistente: `setState`, `damage`, `transfer` são transformações primitivas; `defenderAmigo`, `fugirDaLuta` são comportamentos compostos de domínio que podem ser descritos por operações. Tornar uma operação de alto nível reutilizável não obriga a tornar cada operação primitiva uma entidade concreta com ID no mundo. Separar definição reutilizável, proposta contextual e execução admitida. A sugestão do criador de operações customizadas de primeira classe permanece válida como alternativa a investigar (PROP-07). Preferir composição declarativa quando suficiente; extensões executáveis confiáveis são outra possibilidade, com contratos próprios de validação e efeitos. Não exigir callbacks de gameplay apenas por sintaxe.

### 3.3. Elegibilidade não é arbitragem (PROP-08)

O criador sugere AND, OR, intensidade, probabilidade e operadores personalizados para vincular uma operação a várias relações. Preservar a ideia sem congelar uma gramática. AND/OR combinam predicados/contribuições explicitamente definidos, não todas as relações do personagem ou todos os observadores do fato. Definir o conjunto considerado, tratamento de ausência, duplicatas e se o conjunto é vazio (não admitir uma ação por AND vazio inadvertidamente). Exemplos: defender exige amizade e proximidade; pode ser considerado por amizade OU dever institucional; medo pode ser veto, condição, penalidade ou motivação concorrente, conforme o conteúdo. OR pode admitir mais de um comportamento; não escolhe automaticamente um vencedor.

Políticas possíveis: prioridade explícita; veto; maior pontuação calculada; soma de contribuições positivas/negativas; combinação de intensidades normalizadas; sorteio ponderado entre alternativas admitidas; regra personalizada por contexto; fallback de não agir. Não comparar intensidades brutas de relações semanticamente diferentes por padrão. Pesos são relativos, não probabilidades absolutas; esclarecer normalização, empate, peso zero, ausência e amostras aleatórias inválidas. Evitar transformar personalidades e ideologias em um único escalar universal. Uma personalidade pode modificar a forma como motivações são interpretadas, não necessariamente o valor das próprias relações.

### 3.4. Agrupamento, compatibilidade e sequência

A arbitragem deve saber quais propostas realmente competem. Hipótese: grupo identificado pelo agente concreto, domínio da decisão (por exemplo, resposta imediata a uma agressão) e ocorrência/janela causal pertinente. Não disputar ações de personagens diferentes nem toda operação do mesmo trace indiscriminadamente. Defesa e fuga podem ser mutuamente exclusivas dentro da mesma decisão de postura; gritar por ajuda, informar uma testemunha ou aumentar medo podem coexistir com uma delas. Uma fuga posterior após mudança real de circunstância não é a mesma decisão que a resposta inicial. O conteúdo deve poder declarar exclusão/compatibilidade; não inferir conflito universal apenas porque operações escrevem a mesma propriedade ou porque têm nomes diferentes.

Uma implementação possível, não API proposta como definitiva:

```text
fato de agressão
  -> avaliar relações/contextos inscritos
  -> coletar candidaturas à decisão de resposta do NPC
  -> combinar critérios e contribuições por candidato
  -> selecionar comportamento(s) compatível(is)
  -> revalidar admissão e executar somente os efeitos admitidos
  -> produzir fatos resultantes, se a capacidade de cascatas existir
```

Definir quando uma coleta fecha, que estado observa (snapshot delimitado ou estado corrente), como operações imediatas interagem com coleta, ordem de processamento, empate, sorteio, revalidação após callbacks/RNG e se um novo fato abre outra decisão. Não manter duas engines ou dois contratos inconciliáveis de execução. Pode ser suficiente começar com um grupo explícito para um caso concreto. Não antecipar uma IA geral de agentes, scheduler concorrente ou detecção universal de conflitos. A fila de fatos proposta em ENG-11 não resolve arbitragem por si só; um despachante sequencial pode executar comportamentos incompatíveis antes de saber que competem.

### 3.5. Observabilidade e contrafactuais

Quando implementar, explicar e auditar candidatos, origem das contribuições (relações/estado/conhecimento), condições, exclusões, pontuação/pesos, RNG efetivamente utilizado, vencedor, recusas e efeitos efetivamente executados. Não executar candidato perdedor para descobrir seus efeitos; não emitir fato de ação que não aconteceu. Auditoria on/off não pode alterar resultado, ordem ou consumo de RNG. Definir política quando um candidato escolhido deixa de ser elegível, sem repetir custos ou pagamentos.

Provas recomendadas (escolher as pertinentes):

- Amizade forte e medo forte diante da mesma agressão: uma única resposta exclusiva, com efeito perdedor ausente; variação dos critérios altera a escolha.
- Amizade e mágoa com a mesma vítima coexistem; não confundir relações distintas nem presumir escalas comparáveis. AND/OR verificam critérios declarados, não qualquer relação do mundo.
- Empate e ausência de opção têm comportamento explícito; sorteio reproduzível com RNG injetado. Mudança da ordem de inscrição não deve inverter resultado quando a política promete independência de ordem (se ordem é critério deliberado, documentar).
- Dois NPCs respondem independentemente ao mesmo fato; efeitos compatíveis continuam possíveis junto ao comportamento escolhido. Uma reação inline simples continua funcionando sem arbitragem adicional.
- Nenhum dano, consumo de recurso ou movimento da alternativa rejeitada. Se a ação escolhida falha por falta de recursos ou alteração de contexto, não marcar sucesso indevido nem repetir efeitos parciais sem contrato.
- Nova agressão posterior pode causar nova decisão. Caso haja cascatas, limites causais não são reiniciados inadvertidamente por uma nova etapa de arbitragem; fatos históricos conservam autor e alvo reais.

### 3.6. Decisão a delegar

Não exigir esta infraestrutura na Cidade Esquecida se não houver conflito concreto. Uma jornada sobre justiça, reputação e personalidade (captura ou libertação de um fugitivo, versões divergentes de testemunhas) provavelmente é um bom caso, assim como aliados que desejam defender ou fugir numa expedição a um artefato protegido. O agente pode propor uma prova mínima, refatorar significativamente se isso for mais saudável, ou escolher mecanismo alternativo. Explicar diferença entre um protótipo deliberadamente simples e uma decisão arquitetural definitiva. O objetivo é conservar simplicidade para conteúdo trivial e oferecer expressividade explícita para conteúdo complexo.

## 4. Operações determinísticas, alternativas e efeitos combináveis

**Estado:** PROP-01/DT-39 já registrados no contrato 0.9.1; a mensagem de 05/12 reforça a necessidade e sua relação com arbitragem. PROP-09 acrescenta a investigação de grupos de efeitos compatíveis/exclusivos no contexto de decisões. Não confundir sorteio de outcomes de eventos com seleção de operações individuais: hoje um outcome exclusivo é sorteado e suas operações são aplicadas em sequência; reações não têm sorteio genérico. Operações não excludentes podem ser admitidas juntas sem implicar threads ou execução física paralela.

Exemplo: ataque admitido consome energia; sorteio exclusivo acerto/esquiva; acerto aplica dano e pode habilitar sorteio independente de sangramento; tentativa de agressão é fato observável mesmo na esquiva. Um evento de pagamento pode precisar transferir recursos e, só após sucesso, quitar compromisso. No Portal, `portalPaymentApplied` representa um fato guardado por `transferApplied`; o fato não é mera redundância, pois o contrato de transferência é exclusivo e protege a baixa do crédito. Investigar sequências locais para efeitos pertencentes à mesma ação, sem eliminar fatos de domínio que outros observadores legitimamente consomem.

Considerar fases obrigatórias, grupos exclusivos ponderados, chances independentes, dependências condicionais, efeitos compatíveis e/ou sequência declarativa reutilizável. Definir quando ocorre o sorteio, se condição é avaliada antes/depois de outros efeitos, se uma recusa impede consumo, se um custo pertence à tentativa ou ao sucesso, tratamento de efeitos parciais e interação com transferências/montagem exclusivas. Manter o caso trivial com um outcome legível e interoperável com JSON. Não transformar automaticamente todo evento numa árvore de fluxo arbitrária.

Contraprovas: recusa de transferência preserva saldo/crédito e não emite sucesso; cobrança aninhada não paga duas vezes; tentativa e acerto emitem somente fatos verdadeiros; dois sorteios independentes podem ambos ter sucesso; alternativas exclusivas não executam juntas; operações obrigatórias ocorrem exatamente conforme sua fase; RNG e diagnóstico determinísticos nos casos testados. Se houver cascata, distinguir efeito direto de efeito derivado e não ocultar ocorrência verdadeira. Alterar resultado público e feedback somente com migração consciente.

## 5. Referências simbólicas, papéis e conhecimento

### 5.1. Autoridade e motivação

O criador aprovou a metodologia por jornadas, a autonomia ampliada e a orientação de distinguir vínculos pessoais, institucionais e perspectivas individuais (05/12/2026). A nova proposta utiliza a analogia de captura de valor e indireção de C/C++ para expressar essas diferenças. A sintaxe com `&`, a possível unificação entre papéis e estados e a representação de crenças são **propostas delegadas**, não especificação fechada. Não foram implementadas nem testadas.

O contrato vigente (ENGINE_GUIDE.md, seção Composições, bindings e papéis; ENGINE_CONTRACT.md 0.4.1 e 0.9.0) estabelece que papéis pertencem a composições, têm categoria e zero ou um ocupante; sua resolução na criação de relações e bindings captura identidade concreta. Mudanças posteriores de ocupante não alteram referências capturadas. Estado genérico 0.9.1 é escalar, não armazena referências tipadas a instâncias. Não confundir estes limites atuais com as hipóteses abaixo.

### 5.2. Captura e indireção explícitas

Sintaxe meramente ilustrativa:

```text
atlantida#<rei>      // resolver e capturar a identidade do ocupante
&atlantida#<rei>     // armazenar referência ao papel, resolver quando necessário
```

Preservar a semântica da primeira forma para conteúdo existente. Na segunda, o vínculo armazena a identidade estável do proprietário concreto e do slot (papel/campo), não a identidade de seu ocupante atual. Quando uma condição ou operação precisa de um participante concreto, a engine resolve a referência. Uma sucessão modifica somente a fonte canônica, sem percorrer e transferir relações pessoais ou institucionais. A analogia com `&` é inspiração, não uma obrigação de reproduzir ponteiros de memória de C/C++.

A sintaxe de texto pode baixar para dados canônicos discriminados e helpers autorais tipados; não é obrigatório utilizar `&`, `< >` ou `[ ]`. Evitar localizar pelo ID de uma definição reutilizável ou confundir alias textual com identidade persistente. Uma referência deve distinguir o proprietário concreto, categoria esperada, slot e modo de captura/consulta. Qualquer extensão de identidade entre dimensões exige contrato explícito; IDs locais iguais não identificam a mesma entidade global.

### 5.3. Papéis e estado: alternativas abertas

Um papel pode ser entendido como um slot nomeado, tipado, mutável, que contém zero ou uma identidade de entidade. Uma propriedade de conhecimento pode ter representação semelhante, embora sua semântica não seja a de um cargo.

Alternativas para o agente avaliar: (A) manter papéis especializados e ampliar referências de estado; (B) compartilhar infraestrutura de slots/referências, preservando a abstração pública de papel; (C) modelar papel como estado especializado com contratos próprios. Não fundir abstrações somente por semelhança de armazenamento. Papéis podem futuramente conferir autoridade, permissões, comportamentos e garantias de ocupação. Uma crença ou variável comum não deve automaticamente conferir esses efeitos. Preferência preliminar do assistente: infraestrutura comum se útil, semânticas distintas até existir evidência para uni-las. A decisão é delegada.

Se estados passarem a aceitar referências, armazenar identidade concreta validada, não cópia mutável do objeto vivo. Um valor capturado não congela os atributos da entidade, apenas sua identidade. Distinguir ausência, vacância, referência inválida e entidade removida/morta segundo contrato explícito. Não transformar referência tipada em string arbitrária sem validação.

### 5.4. Fonte canônica e conhecimento local

O criador propõe que os slots armazenem valores concretos, não outros ponteiros, como primeira abordagem. A relação ou missão pode guardar um endereço simbólico; o slot apontado guarda uma identidade concreta. Isso evita cadeias arbitrárias de ponteiros de ponteiros, ciclos de resolução e dificuldades de compreensão. Consultas diretas à verdade institucional referenciam a composição que mantém o cargo; consultas à percepção de um comerciante referenciam o campo do comerciante ou uma composição explicitamente responsável pelo conhecimento compartilhado. Procedência estrutural não significa automaticamente conhecimento compartilhado: não usar fallback implícito para a composição criadora.

Exemplo ilustrativo, não API atual: `mercador#[reiConhecido]` e `&mercador#[reiConhecido]`. O primeiro captura o valor naquele momento; o segundo consulta o valor atualmente armazenado. O campo de conhecimento guarda Arthur até receber informação de que Edward sucedeu Arthur. Não precisa ser atualizado por uma sucessão em outra dimensão; sua desatualização pode ser intencional e narrativamente relevante. Se o comerciante ainda não sabe quem é o rei, modelar ausência de conhecimento explicitamente quando necessário.

| Origem | Captura na contratação | Consulta dinâmica na entrega |
|---|---|---|
| Cargo real de Atlântida | Rei real na contratação (Arthur) | Rei real na entrega (Edward) |
| Conhecimento do comerciante | Pessoa que o comerciante acreditava ser rei ao contratar | Pessoa que acredita ser rei na entrega, conforme informações recebidas |

Mudar o ocupante real não muda a crença. Atualizar a crença não muda o cargo. Nenhuma das mudanças reatribui participantes de fatos passados. Caso uma crença seja armazenada na composição de um comerciante, justificar que o conhecimento pertence efetivamente àquele coletivo e não meramente à origem de criação do NPC.

### 5.5. Implicações para gameplay e arquitetura

A propagação de informações deve ser uma consequência narrativa explícita e não uma sincronização global de valores. Uma notícia pode viajar por testemunhas, mensageiros, rumores ou outras regras futuras. Um NPC pode desconhecer uma sucessão, receber informação falsa ou atualizar sua crença posteriormente; essas situações permitem furtividade, mentira, reputação contextual e sociedades isoladas. Não presumir que o jogador conhece a verdade nem obrigar todos os NPCs a manter cópias de todo fato do mundo. Criar registros de conhecimento apenas quando houver necessidade narrativa.

Há duas noções de resolução que não devem ser confundidas: identidade simbólica de uma ponta de relação (qual cargo ou slot ela referencia) e ocupante efetivo quando uma ação necessita de personagem. Uma relação pessoal com Edward e uma relação institucional com o cargo ocupado por Edward podem coexistir. Unicidade e identidade da relação devem respeitar essa distinção. Fatos históricos e auditoria devem preservar quem efetivamente participou; referências dinâmicas não devem reescrever o passado. Definir resolução consistente dentro de operações materiais, revalidação diante de mudanças, cargos vagos, filtros, índices e tratamento de ambiguidade. Indireção elimina migração em massa conceitualmente, mas não garante por si só custo de consulta melhor; avaliar empiricamente. Evitar cadeias de indireção arbitrárias inicialmente, sem proibir futuras evoluções justificadas.

### 5.6. Provas recomendadas quando a capacidade for necessária

- Uma missão pessoal e outra ligada ao cargo são criadas enquanto Arthur reina; após Edward assumir, uma exige Arthur e a outra Edward, sem recriação dos vínculos.
- Um comerciante não informado continua acreditando em Arthur; quando recebe uma notícia, somente sua crença é atualizada, e somente vínculos dinâmicos à crença passam a resolver Edward.
- Uma relação pessoal e uma institucional coexistem mesmo quando resolvem para a mesma pessoa; a sucessão preserva suas identidades e intensidades.
- Dois proprietários com papéis homônimos permanecem distintos; vacância, ausência de conhecimento, referências inválidas e mudanças durante uma operação têm comportamento definido e diagnosticável.
- Uma ação anterior conserva seus participantes na auditoria após sucessão e atualização de crenças. Conteúdo legado continua usando captura concreta.

### 5.7. Orientação para EXP-004 e delegações posteriores

Esta seção e as propostas da seção 6 são a referência suficiente para avaliar a questão; não há aditivo externo a consultar. O agente não tem obrigação de implementar a sintaxe sugerida ou resolver antecipadamente papéis, crenças e propagação de informação. Pode escolher uma solução provisória semanticamente saudável, uma refatoração abrangente ou uma solução alternativa fundamentada. Caso a jornada não exija essa capacidade, mantê-la no repertório para jornadas sociais ou institucionais posteriores. Não forçar presença de uma sucessão na Cidade Esquecida (jornada experimental de exploração, portais, continuidade e pistas sobre uma localização lendária única) apenas para justificar a proposta. A cidade, Atlântida, Arthur e Edward são exemplos, não novas definições canônicas.

A autonomia técnica ampliada já aprovada permanece vigente: refatorar quando a solução for arquiteturalmente mais saudável, preservar/migrar contratos relevantes, justificar decisões, registrar checkpoints e testar. Interromper excepcionalmente por mudança fundacional controversa ou impacto relevante na direção aprovada, não apenas pela quantidade de linhas. Não transformar uma limitação existente em obrigação de usar um mecanismo semanticamente inadequado.

**Estado do registro:** proposta aberta, sem implementação na baseline. Implementação, sintaxe definitiva e eventual unificação de papéis com estados continuam delegadas à investigação contextual.


## 6. Registro consolidado de débitos e propostas anteriores

**Prioridade:** P1 = avaliar antes/ao ampliar a capacidade afetada; P2 = melhorar quando o uso justificar; P3 = acabamento. **Estado:** resolvido no escopo, parcial, aberto, acompanhar, proposta. Um risco futuro P1 não exige corrigir tudo antes do próximo experimento; exige não ampliar o risco inadvertidamente.

### 6.1. Revisão dos débitos existentes

| ID | Estado atualizado / limite remanescente | Prioridade |
|---|---|---|
| DT-01 — registro e índices | Resolvido nos caminhos oficiais de criação; não garante invariantes contra acesso interno indevido. Novas fábricas devem manter registro, mapa e inscrições coerentes. | Encerrado no escopo |
| DT-02 — contexto especializado de missão | Parcial: parâmetros, bindings, procedência, contextos tipados, seleção de composição; legado de missão ainda existe. | P1 quando migrar legado |
| DT-03 — operações/condições especializadas | Parcial: `adjustRelation`, transferências, montagem, estado e expressões genéricas disponíveis; `spawnTarget`, `missionStatus`, `attributeReward` e outros mecanismos legados permanecem. | P1 no caso concreto |
| DT-04 — reatividade de missões | Parcial: fatos independentes já existem; cenário 02 ainda precisa de `world.react`. | P1 junto a DT-11/19 |
| DT-05 — relações de primeira classe | Resolvido no escopo de reputação/amizade e registro canônico. Estado próprio evita sobrecarregar relações (ver DT-35). | Encerrado no escopo |
| DT-06 — atomicidade | Parcial: registro/montagem preparados, transferência com preflight, escrita de estado valida campo. Sem rollback de operação anterior, reação posterior ou cadeia inteira. | P1 antes de cascatas/efeitos compostos |
| DT-07 — validação semântica | Parcial: catálogo validado, schemas, tipagem, referências e seleção de proprietários; contexto dinâmico exige validação na execução. Rever política de intensidade inicial saturada vs erro apenas se necessário. | P1 |
| DT-08 — consultas lineares e histórico | Acompanhar: `relationTotal`, busca de candidatos, `query.compositions` e `matchingComposition` fazem varreduras. Sem gargalo demonstrado; medir antes de indexar. | P2 |
| DT-09 — cascatas/ciclos | Aberto quando introduzir cascatas. Deduplicação atual por ocorrência/par inscrito não protege fatos novos derivados. Proposta ENG-07..11. | P1 para EXP-004 |
| DT-10 — ciclo de vida das referências | Parcial: identidade concreta e procedência; sem contrato de remoção, arquivamento, desativação geral, referências penduradas ou restauração. Mortos permanecem registrados. | P1 na remoção/persistência |
| DT-11 — unificação de missão e fatos | Aberto: migração cenário 02 deliberadamente adiada; preservar spawn, repetição, simultaneidade, faixas de reputação, recompensa, IDs e comportamento público. | P1 quando migrar |
| DT-12 — regras concorrentes | Aberto: estado observado sequencialmente, ordem pode afetar consequências; não há arbitragem genérica. | P1 na propagação, P2 fora dela |
| DT-13 — atores independentes | Parcial: API aceita NPC como ator; provas de terceiros e executor distinto. Sem IA/agendas/decisão autônoma. | Evolução futura |
| DT-14 — persistência e mundos procedurais | Capacidade futura: mundos isolados em memória, variantes escolhidas na preparação; não há save, identidade durável ou trânsito entre mundos. | P1 quando exigir continuidade |
| DT-15 — inspeção/auditoria | Resolvido no escopo original: causalidade, snapshots, exportação e painel. Escritas de estado agora auditadas. Não é replay. | Encerrado no escopo |
| DT-16 — falhas/mutação segura | Parcial: distinguir recusa material de configuração inválida; validações localizadas e reentrância protegida em percursos específicos; sem transação universal. | P1 junto a DT-06 |
| DT-17 — independência de JSON | Resolvido: registro independente, autoria TypeScript opcional, interoperabilidade, Portal autoral de produção. | Encerrado no escopo |
| DT-18 — ponto de mutação observável | Parcial: fábricas e setters canônicos, estado narrativo auditado. Não assumir cobertura de qualquer escrita interna ou futura. Caminho de transição será necessário para observadores. | P1 antes de reatividade |
| DT-19 — fonte de inscrições | Aberto: reações seguem inscritas por relações, composição de acordo usa vínculo auxiliar. Avaliar outras fontes quando houver utilidade demonstrada. | P1 em expansão do despacho |
| DT-20 — custo/reprodutibilidade de auditoria | Parcial: retenção, trace e RNG injetável, paridade on/off nos percursos testados. Sem replay completo, custo e filas ainda demandam medição. | P2 / P1 em cascatas |
| DT-21 — legenda cortada | Problema histórico de UI social; sem revalidação de resolução. | P3 |
| DT-22 — falha na preparação de diagnóstico | Risco histórico não encerrado: captura/snapshot pode falhar antes/depois de mutação. Não confundir com falha de consumidor isolada. | P1 quando exercitar falhas |
| DT-23 — entrega assíncrona/observadores recursivos | Aberto: buffer retido limitado não limita microtasks pendentes; consumidor pode registrar novamente. Diferente de cascatas narrativas DT-09. | P2/P1 em escala |
| DT-24 — inspetor | Acompanhar: reconstrução, foco, recortes de retenção, ruído e motivos incompletos. Sem novo defeito demonstrado. | P2 |
| DT-25 — extensões, tempo, memória | Parcial: adições de definições em momentos permitidos e estado local. Sem substituição/remoção, mods, tempo narrativo, memória persistente, conhecimento distribuído. | Futuro conforme demanda |
| DT-26 — fronteira de pacote | Resolvido no escopo: imports públicos, separação de workspaces, testes do consumidor; renomeação preservou fronteira. | Encerrado no escopo |
| DT-27 — agrupamento causal | Resolvido para montagem programática e operação de composição auditada. Não há agrupamento arbitrário nem controle de cadeia independente da auditoria. | P2 residual / DT-09 |
| DT-28 — ocupação espacial | Parcial: montagem valida terra/ocupação prevista; política de spawn posterior e reserva de tiles não completa. Não inferir correção pelo Portal estático. | P1 em spawn dinâmico |
| DT-29 — reentrância e identidade | Parcial: revalidação após RNG protege montagem e transferências nos casos exercitados; estados independentes e bindings tipados. Sem proteção universal, IDs não globais. | P1 em novas etapas/efeitos |
| DT-30 — papéis e vínculos | Parcial: resolução mutável de ocupante, captura de ID concreto preservada; falta relação com identidade de cargo e comportamento institucional. Ver ENG-01/02/06. | Evolução futura |
| DT-31 — participantes/regras | Parcial: categorias e referências autorais/inscrição verificadas; ainda não há contexto estático completo para participantes dinâmicos nem tipagem de endpoints por definição em toda a API. | P1 em novas inscrições |
| DT-32 — sobreposição visual | Problema histórico no painel de auditoria; não houve prova específica de resolução. | P3 |
| DT-33 — consultas públicas | Resolvido no escopo: snapshots readonly; ampliação por recursos, interações, candidatos, composições, estado. UI do Portal usa API pública. | Encerrado no escopo |

### 6.2. Novos débitos e melhorias identificados desde a consolidação anterior

| ID | Natureza e estado | Evidência / próximo critério de revisão |
|---|---|---|
| DT-34 — ações especializadas e emissões divergentes | Débito aberto, P1 para EXP-004 | `attack`, `quayAttack`, `patrolAttack`, `portalClear` repetem partes do combate e têm diferentes guardas/fatos. `portalClear` emite morte + resolução local, mas não tentativa; ataque legado pode não emitir morte. Um meio alternativo de matar/resolver pode não acionar o observador correto. Risco de integração, não defeito observado no cenário isolado. Provar ação comum e consequências distintas; não substituir todos os ataques indiscriminadamente. |
| DT-35 — intensidades usadas como status | Parcial, P2 | 0.9 resolve `portalAgreementState` em enum no acordo, 0.9.1 integra em produção. Salinas ainda usa `patrolDuty`/`patrolCredit`; outros vínculos sem reação podem ser legítimos. Migrar por necessidade, não eliminar `relationTotal` ou toda intensidade. |
| DT-36 — compromisso identificado pela dupla | Aberto, P1 ao exigir múltiplos | Salinas permite um por guia/executor por visita; Portal um por posto/executor mesmo com estado independente. Vínculo único, `isMissing` e `matchingComposition` singular mantêm regra. Estado próprio resolve armazenamento, não seleção. Identificar acordo específico sem ambiguidade antes de permitir repetição/múltiplos. Painel `[agreement]` assume unicidade. |
| DT-37 — procedência não identifica o sujeito exato | Risco de generalização, P1 em cenário complexo | Portal compara composição criadora do alvo, não binding do obstáculo concreto. Com um obstáculo elegível por margem funciona; outro membro atacável da mesma composição poderia indevidamente satisfazer uma regra que ouça morte/resolução. Exigir contraprova com duas entidades da mesma origem e sujeito distinto; não tratar procedência como pertencimento ou alvo. |
| DT-38 — fatos/inscrições pouco expressivos | Melhoria P1 EXP-004 | Tipos de fato são strings, contexto básico ator/alvo, despacho por tipo exige filtros em `when`. Falta declaração autoral de fatos e rastreabilidade produtor/consumidor; filtros de inscrição ainda não existem. Avaliar ref tipada e inscrição contextual sem impor acoplamento direto entre emissor e observadores. |
| DT-39 — emissão intermediária para completar operação | Melhoria P1 se alterar outcomes | `portalPaymentApplied` liga transferência e baixa de status; outros recibos equivalentes. Fato pode ser legítima ocorrência observável, não removê-lo só por reduzir linhas. Exclusividade de `transfer`/`instantiateComposition` e RNG exigem garantias de admissão e sucesso. Se usar sequência local, provar recusa preservando saldo/crédito e reentrância; ver PROP-01. |
| DT-40 — vínculo schema/proprietário manual | Melhoria P2 | `stateAt(owner, schema)` exige fornecer schema; inferência de propriedades vem do schema informado, não necessariamente da definição real do proprietário dinâmico. Validação runtime protege usos detectáveis, mas TS não garante todas as combinações. Avaliar inferência a partir de definição/seleção conhecida, sem referência implícita a uma instância arbitrária. |
| DT-41 — expressões de estado incompletas | Melhoria P2 | Estado numérico tem `isEqual/set/increment`; `atLeast/atMost` existem para valores relacionais, não campos genéricos. `eq` canônico foi implementado; igualdade de referências tem `isEqual/isDifferent`. Ampliar operadores quando necessários, não criar linguagem universal. |
| DT-42 — referências e contexto autoral | Melhoria P2 | `relationTotal(obstruction,'target',target)` usa string de ponta e ref importada de participante; ambiguidade cognitiva. `actor/target/currentRelation/...` são marcadores simbólicos resolvidos em runtime, não instâncias globais. Investigar contexto explícito de callback, nome de argumento e/ou objeto tipado de ponta, equilibrando verbosidade. Ainda há strings em fatos, `passageSymbols`, alguns vínculos e vocabulário de domínio; não reabrir autoria inteira. |
| DT-43 — cobertura da autoria e IDs | Melhoria P2 | 0.9 resolveu parâmetros homônimos e escopos por pai; papéis/facções/ofertas ainda usam forma canônica; nem todo campo tem referência direta. IDs locais mudam se mover declaração; IDs públicos explícitos preservam contratos. Coletor segue apenas handles diretos, não todos os observadores por significado; sem mapa de origem TS. Melhorar quando o conteúdo crescer. |
| DT-44 — enum não impõe transições | Limitação consciente P2 | Schema restringe valores, não proíbe `active → paid` por regra inválida. Portal garante fluxo por `when`, não máquina de estados universal. Avaliar invariantes explícitos se conteúdo futuro exigir; não introduzir FSM preventivamente. |
| DT-45 — conteúdo/apresentação especializados | Melhoria P2 | Painéis do Cais/Salinas/Portal conhecem nomes, valores e textos do domínio; Portal consulta status público e não replica estado, mas continua específico. Gate, posto e técnico usam categoria personagem/HP fictício não atacável. Hostilidade visual não é IA. Futuras entidades de item/objeto ou UI genérica precisam de caso concreto. |
| DT-46 — escala, bundle e validação de navegador | Acompanhar P2/P3 | Vite avisa tamanho do JS principal (362,02 kB gzip 0.5; 367,59 em 0.7/0.8; 369,67 em 0.9; 372,48 em 0.9.1). Não há gargalo demonstrado. Testes sem Phaser e revisão manual confirmam percursos, não automação completa de teclado/canvas. Não justificar refatoração de bundle sem medir. |
| DT-47 — documentação de consumo | Melhoria P2 | Quick Start acompanha arquivo completo executável, não tutorial passo a passo desde arquivo vazio. Guia conceitual não é catálogo exhaustivo de API, condições/operações, erros ou exemplos extensos. Alguns links apontam ao monorepo, não ao tarball isolado. Política AGENTS e prova de consumidor reduzem risco de drift; aperfeiçoar junto às evoluções ou publicação efetiva. |
| DT-48 — comandos e falhas fora da associação | Risco conhecido P1 em novos produtores | `world.command` revalida `when/conditions`, mas não procura vínculo de `interactions`; consumidor confiável pode pedir evento não oferecido pelo alvo. Novo meio de resolver problema precisa declarar condições adequadas. Preservar distinção comando explícito vs `interact` e testar produtores genéricos sem inferir autorização só pela definição. |

As novas entradas são desdobramentos de observações da conversa e dos relatórios, não 15 bugs confirmados. A prioridade é revisar somente o subconjunto afetado pelo próximo experimento. Nenhuma regressão impeditiva foi relatada nos testes manuais 0.9.1.

### 6.3. Registro das propostas AUT / EST / ENG

Preservar IDs discutidos, ainda que uma mesma necessidade apareça em DT. Não criar sistemas paralelos para cada proposta.

| ID | Proposta original | Situação na 0.9.1 |
|---|---|---|
| AUT-01 | Parâmetros como objetos tipados reutilizáveis | Implementado: `parameter`, `.bind`, `.captured`, `.external`. |
| AUT-02 | Comparações nos objetos autorais | Implementado parcialmente: identidade, intensidade, total, igualdade de estado. DT-41. |
| AUT-03 | Métodos auxiliares de operações | Implementado parcialmente: `stateAt` set/increment, `adjustRelation`, `instantiate`; não cobrir toda gramática preventivamente. |
| AUT-04 | Escopos autorais hierárquicos | Implementado para personagem/relação/composição; IDs locais determinísticos. |
| AUT-05 | Binding tipado com proprietário | Implementado nos helpers e verificação de inscrição, seleção atualmente por bindings de personagem. |
| AUT-06 | Predicados customizados durante gameplay | Reservado; não implementado. |
| EST-01 | Estado genérico de primeira classe | Implementado. |
| EST-02 | Schemas, tipos, iniciais, validação runtime | Implementado para escalares; não esquema universal. |
| EST-03 | Inferência e autocomplete | Implementado; DT-40 limita inferência de proprietário. |
| EST-04 | Comparações/alterações tipadas | Parcial; DT-41. |
| EST-05 | Estado de várias categorias | Personagem/relação/composição/mundo implementados; papéis ainda não possuem estado próprio. |
| EST-06 | Computed values | Reservado. `relationTotal` é agregação consultada, não dependência reativa automática. |
| EST-07 | Observadores de transição | Reservado. |
| EST-08 | Fatos a partir de transições | Reservado. Guardas de emissão de evento atuais não são observadores genéricos. |
| EST-09 | Bibliotecas independentes de reatividade | Investigação reservada; Redux independente de React; Pinia ligado ao ecossistema Vue; `@vue/reactivity` alternativa. Nenhuma escolhida ou integrada. |
| EST-10 | Ordem, propagação e ciclos reativos | Reservado; correlacionado a ENG-07..11 e DT-09. |
| ENG-01 | Relação com papel independente de ocupante | Reservado; comportamento atual captura ID concreto. |
| ENG-02 | Definições reutilizáveis de papéis/comportamentos | Reservado. |
| ENG-03 | Inscrições de reação com contexto | Reservado. |
| ENG-04 | Igualdade numérica canônica | Implementado `compare.eq`. |
| ENG-05 | Unificar ataques por fatos/contexto | Reservado; DT-34. |
| ENG-06 | Composição de múltiplos papéis | Hipótese derivada; reservada. |
| ENG-07 | Reações emitem fatos | Reservado. |
| ENG-08 | Cadeias causais de execução | Reservado; auditoria já correlaciona traces, não é controle de execução. |
| ENG-09 | Limite configurável por reação concreta | Hipótese: padrão 1 por cadeia; não aprovado como semântica definitiva. |
| ENG-10 | Orçamento global de processamento | Hipótese de proteção adicional. |
| ENG-11 | Fila ordenada com autoria/contexto/diagnóstico | Hipótese preferida para evitar recursão de pilha. |
| PROP-01 | Operações obrigatórias, sorteios exclusivos/independentes e condicionais | Sugestão do criador após EXP-A02, reservada no contrato 0.9.1. DT-39. |
| PROP-02 | Contexto autoral recebido por argumentos de callback | Sugestão do criador após EXP-A02, reservada; DT-42. |
| PROP-03 | Campos aninhados, referência armazenada, inicialização parcial | Extensão potencial do schema, adiada. |
| PROP-04 | Identidade própria de itens/objetos não-personagem | Capacidade candidata, não definida. |
| PROP-05 | Travessia física e continuidade entre regiões/dimensões | Reservada na 0.9.1. A 0.10.0 implementa a travessia entre mapas do mesmo mundo, conforme seção 9. |

### 6.4. Racional das propostas ainda abertas

#### Fatos e cascatas (ENG-03/05/07..11)

Pergunta original: como fazer uma ação comum produzir consequências diferentes sem especializar sua definição para cada situação? Uma morte pode interessar ao portal, a um contrato de caça, a um amigo ou a uma religião. A ação deve conhecer o efeito que causa, não todos os consumidores narrativos. Filtros de inscrição por ator/alvo concretos, opcionalmente procedência ou papéis quando suportados, reduzem testes repetidos e podem melhorar escala. `on` contextual é hipótese; não declarar todos esses campos antecipadamente.

Uma reação pode reconhecer `characterDied` como `portalProblemResolved` e outras reações podem consumir o fato derivado. Em alguns casos, filtros diretos bastam sem fato intermediário. A ideia do criador é registrar fatos de cada linha causal e impedir repetição ou permitir número configurável (padrão 1). A ressalva: repetir **tipo** de fato pode ser legítimo (morte de A causa morte de B e C). Tipo+participantes também não resolve toda identidade. Preferência discutida: limitar execução por reação concreta + instância inscrita dentro de uma cadeia, com orçamento global e diagnóstico. Precisar a distinção ramo/cadeia inteira, quais ocorrências contam, se recusas contam, ordem e tratamento de exceções. Um limite por inscrição sozinho não garante terminação se novas inscrições são criadas. Uma morte realmente ocorrida não deve ser ocultada só por limite; limitar antes de executar efeito adicional, distinguir processamento interrompido de fato inexistente. Não confundir deduplicação do mesmo objeto Fact com idempotência de domínio. Fila explícita (em vez de recursão JS), ordem determinística, preservação de autor/alvo e causa; auditoria ligada/desligada não altera resultados. A emissão de fato de morte deve refletir transição real, não todo ataque. Dano repetido de 10% da vida máxima ilustrava limite 10; não é dano periódico nem 10% da vida restante, e a condição de sobrevivência pode encerrar antes.

#### Estado e reatividade (EST-06..10, PROP-03)

Estado armazenado ≠ derivado ≠ observador. Exemplo: componentes reparados são estados reais; acesso ao portal é derivado; anúncio é reação à transição. Evitar duplicar variável derivada mutável. Estado alterado por ataque, veneno ou acidente poderia emitir fato sem exigir que cada ação declare a mesma consequência; preserva causa/autoria. Mudança de ocupante também pode desencadear sucessão. Definir antes/depois, igualdade, fronteira de confirmação, ordem, reentrada e ciclos. Preferência discutida por caminho controlado de mutação e emissão/fila comum, não biblioteca externa por antecipação. Redux/Pinia/Vue foram inspiração, não dependência decidida. Funções puras por contrato não são automaticamente puras por tipagem. Estados aninhados, referência e defaults exigem semântica, não fallback de erro de grafia.

Estado do mundo atual vale para **uma partida**. Uma flag `atlantisDiscovered` poderia modelar condição local; para garantir Atlântida única por save e em várias dimensões será necessário um escopo persistente/identidade durável. Posse de fragmento/capacete único exige distinguir fato de conhecimento (`knowsAboutHelmet`) de propriedade exclusiva de item concreto; booleano por personagem pode duplicar o único artefato. Recursos fungíveis continuam sujeitos a transferência, não manipulação arbitrária por estado.

#### Papéis e instituições (ENG-01/02/06)

Preservar dois vínculos: soldado pessoalmente leal a Arthur continua leal a Arthur deposto; soldado subordinado ao cargo rei segue Edward quando este ocupa o trono. Papel atual é referência resolvida para ID concreto, não entidade institucional. Proposta: identidade da instância do cargo separada de definição reutilizável de papel e ocupante. Relações podem conectar cargos, entidades e eventualmente outros cargos, sem duplicar ou transferir artificialmente relações pessoais. Comportamentos do cargo exercidos pelo ocupante, não copiados permanentemente para personagem; perda do cargo remove capacidade institucional sem apagar vínculos pessoais. Definir cargo vago, papéis múltiplos, conflitos, ordem de sucessão, legitimidade, identidade de dois reinos e atribuição histórica. Usar cenário de deposição/sucessão como prova possível, não implementar antes de necessidade. Sem promessa de que a nova semântica de papel já exista.

#### Execução de eventos (PROP-01) e autoria (PROP-02, AUT-06)

Outcomes atuais são alternativas exclusivas ponderadas; mesmo um resultado passa pelo RNG. O autor quer representar operações sempre executadas, alternativas exclusivas, sorteios independentes ou condicionais, reduzindo duplicação/fatos artificiais. Exemplo conceitual: energia sempre consumida, dano só no acerto, sangramento probabilístico após acerto, tentativa de agressão observável mesmo em esquiva. Definir fases, recusa e material: se falhar transferência, o status não pode ser quitado; se RNG reentrar, revalidar antes de efeitos irreversíveis. Não confundir fato legítimo com controle local. Investigar junto ao problema concreto, sem criar pipeline arbitrário antecipadamente.

`relationTotal` evidencia diferença entre ponta e participante do contexto. Callback de autoria poderia fornecer refs simbólicas permitidas de acordo com evento/reação; avaliar legibilidade e segurança comparadas a imports. Não executar durante gameplay só para ter sintaxe elegante. Métodos `.isEqual` geram dados porque TS não permite sobrecarregar `===`/`>` para construir AST. Predicados customizados seriam extensão distinta: registro por ID, contexto de consulta, resultado, exceção, determinismo, serialização e auditabilidade; readonly não garante ausência de closures, RNG ou efeito colateral. Não implementado.

#### Outras capacidades narrativas de longo prazo

Economia completa, preços/estoque/consumo, inventário de itens singulares, conhecimento/percepção/rumores, agentes e companheiros autônomos, geração procedural de comunidades/dimensões, continuidade espacial, identidade entre saves e mods. São direções ou hipóteses, não bugs da versão aprovada. A geração atual seleciona uma variante e monta conteúdo em mapa local; não é gerador final. A auditoria técnica jamais deve substituir memória narrativa. Testar utilidade e diversão, não só elegância da gramática.

### 6.5. Evidências e política de fechamento

As entradas da seção 6 incorporam as observações dos experimentos EXP-001, EXP-002, EXP-003, EXP-A01 e EXP-A02, a consolidação 0.9.1 e as discussões técnicas até 05/12/2026. O estado de cada entrada é registrado nesta própria tabela; não é necessário recuperar seu inventário de origem. Algumas observações (ex.: DT-37, DT-40, DT-44) são riscos/limitações identificados em análise, não testes que demonstraram bugs. Não fechar débitos por falta de menção em relatório novo. Revisar somente os IDs afetados a cada experimento e anotar evidência/escopo. Não transformar este inventário em prompt de implementação global.

## 7. Visão arquitetural de longo prazo (registro histórico de 22/11/2026)

### 7.1. Ambição original

Origin Gates é o primeiro jogo e a prova prática de uma engine narrativa potencialmente reutilizável por jogos distintos. A ambição do criador é que conteúdo declarativo possa ser criado, compartilhado e modificado por terceiros, sem depender da implementação gráfica original. A hipótese inicial de Rust com interfaces C e WebAssembly permitiria integração com tecnologias além do ecossistema JavaScript. Foi conscientemente despriorizada para reduzir complexidade e acelerar a produção do jogo em TypeScript. Não há promessa de migração, cronograma ou ganho de desempenho sem medidas.

### 7.2. Princípios

- Engine fornece mecanismos e contratos; conteúdo fornece significado narrativo. Identidade, estado, relações, fatos, papéis, composições e regras não dependem de desenho, DOM ou marca do jogo.
- Preferir dados declarativos e serializáveis quando úteis; código confiável pode gerar definições e executá-las através dos contratos. Não presumir que todo comportamento seja expressável em JSON.
- Consultas ao estado atual, auditoria e fatos narrativos têm responsabilidades distintas. Diagnóstico não é memória de gameplay nem protocolo de sincronização.
- A independência do contrato público vale mais que a linguagem de implementação. Uma eventual implementação em Rust deve preservar semântica e demonstrar equivalência; C/WASM são possibilidades, não universalidade automática.
- Escolher a solução mais simples que atende a necessidade presente; entre alternativas de custo equivalente, preferir a que preserva a visão. Não criar abstrações sem consumidor concreto.

### 7.3. Separação conceitual a considerar futuramente

| Responsabilidade | Possível fronteira futura |
|---|---|
| Núcleo narrativo | Identidade, registros, regras, fatos, relações, papéis e composições. |
| Sistema espacial | Posição, distância, adjacência, colisão, navegação, transformação de coordenadas; independente do renderer. Pode participar de regras e operações narrativas. |
| Apresentação | Phaser/Canvas/WebGL ou outros ambientes; desenho, input, áudio e UI. |
| Conteúdo | Dados e regras particulares de cada jogo, incluindo configuração dos componentes. |

Coordenadas que influenciam condições são estado funcional, não meramente metadados visuais. Futuras extensões devem validar e alterar estado por mecanismos controlados, mantendo causalidade e integridade. Metadados passivos (sprites, áudio etc.) podem ser categorizados por contratos oficiais ou customizados; não se aprovou schema, registro de extensões, callbacks ou mutabilidade genérica. O sistema espacial atual permanece no núcleo na 0.4.2. Dois workspaces agora; extração espacial e adaptador Phaser reutilizável somente quando justificadas.

### 7.4. Possibilidades de produto

Distribuição inicial: jogo web publicado em site normal. Uma implementação TypeScript independente de ambiente já pode, em princípio, ser executada no navegador e em runtimes de servidor compatíveis; isso não constitui validação de portabilidade atual nem protocolo multiplayer. Hipóteses posteriores: saves remotos por conta, mundos offline procedurais, dimensões online mantidas por servidor, visitas a mundos compartilhados, catálogo de jogos/modificações, criação e reaproveitamento de conteúdo pela comunidade e extensões oficiais ou de terceiros. A loja/catálogo, pagamentos, publicação por URL de repositório e distribuição comunitária são ideias, não requisitos.

Compartilhar a engine não basta para sincronizar mundos. Persistência, versões de dados/regras, aleatoriedade, autoridade do servidor, concorrência, segurança, permissões e integridade precisam de projetos próprios. JSON declarativo e código de extensão não possuem o mesmo modelo de confiança; execução de terceiros requer isolamento e política de segurança, não autorização automática por URL pública.

### 7.5. Prioridades e limites

**Referência histórica (0.4.2, não instrução vigente):** TypeScript, dois npm workspaces, dependência unidirecional, API pública exclusiva, consultas tipadas mínimas, composição dos três cenários, preservação de comportamento, independência de Phaser/DOM do núcleo. Naquele estágio, a extração do sistema espacial ou renderer não era prioridade. A decisão pode ser revista conforme a necessidade concreta e a autonomia da seção 2.

**Futuro, sob demanda:** extensibilidade comportamental e dados categorizados; arquitetura espacial destacável; adaptadores especializados; persistência e execução cliente/servidor; segurança de extensões e multiplayer. Rust/WASM somente se requisitos concretos e custo-benefício justificarem. Plataforma comunitária de longo prazo.

A visão histórica desta seção não é um requisito de produto nem uma limitação à autonomia atual. O registro de débitos encontra-se na seção 6. Não converter visão em dívida técnica pela mera ausência de um recurso. O objetivo imediato é sustentar um Origin Gates jogável e interessante.


## 8. Manutenção do repertório e rastreabilidade

**Entradas acrescentadas na revisão 1.0, preservadas na revisão 1.1** (todas abertas/delegadas na baseline):

| ID | Discussão | Relação com registro histórico |
|---|---|---|
| PROP-06 | Modo inline preservado e modo opcional de coleta/arbitragem | DT-12/19, seção 3.2 |
| PROP-07 | Operações/comportamentos reutilizáveis de primeira classe; distinção entre definição, intenção e execução | DT-03/12, AUT-03/06, seção 3.2 |
| PROP-08 | Combinação de critérios AND/OR, pontuação, prioridade, sorteio, política customizada | DT-12, seção 3.3–3.5 |
| PROP-09 | Grupos de efeitos compatíveis/exclusivos e integração com execução de eventos | PROP-01, DT-06/39, seção 4 |

DT-12 permanece aberto; esta revisão detalha o problema, não o encerra nem o converte em requisito imediato. As referências simbólicas da seção 5 ampliam DT-30, ENG-01/02/06 e PROP-03. Os IDs históricos DT-01..48, AUT-01..06, EST-01..10, ENG-01..11 e PROP-01..05 permanecem intactos. As prioridades históricas que mencionam EXP-004 (jornada de exploração chamada A Cidade Esquecida) são condicionais às necessidades da jornada atual, não mandato de implementação. A metodologia vigente, descrita na seção 2, permite combinar temas correlacionados quando isso favorecer a experiência jogável e a saúde da engine. A visão 0.4.2 da seção 7 é histórica; não substitui a baseline 0.9.1.

### Como atualizar

O agente pode atualizar fatos técnicos verificados, status, provas e decisões de implementação no arquivo ao final do lote, ou propor um aditivo. Não apagar motivação original nem substituir hipótese por suposta aprovação humana. Para cada item afetado, registrar data, versão/revisão, status, motivação, alternativa escolhida e descartadas, efeitos sobre contratos, evidência (teste/arquivo/relatório), pendências e eventual necessidade de revisão do criador. Uma proposta rejeitada deve continuar rastreável se útil. Não alterar princípios criativos ou atribuir aprovação humana sem autorização. Manter `ENGINE_CONTRACT.md`, guia e exemplos sincronizados com as capacidades efetivamente entregues. Não usar este documento como substituto da especificação da API.

Sugestão de trecho para prompts futuros:

> Consulte `docs/ECHOWEAVE_ARCHITECTURE_DISCUSSIONS.md`, o contrato e os guias vigentes antes de decidir como evoluir a EchoWeave. O repertório fornece alternativas e riscos, não uma lista de implementação obrigatória. Você tem autonomia para refatorar ou estender a engine quando a experiência proposta revelar uma solução semanticamente mais adequada, inclusive divergindo fundamentadamente das hipóteses registradas. Preserve o modo simples de autoria quando apropriado, os contratos relevantes ou migre-os conscientemente, documente decisões e atualize os itens efetivamente afetados. Interrompa apenas excepcionalmente por mudança fundacional controversa, não pelo tamanho da alteração. Não crie commits/tags nem publique artefatos sem autorização.

### Proveniência, limites e uso independente

Este repertório foi formado a partir das revisões da EchoWeave até a versão 0.9.1, dos experimentos EXP-001 a EXP-003 e EXP-A01/A02, da visão arquitetural discutida em 22/11/2026 e das decisões e propostas de 05/12/2026. Todo o conteúdo técnico consolidado relevante dessas fontes está incorporado às seções 2 a 7. As referências históricas servem para rastreabilidade, não para delegar ao agente a recuperação de arquivos externos. Não se afirma que cada detalhe de conversas antigas não registradas tenha sido recuperado.

A revisão 1.1 torna o arquivo independente dos materiais privados de consolidação: explicita as entradas de trabalho, incorpora a orientação metodológica e remove instruções de procurar fontes externas. Não altera contratos da engine nem promove novas hipóteses a decisões aprovadas. As informações sobre a baseline são as registradas na versão aprovada; esta revisão documental não reexecutou a suíte ou inspecionou um checkout posterior. O agente deve confirmar o estado real antes de modificá-lo.

Quando houver atualização, registrar a motivação e a evidência dentro deste arquivo, ou referenciar código, testes e documentação que estejam efetivamente no repositório. Não fazer de uma referência a conversa, arquivo pessoal ou consolidação externa uma condição para compreender a proposta. Se um aditivo contiver informação necessária, incorporar seu conteúdo aqui antes de distribuir a nova revisão. O agente deve conseguir iniciar uma tarefa com o prompt recebido, este arquivo e o repositório disponível, sem buscar o contexto privado do criador.

## 9. EXP-004 e continuidade espacial — candidata 0.10.0

**Estado na revisão 1.3:** a candidata foi aprovada pelo criador na abertura do EXP-005. O relatório registra os percursos, os contrafactuais e as verificações da entrega anterior. [A Cidade Esquecida](EXP-004.md).

| Registro | Evidência e decisão |
|---|---|
| PROP-05 | Implementado para mapas nomeados na mesma partida. Uma posição carrega o espaço, e `relocate` troca o endereço preservando a instância. Um mosaico de mapas faria as fronteiras dependerem de coordenadas convencionadas. Registros separados por localidade exigiriam migração de IDs e dos seus vínculos a cada viagem. O uso de um registro com mapas locais preserva os vínculos e a distância de cada espaço. |
| DT-37 e DT-38 | As duas balizas compartilham nome, posição local e definição. Cada inscrição compara o ID concreto da baliza com o alvo do fato. O teste demonstra que o acesso pelo pórtico, a iluminação do mural e o reconhecimento são atribuídos às pontas corretas. A autoria de tipos de fato e os filtros de inscrição continuam abertos. |
| DT-39, PROP-01, PROP-06..09, ENG-03/07..11 e EST-06..10 | A lente transferida é um acontecimento observado por duas relações independentes. O despacho inline basta para efeitos compatíveis. Desembarque recusado preserva posição e impede fato. O experimento conserva as regras existentes de emissão, exclusividade e ordem. Arbitragem, emissão por reações e observadores permanecem propostas. |
| DT-45, PROP-03 e PROP-04 | O caderno lê campos escalares do viajante. Cada fonte autorada pode fornecer uma informação nova e depois relembrá-la. A Cidade do Véu é uma composição concreta montada uma vez. Lente e relato ocupam estoques com transferência conservativa. Papéis simbólicos, referências em estado, conhecimento social e itens com identidade própria continuam extensões candidatas. |
| DT-46 e DT-48 | O EXP-004 inclui validação de teclado e canvas em Chromium, além de testes pela API. A apresentação oferece as travessias por `interact` e as condições declaram adjacência e acesso. `command` conserva o contrato de chamada explícita do consumidor confiável. A validação geral de associação para esse método continua em discussão. |

| Novo registro | Limitação observada |
|---|---|
| DT-49 — ciclo de vida de espaços e destinos | A partida registra seus mapas na criação. A autoria escolhe destinos absolutos, a engine testa o tile quando a passagem é usada e a jornada testa a conectividade. Se localidades passarem a ser montadas sob demanda ou mudarem de endereço, avaliar destinos ligados a âncoras concretas e validação do grafo de passagens antes da sessão. |
| DT-50 — posição no fato de travessia | O fato carrega os IDs concretos da ação. Após `relocate`, a leitura de posição encontra o destino atual e a auditoria conserva o antes/depois. Reações que precisarem do espaço histórico do acontecimento justificam um campo declarativo de fato ou outra captura específica. A auditoria segue para diagnóstico. |

## 10. EXP-005 e preparação para o confronto — candidata 0.11.0

O criador aprovou a 0.10.0 depois do EXP-004. A 0.11.0 é a implementação experimental da Expedição ao Fragmento. [Relatório e contrafactuais](EXP-005.md).

| Registro | Decisão e evidência |
|---|---|
| PROP-05, EST-01..05 | O personagem mantém a capacidade entre espaços. `terrainAccess` permite consultar o estado do personagem ao validar o passo, e `query.distance` reutiliza a distância espacial do interpretador. A adaptação e o seu custo de força pertencem ao conteúdo. |
| PROP-01 e DT-39 | `spendResources` prepara todas as mudanças do mesmo personagem e confirma o custo com o estado. A incorporação já termina com a capacidade aplicada. O teste cobre campo inválido, recursos insuficientes e reentrada. Resultados independentes e sequências genéricas continuam como propostas. |
| ENG-05, DT-34, DT-37 e DT-38 | Viajante, Sena e Sentinela da expedição pedem o mesmo evento com participantes concretos. A guarda `targetDamaged` distingue dano real de tentativa. Uma ocorrência de `characterDied` chega a vínculos separados do sino de ronda e do nicho. O teste de homônimo prova a atribuição por instância. A generalização das definições legadas de combate continua aberta. |
| DT-12, DT-19 e PROP-06..09 | A política de turnos e recuo fica no consumidor. A ordem local é viajante, Sena, Sentinela. A escolha antecipada do tile e o chamado dão utilidade a um turno de retirada. Prioridade local e consequências independentes bastam para este grupo. A prova preserva as propostas de arbitragem múltipla. |
| PROP-03, PROP-04 e PROP-07 | O corpo tem campos escalares, a muda e o Fragmento têm unidades finitas e seus destinos são saldos. O pacto liga os participantes por ID e mantém a memória da perda. Modelos de identidade individual de amostra, de item e de comportamento continuam candidatos quando houver metadados próprios. |
| ENG-07..11 e EST-07..10 | Uma morte aciona duas reações no mesmo trace e o efeito de ambas fica no estado. A jornada usa o despacho síncrono de um nível. Derivação de fatos, observadores e orçamento de cascatas continuam reservados. |

| Registro novo | Questão em aberto |
|---|---|
| DT-51 — persistência das decisões de um turno | O controlador de uma expedição conserva o alvo, o tile e a fase transitória do pulso. A vida, o pacto e os efeitos materiais pertencem à engine. Saves no meio de turnos e agentes ativos em espaços distantes exigirão uma política explícita para esses dados temporários. |
| DT-52 — acontecimentos da política do consumidor | Os golpes usam comandos auditados e suas reações mantêm causalidade. O turno, a marca de tile e o pulso vazio são legíveis no jogo. Se outras regras precisarem reagir a intenção, retirada ou pulso sem alvo, avaliar fatos próprios e um vínculo causal entre os comandos admitidos na mesma rodada. |

A volta da expedição detectou um problema de formação em passagens estreitas. Sena guarda a margem quando o confronto acaba, mantendo o corredor desimpedido. Se futuras jornadas exigirem acompanhamento contínuo, testar a formação em gargalos e a reserva de desembarque.
