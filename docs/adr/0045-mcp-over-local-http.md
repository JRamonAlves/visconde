---
status: accepted
---

# Visconde's MCP server runs over local HTTP, with a per-session token

Electron's main process owns the map and serves the MCP on `127.0.0.1`, on a random port and with a per-session token. The agent talks directly to the process that holds the state, without an intermediate `stdio` process. The token stops other programs on the machine from writing to the map.
