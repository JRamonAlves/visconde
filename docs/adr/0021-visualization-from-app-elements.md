---
status: accepted
---

# The agent composes the visualization from elements the app renders

The agent decides the content and the organization, but can only use elements the app knows how to render and make explorable: blocks, relations and code references. Groupings and sequences are not elements of their own: a group is a block that `contains` others, and a sequence is blocks linked by `precedes` (ADR-0027). Generating free-form HTML or components on every analysis was rejected because selection, deep dives, references and challenges would stop working the same way across projects.
