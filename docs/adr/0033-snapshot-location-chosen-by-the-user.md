---
status: accepted
---

# The user chooses where the snapshot is stored

For each project, the user chooses whether the snapshot lives in `.visconde/` inside the analyzed repository, where it can be committed and shared, or in Visconde's local data directory. The two serve different uses, and the app does not decide for the user.

## Consequences

If the snapshot lives inside the repository, change detection and revalidation ignore `.visconde/`.
