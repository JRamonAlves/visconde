---
status: partially accepted
---

# Strategies to reduce cost and make the map verifiable

This ADR lists the strategies and records which ones make it into 0.0.1. ADR-0029 already covers anchor validation.

1. A local TypeScript symbol index, available to the agent as MCP tools (`find_symbol`, `references_of`, `exports_of`, `entrypoints`). It does not appear in the interface.
2. Local validation of every anchor, rejecting those that do not resolve. Accepted in ADR-0029.
3. Structural relations (imports, direct calls, tests that import symbols) computed by the compiler and marked as verified.
4. A token or turn budget per analysis. When it runs out, the rest is marked uninvestigated.
5. Contract-guided reading: manifest and scripts, entry points, routes and handlers, exported types and schemas, and only then the implementations.
6. A cache of explanations by anchor and hash, reused during revalidation.
7. A smaller model or lower reasoning effort for the mechanical steps.

## Decision

- **In 0.0.1:** 1, 2, 5 and 7. The symbol index on the TypeScript compiler API (1) is the main strategy.
- **Removed:** 4. ADR-0055 removed the turn limit; the agent decides when the analysis ends.
- **Deferred:** 6. We still need to understand how to reuse free-text explanations.
- **Rejected as proposed:** 3. The relations the compiler finds are hints the symbol index offers the agent, not relations inserted into the map as `verified`. The agent decides whether the relation goes in and with which confidence (ADR-0028).
- **How the smaller model (7) is used:**
  - It runs the mechanical steps, such as listing entry points and cataloging tests, in Claude Code subagents defined by Visconde (`--agents`), each with its own model.
  - Interpreting behavior stays with the session's main model.
  - The user picks the main model. The default is the smallest model available on the subscription (Haiku, today), to save the user's quota.
  - With the default, the subagents use the same model, so item 7 only makes a difference when the user picks a larger main model.
