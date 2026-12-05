# EXP-004 — Checkpoint

## Base e desenho

- Checkout inicial limpo em `948926d`, EchoWeave 0.9.1. A suíte anterior passou em 415 testes, em 32 arquivos.
- A Vila da Vigília, o Esteiro de Vidro e a Cidade do Véu pertencem à mesma partida. O mundo mantém o registro de instâncias e cada localidade tem coordenadas próprias. A composição da cidade é montada uma vez.
- A partida sorteia névoa ou vazante. A baliza e a escada de maré oferecem caminhos distintos. Instalar a lente em uma baliza afeta o equipamento ligado a ela e o reconhecimento do responsável. Pistas e recursos permanecem com o viajante.
- Mapas nomeados, adjacência local e a operação `relocate` compilam. O seletor e o caderno já estão ligados ao cenário 07.
- A prova focada pela API pública passou em 14 testes, em dois arquivos. Ela cobre mapa, admissão e ocupação, duas rotas na névoa, vazante, travessias repetidas, arquivo, reações e isolamento.
- Chromium em modo headless percorreu o Pórtico na névoa e a Escada na vazante pelo teclado, confirmou o retorno com o Relato, reinício, troca de cenário e abertura do caderno pelo Espaço. A inspeção da captura confirmou o ajuste de espaçamento entre mensagem e estado local.
- A candidata passou em 429 testes de 34 arquivos, typecheck, build e consumo offline do tarball com os dois exemplos. O Vite sinalizou o tamanho do bundle principal, 376,80 kB gzip. As mudanças e os percursos estão documentados no [relatório](EXP-004.md).
