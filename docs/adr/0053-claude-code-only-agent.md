---
status: accepted
---

# Claude Code is the only agent

Visconde integrates only Claude Code. Codex leaves the plan.

This supersedes:

- ADR-0016 (one agent per session, between Codex and Claude Code);
- ADR-0024 (Codex first);
- ADR-0035 (installed Codex CLI).

The Codex section of ADR-0044 becomes obsolete. The integration follows ADR-0025.

The reason is practical: the project lost access to Codex. We accept the licensing risk described in ADR-0025 and in `docs/research/claude-subscription-licensing.md`, even without a second agent as a fallback. If that risk becomes pressing, the decision is reopened.

The adapter contract from ADR-0018 stays, but with a single implementation.
