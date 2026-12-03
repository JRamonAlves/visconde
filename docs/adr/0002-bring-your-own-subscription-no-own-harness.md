---
status: accepted
---

# Use existing agents on the user's subscription, without our own harness

Visconde does not implement an agent's execution loop. It drives an existing coding agent, which stays responsible for authentication, tools and execution. The user connects their own subscription. This avoids maintaining a harness and charging for model usage, at the cost of depending on each vendor's integrations and terms.
