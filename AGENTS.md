# Origin Gates — Instruções para agentes

## URL padrão de execução

Caso o agente precise mas tenha dificuldades em descobrir a url pela qual a aplicação esteja executando, pode-se tentar para ver se a url é a "[http://localhost:5173/](http://localhost:5173/)"

## Documentação da EchoWeave

Ao alterar a API pública, as capacidades narrativas ou os contratos relevantes, atualize a documentação de consumo afetada em `packages/echoweave`. O README orienta a primeira leitura, o Quick Start ensina o primeiro fluxo, o manual descreve a versão vigente e o contrato registra decisões e garantias por versão. Preserve documentos cujo conteúdo continua correto.

Mantenha os exemplos compatíveis com a API pública `@echoweave/engine`. Execute os exemplos afetados e confira se os comandos, resultados esperados e links documentados ainda correspondem à versão entregue.

## Evolução arquitetural da EchoWeave

O documento `docs/ECHOWEAVE_ARCHITECTURE_DISCUSSIONS.md` constitui o repertório permanente de discussões arquiteturais, débitos técnicos e propostas de evolução da EchoWeave.

Sua consulta é obrigatória antes de:

- Planejar ou implementar novas capacidades narrativas.
- Desenvolver novos cenários que possam exigir extensões da engine.
- Alterar contratos, abstrações ou comportamentos da EchoWeave.
- Tomar decisões arquiteturais relevantes ou realizar refatorações estruturais.

### Autonomia técnica

O repertório arquitetural não constitui uma especificação obrigatória de implementação nem uma lista de tarefas que precisam ser concluídas.

O agente possui autonomia para:

- Implementar, adaptar ou substituir as soluções propostas.
- Identificar e implementar melhorias ainda não documentadas.
- Refatorar significativamente a engine quando houver justificativa arquitetural.
- Priorizar soluções semanticamente adequadas, evitando utilizar abstrações existentes para finalidades incompatíveis com sua natureza apenas para preservar a implementação atual.

A ausência de uma capacidade na engine não deve ser interpretada como uma restrição à sua implementação.

Solicite aprovação do criador somente quando uma decisão envolver mudanças fundacionais controversas, alterações relevantes na semântica anteriormente aprovada ou consequências que ultrapassem a autonomia concedida pela tarefa.

### Manutenção documental

Ao concluir uma tarefa que envolva decisões arquiteturais relevantes:

- Atualize os registros pertinentes em `docs/ECHOWEAVE_ARCHITECTURE_DISCUSSIONS.md`.
- Preserve os identificadores, as motivações e o histórico das propostas existentes.
- Registre novas limitações, débitos, propostas e decisões identificadas durante o desenvolvimento.
- Diferencie capacidades implementadas, hipóteses, propostas pendentes e decisões aprovadas.
- Mantenha a documentação de consumo e o contrato da engine coerentes com a implementação.

Não transforme propostas experimentais em decisões definitivamente aprovadas pelo criador.

A consulta integral ao repertório não é necessária para tarefas triviais que não envolvam decisões arquiteturais ou evolução narrativa.
