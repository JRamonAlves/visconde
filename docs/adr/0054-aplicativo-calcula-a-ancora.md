---
status: aceita
---

# O agente indica arquivo e símbolo; o aplicativo calcula o resto da âncora

O agente envia cada âncora só como arquivo e símbolo qualificado, com o símbolo nulo quando a âncora é o arquivo inteiro. Ao receber o lote, o aplicativo resolve a âncora no índice do código que está no disco e grava o tipo de símbolo, o hash e a faixa de linhas. Refina o ADR-0029, que define o que a âncora contém sem dizer quem preenche cada campo.

O agente não tem como calcular o hash, e um hash enviado por ele poderia ser inventado e passar como válido. Se um arquivo muda durante a análise, as âncoras dos lotes anteriores ficam desatualizadas na hora, o que é o comportamento correto.

O hash é o `sha256` do texto do símbolo, sem os comentários que o precedem, truncado em 12 caracteres hexadecimais. Para a âncora de arquivo inteiro, é o `sha256` do conteúdo do arquivo. Por isso, mudar só o JSDoc acima de uma função mantém a âncora válida, e mudar um comentário dentro do corpo a deixa desatualizada. Uma normalização que ignore espaços e comentários internos fica para quando esse ruído aparecer no uso real.
