---
status: accepted
---

# No turn limit: the agent decides when the analysis ends

Visconde imposes no turn or token limit on analyses. The agent decides when the overview, the deep dive, the challenge or the revalidation is enough, following the analysis instructions (ADR-0043). The user can cancel at any time (ADR-0042). Removes item 4 from the decision in ADR-0040.

A calibrated limit would depend on the evaluation projects (ADR-0022) before the app even exists, and counting the subagents' turns would require Visconde to parse the CLI's stream just for that. Letting the agent decide is simpler. Cost stays contained by the other strategies in ADR-0040: the symbol index, contract-guided reading and the smaller default model.

Whatever the agent did not read still appears as an uninvestigated region (ADR-0007), both when the analysis ends and when it is cancelled or fails.
