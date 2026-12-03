---
status: accepted
---

# The agent runs read-only in 0.0.1

The agent session opens with a read-only sandbox and no write approvals. The only write allowed is to the map, through the app's MCP server. That way, the guarantee that 0.0.1 does not edit code is enforced by the agent's configuration, not by an instruction in the prompt.
