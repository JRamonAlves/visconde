---
status: accepted
---

# Defense against hostile instructions in the analyzed repository is out of 0.0.1

A malicious `AGENTS.md` may try to manipulate the agent. 0.0.1 does not address this risk beyond what is already decided: a read-only sandbox (ADR-0036) and isolation from the repository's configuration (ADR-0044). The topic comes back before any version that allows editing.
