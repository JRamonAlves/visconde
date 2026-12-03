---
status: accepted
---

# The app decides the layout

The app positions blocks with automatic layout. The agent sends no coordinates, only blocks and relations. The app infers groupings from `contains` and order from `precedes` (ADR-0021). Coordinates from the model cost tokens and change with every revalidation.
