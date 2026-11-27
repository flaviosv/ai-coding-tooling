# AGENTS.md — Pesquisa: {{TOPIC}}

Esta pasta guarda uma pesquisa, tocada em incrementos pequenos e numerados. Carregue a skill `increment-flow` antes de mexer no `pending.md` ou numa pasta de incremento: ela tem os procedimentos, e o `scripts/pending.py check` dela precisa passar depois de toda edição do `pending.md`.

## Mapa

| Caminho | O que é | Leia quando |
|---|---|---|
| `design.md` | O design da pesquisa: problema, decisões e entregas do tema inteiro, aprovado pelo usuário | Antes de abrir qualquer incremento |
| `NNN-<slug>/` | Um incremento e tudo o que ele produz; o `plan.md` dele e, quando houver, um `design.md` próprio | Ao trabalhar nesse incremento |
| `pending.md` | Estado de cada incremento, e todos os itens desta pesquisa com o estado de cada um e o incremento que o trabalha | Antes de escolher o que fazer a seguir |
| `progress.md` | Resumo do que cada incremento decidiu, fez e mudou até agora | Ao retomar o trabalho, ou antes de mexer num incremento que você não começou |

## Regras

- **Decisão já fechada no `design.md` é entrada, não pauta.** Reabrir exige um motivo nomeado.
- **Mantenha o `pending.md` em dia.** Atualize o estado do item na hora em que ele avança, sem esperar o incremento fechar.
- **Persiga o objetivo do incremento com o mínimo de interrupção, seja qual for a skill ou o método que faz o trabalho.** Pare e pergunte só diante de contradição, ambiguidade que muda o resultado, abordagem de arquitetura, estratégia materialmente melhor ou decisão semelhante que é do usuário (mudança de escopo, reabrir decisão fechada, ação irreversível, algo que só o usuário pode fornecer). Fora isso, decida, siga em frente e relate no fim.
- **Um incremento não fecha com lacuna aberta.** Cada lacuna da verificação independente vira correção no próprio incremento, ou vai ao usuário e só entra no `pending.md` com a aceitação dele registrada.
- **Itens `Feito` e `Rejeitado` moram na tabela de feitos, não na tabela de itens.** Fechar um move a linha dele para lá, inalterada.
- **Itens fora do escopo que você quer manter ficam em tabelas laterais**, um título `##` com as mesmas colunas abaixo da tabela de feitos (por exemplo `## Funcionalidades Futuras`). Mover uma linha para lá a deixa inalterada; item de tabela lateral não é trabalhado até voltar.
- **Um incremento só fica `Feito` com o trabalho commitado.** Mudanças sem commit mantêm o incremento `Em Andamento`.
- **Ao fechar um incremento, devolva o aprendizado** ao `design.md` (a decisão, a entrega ou a evidência que ele mudou), apontando para a pasta do incremento.
- **Mantenha o `progress.md` em dia.** Quando um incremento decide, conclui, muda, customiza ou adiciona algo que vale saber depois, acrescente uma linha na seção desse incremento. Um resumo, não uma transcrição.
- **`IC <x>` é o incremento `<x>`** (`IC 3` → `003-<slug>/`), nunca o item `<x>`.
- **Um design ou plano só conta como aprovado depois que o usuário diz isso explicitamente**; a primeira linha dele passa a ser `Estado: Aprovado em YYYY-MM-DD`.
- **Versionada:** {{VERSIONED}}
- **Branch:** {{BRANCH}}
