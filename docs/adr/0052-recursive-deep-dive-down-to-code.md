---
status: accepted
---

# Deep dives are recursive and end at the code

Any block can be deep-dived into, not only behavioral ones. A block in a deep-dive document produces its own deep-dive document, which points to its origin block. Extends ADR-0049, which only allowed deep-diving into behavioral blocks.

The recursion ends at the code. When creating each block, the agent marks whether there is anything left to deep-dive into. Deep-diving into a leaf block opens the code reader, without calling the agent (ADR-0015). A fixed rule in the app was rejected because a symbol's size does not say whether there is detail to show.
