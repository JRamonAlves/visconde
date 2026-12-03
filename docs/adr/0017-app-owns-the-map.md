---
status: accepted
---

# The app stores the map; the agent sends structured updates

The map and the snapshot live in the app, not in the history of the conversation with the agent. The agent investigates the code and sends structured updates. When the user deep-dives into or challenges a block, the app sends the agent only the identifier, the request text and the relevant references, and the rest is available on demand. That way the context does not fill up and nothing is lost when the conversation is compacted or restarted.
