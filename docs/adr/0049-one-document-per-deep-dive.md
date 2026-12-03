---
status: accepted
---

# Each deep dive produces its own document

The map has a behavioral document and one deep-dive document for each block the user deep-dived into. Each deep-dive document points to its origin block. When the same code appears in two deep dives, both documents show the same block, with the same ID and the same anchor. A block does not belong to a single document. With small documents, the agent reads only what it needs and a code change revalidates only the affected documents. Details ADR-0026. Extended by ADR-0052, which allows deep-diving into any block.
