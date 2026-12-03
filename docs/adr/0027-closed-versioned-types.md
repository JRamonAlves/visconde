---
status: accepted
---

# Block and relation types come from closed, versioned lists

The agent uses only the block and relation types the app knows, so icons, filters, layout and validation work the same in any project. The lists start small but broad, and grow in future schema versions. For that, the snapshot records the schema version that produced it.

Initial block list: `behavior`, `entry-point`, `contract`, `symbol`, `state`, `external`, `test`. Relations: `implements`, `calls`, `depends-on`, `reads`, `writes`, `emits`, `consumes`, `tests`, `precedes`, `contains` and `other` (ADR-0039).
