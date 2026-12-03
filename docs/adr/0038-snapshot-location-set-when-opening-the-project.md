---
status: accepted
---

# The snapshot location is chosen when opening the repository, with the app directory as the default

The user chooses where to store the snapshot when selecting the repository. The default is Visconde's data directory: `~/Library/Application Support/Visconde` on macOS and `~/.config/Visconde` on Linux. Storing it in `.visconde/` inside the repository is an explicit option. Details ADR-0033.
