---
status: accepted
---

# Progressive discovery with explicit uninvestigated regions

The agent does not read the whole repository before showing the map. The first analysis ends when the overview presents the main responsibilities, entry points and relations, with code references, as judged by the agent itself (ADR-0055). Whatever the agent has not read yet appears as an uninvestigated region. Reading everything is infeasible in large projects, and a map that silently leaves parts out leads to wrong conclusions.
