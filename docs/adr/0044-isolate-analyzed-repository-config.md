---
status: accepted
---

# The agent ignores the analyzed repository's hooks, MCPs and settings

Visconde opens unfamiliar repositories. If the agent loaded hooks, MCP servers or settings declared in the project, a malicious repository would run code as soon as the user clicked "Analyze code". The session receives only the project's instruction files, handed over by Visconde (ADR-0043). When the repository has its own agent configuration, the app warns that it was ignored. In 0.0.1 there is no way to enable it.

The Claude Code flags are in ADR-0025.

## Codex (obsolete, see ADR-0053)

- **`CODEX_HOME`:** Visconde uses the user's default `CODEX_HOME`, because a separate directory loses the sign-in.
- **Trust:**
  - In Codex, project configuration is only loaded when the project is marked `trusted`, so Visconde writes no trust entry for the repository.
  - Writing `untrusted` would also drop `AGENTS.md`.
- **Each thread** opens with:
  - `sandbox: read-only` and `approvalPolicy: never`;
  - hooks, plugins and apps disabled;
  - Visconde's MCP declared as `required`.
- **MCP token:** passed through `bearer_token_env_var`.

Three limits remain:

- The repository's skills (`.agents/skills`, `.codex/skills`) do not depend on trust, and there is no way to turn them off.
- If the user has already marked the repository, or a directory above it, as `trusted`, Visconde cannot block the project layer. In that case it only warns.
- None of this was tested in practice. Before depending on this configuration, an end-to-end test is worth doing. See `docs/research/codex-project-config-isolation.md`.
