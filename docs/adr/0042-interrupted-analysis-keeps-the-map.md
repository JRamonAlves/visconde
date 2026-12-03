---
status: accepted
---

# A cancelled or failed analysis keeps what was done

If the analysis is cancelled or fails, the operations already applied stay on the map. The snapshot is marked incomplete. Whatever was never read appears as uninvestigated and, in a revalidation, the blocks left unchecked stay stale. A new analysis resumes from that state, without starting over.
