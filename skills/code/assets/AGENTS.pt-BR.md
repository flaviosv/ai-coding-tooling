# AGENTS.md — Feature: {{TOPIC}}

Esta pasta guarda uma feature, tocada em slices pequenos e numerados. Carregue a skill `code` antes de mexer no `pending.md` ou numa pasta de slice: ela tem os procedimentos, e o `scripts/pending.py check` dela precisa passar depois de toda edição do `pending.md`.

## Mapa

| Caminho | O que é | Leia quando |
|---|---|---|
| `design.md` | O design da feature: problema, decisões e entregas do tema inteiro, aprovado pelo usuário | Antes de abrir qualquer slice |
| `NNN-<slug>/` | Um slice e tudo o que ele produz; um slice complexo tem o próprio `plan.md` | Ao trabalhar nesse slice |
| `pending.md` | Estado de cada slice, e todos os itens desta feature com o estado de cada um e o slice que o trabalha | Antes de escolher o que fazer a seguir |
| `progress.md` | Resumo do que cada slice decidiu, fez e mudou até agora | Ao retomar o trabalho, ou antes de mexer num slice que você não começou |

## Regras

- **Decisão já fechada no `design.md` é entrada, não pauta.** Reabrir exige um motivo nomeado.
- **Mantenha o `pending.md` em dia.** Atualize o estado do item na hora em que ele avança, sem esperar o slice fechar.
- **Persiga o objetivo do slice com o mínimo de interrupção, seja qual for a skill ou o método que faz o trabalho.** Pare e pergunte só diante de contradição, ambiguidade que muda o resultado, abordagem de arquitetura, estratégia materialmente melhor ou decisão semelhante que é do usuário (mudança de escopo, reabrir decisão fechada, ação irreversível, algo que só o usuário pode fornecer). Fora isso, decida, siga em frente e relate no fim.
- **Um slice não fecha com lacuna aberta.** Cada lacuna da verificação independente vira correção no próprio slice, ou vai ao usuário e só entra no `pending.md` com a aceitação dele registrada.
- **Itens `Feito` e `Rejeitado` moram na tabela de feitos, não na tabela de itens.** Fechar um move a linha dele para lá, inalterada.
- **Itens fora do escopo que você quer manter ficam em tabelas laterais**, um título `##` com as mesmas colunas abaixo da tabela de feitos (por exemplo `## Funcionalidades Futuras`). Mover uma linha para lá a deixa inalterada; item de tabela lateral não é trabalhado até voltar.
- **Um slice só fica `Feito` com o trabalho commitado e o PR aberto.** Mudanças sem commit mantêm o slice `Em Andamento`.
- **Um slice por vez, cada um em sua própria branch a partir da branch da feature.** Quem faz o merge de todo PR é o usuário; o próximo slice só começa depois que o anterior entrou.
- **Ao fechar um slice, devolva o aprendizado** ao `design.md` (a decisão, a entrega ou a evidência que ele mudou), apontando para a pasta do slice.
- **Mantenha o `progress.md` em dia.** Quando um slice decide, conclui, muda, customiza ou adiciona algo que vale saber depois, acrescente uma linha na seção desse slice. Um resumo, não uma transcrição.
- **`slice <x>` é a pasta `<x>`** (`slice 3`, `IC 3` → `003-<slug>/`), nunca o item `<x>`.
- **Um design ou plano só conta como aprovado depois que o usuário diz isso explicitamente**; a primeira linha dele passa a ser `Estado: Aprovado em YYYY-MM-DD`.
- **Versionada:** {{VERSIONED}}
- **Branch:** {{BRANCH}}
