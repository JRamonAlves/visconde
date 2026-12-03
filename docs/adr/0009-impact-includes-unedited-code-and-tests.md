---
status: accepted
---

# Impact analysis covers unedited code and tests, before and after the edit

A change can affect parts that were not edited. Edit mode requires the agent to investigate those consequences, distinguishing changed, potentially affected and checked code, that is, investigated and unaffected. The name avoids confusion with the `verified` confidence (ADR-0028). The analysis happens before the edit, as a prediction, and after it, as confirmation. This applies from the alpha version that introduces editing.
