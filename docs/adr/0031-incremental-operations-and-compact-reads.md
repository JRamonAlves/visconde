---
status: accepted
---

# The agent writes through incremental operations and reads through compact queries

The agent changes the map by sending batches of operations (create or update a block, create or update a relation, remove, mark as uninvestigated). Each batch is applied atomically and returns the validation errors. Resending the whole document would cost tokens and erase corrections made in parallel.

To read the map, the agent uses queries that return little: a summary of the map, a block with its relations and anchors, and a block's neighborhood. When the user deep-dives into or challenges something, the app sends only the IDs and the request text, and the agent fetches the rest on demand.
