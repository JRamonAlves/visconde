---
status: superseded by 0053
---

# 0.0.1 reuses the Codex CLI the user installed and signed in to

The app detects the `codex` binary, checks the sign-in and, if missing, tells the user to run `codex login`. It does not manage credentials. Managed sign-in with ChatGPT plan sharing requires registering the client with OpenAI and comes later. The technical and legal feasibility of doing the same with Claude Code is under research (see ADR-0025).
