---
status: accepted
---

# The anchor identifies file, symbol and hash, and the app validates it

The anchor holds the file, the qualified symbol (for example `OrderService.reserve`), the symbol kind, a hash of the symbol's text and the line range, which is only a hint. The app resolves each anchor locally when it receives it and rejects those that do not resolve, returning the error to the agent. If the file changes and the hash stays the same, the anchor remains valid. If the hash changes, the region becomes stale. Details ADR-0023.

Non-TypeScript files, such as `package.json`, configuration and SQL migrations, have no symbol. In those cases the anchor points at the whole file, with the file's hash. Any change to it makes the reference stale.
