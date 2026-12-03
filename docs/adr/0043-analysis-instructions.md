---
status: accepted
---

# Analysis instructions come from Visconde, and the agent consults the project's documentation

The instructions for building the map live in versioned files in Visconde's repository and are sent with every session. The agent also follows the analyzed project's instruction files (`AGENTS.md`, `CLAUDE.md`) and consults the project's `docs/`, when present. Visconde's instructions are about the map; the project's instructions and documentation explain the code.

Since the agent does not load the project's configuration (ADR-0044), Visconde is the one that reads the project's instruction files and hands them to the agent. It hands over every `CLAUDE.md` and `AGENTS.md` in the repository, including those in subfolders, each with its path.

The project's documentation guides the reading but does not replace the code as evidence. A claim that comes only from the docs is marked `interpreted` (ADR-0028).
