---
status: accepted
---

# The agent chooses stable semantic IDs

Block and relation IDs are readable slugs, such as `order.reserve-stock`, chosen by the agent. The app validates uniqueness across the whole map, across all documents, so cross-references (ADR-0026) need not say which document the block is in. With slugs, the agent refers to elements in later turns and during revalidation without looking up opaque identifiers.
