---
status: accepted
---

# The agent names file and symbol; the app computes the rest of the anchor

The agent sends each anchor as just a file and a qualified symbol, with a null symbol when the anchor is the whole file. On receiving the batch, the app resolves the anchor against the index of the code on disk and records the symbol kind, the hash and the line range. Refines ADR-0029, which defines what the anchor holds without saying who fills in each field.

The agent has no way to compute the hash, and a hash it sent could be made up and pass as valid. If a file changes during the analysis, the anchors from earlier batches become stale right away, which is the correct behavior.

The hash is the `sha256` of the symbol's text, without the comments preceding it, truncated to 12 hex characters. For a whole-file anchor, it is the `sha256` of the file's content. So changing only the JSDoc above a function keeps the anchor valid, and changing a comment inside the body makes it stale. A normalization that ignores whitespace and inner comments is left for when that noise shows up in real use.
