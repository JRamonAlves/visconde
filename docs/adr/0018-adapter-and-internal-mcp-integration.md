---
status: accepted
---

# One adapter per agent and one internal MCP server per session

Following T3 Code's design, each agent has an adapter that translates sessions, turns and events into a common contract. The app offers the agent its own MCP server, registered only in the sessions it creates, without changing the user's global configuration. The interface knows no agent's protocol. We do not bring over T3's full orchestration. See `docs/research/t3-agent-integration.md`.
