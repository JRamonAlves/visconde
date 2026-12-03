---
status: aceita
---

# Sem teto de turnos: o agente decide quando a análise termina

O Visconde não impõe teto de turnos nem de tokens às análises. O agente decide quando o overview, o aprofundamento, a contestação ou a revalidação estão suficientes, seguindo as instruções da análise (ADR-0043). O usuário pode cancelar a qualquer momento (ADR-0042). Remove o item 4 da decisão do ADR-0040.

Um teto calibrado dependeria dos projetos de avaliação (ADR-0022) antes de existir o aplicativo, e contar os turnos dos subagentes exigiria que o Visconde interpretasse o stream do CLI só para isso. Deixar o agente decidir é mais simples. O custo continua contido pelas outras estratégias do ADR-0040: o índice de símbolos, a leitura guiada por contratos e o modelo padrão menor.

O que o agente não leu continua aparecendo como região não investigada (ADR-0007), tanto quando a análise termina quanto quando é cancelada ou falha.
