---
status: accepted
---

# Persistent snapshot, revalidated from the Git diff

The snapshot records the analyzed version of the code. When the code changes, the app marks the snapshot as stale and offers revalidation. The diff between the analyzed and the current version defines where revalidation starts, and the agent follows on to the consumers of the changed parts, even if they did not change. Revalidating only the diff's lines would miss consequences.

Revalidation only starts on the user's action, so a `git pull` does not trigger agent work on its own.

Uncommitted local changes are part of the comparison too: the map is compared with the code on disk.
