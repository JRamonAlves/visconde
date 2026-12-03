---
status: accepted
---

# pnpm monorepo with the map schema in its own package

The repository is a pnpm monorepo with:

- `apps/desktop`: the Electron app;
- `packages/map-schema`: schema and validation, shared by the app and the MCP;
- `packages/agent-adapters`: Claude Code only, see ADR-0053.

With the schema isolated, validation is tested without starting Electron.
