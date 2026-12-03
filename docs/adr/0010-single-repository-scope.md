---
status: accepted
---

# Investigation scope limited to one repository in the alpha

Each project corresponds to one repository, including its internal packages. Contracts with external systems appear on the map as `external` blocks (ADR-0027). The type already says the other side was not investigated, and the confidence (ADR-0028) applies only to the repository code that talks to the external system. Multiple repositories may come later.
