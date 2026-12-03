---
status: accepted
---

# "Analyze code" starts the agent; navigating is local

Clicking "Analyze code" starts the agent, which reads the repository and composes the visualization. Selecting, navigating and reopening details that were already analyzed are local operations. Deep-diving, challenging and revalidating are explicit actions that call the agent, show progress and can be cancelled.

If the repository already has a snapshot, "Analyze code" asks whether the user wants to resume the analysis, when the snapshot is incomplete (ADR-0042), or start over, which discards the current map.

In 0.0.1, these four are the only actions that call the agent. There is no free-form question about a block; that belongs to the chat, deferred by ADR-0012.
