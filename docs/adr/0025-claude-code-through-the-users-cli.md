---
status: accepted
---

# Claude Code comes in through the user's own CLI, without touching credentials

Anthropic's compliance page forbids third parties from offering claude.ai login or collecting, storing or intermediating subscription credentials. The same page allows the user to sign in to the official Claude Code binary with their own subscription. So Visconde runs the `claude` the user installed and signed in to, through `claude -p --output-format stream-json`. Sign-in is detected with `claude auth status`. Visconde neither reads nor stores tokens and does not bundle the binary. A Console API key is the second route.

Whether running Claude Code inside a product requires the Commercial Terms is still open. Before announcing compatibility with the Claude subscription, we will ask Anthropic for written confirmation. See `docs/research/claude-subscription-licensing.md`.

## Technical conditions

The Claude Code adapter is experimental and follows the same contract as Codex. In the session, it:

- opens with `--strict-mcp-config` and `--mcp-config`, and is aborted if Visconde's MCP server does not show up connected in `system/init`, because the CLI carries on without the tools when the server fails;
- limits tools to `Read`, `Grep`, `Glob` and `Agent` plus the MCP's, because Claude Code's sandbox covers only Bash. `Agent` can only call the subagents Visconde defines (ADR-0040), which are also limited to reading and the MCP. Whether the CLI enforces these two restrictions is still untested;
- uses `--setting-sources user` and disables hooks, so it does not run the analyzed repository's hooks or `.mcp.json` servers. That flag also stops Claude Code from loading the project's `CLAUDE.md`, so Visconde reads the project's instruction files and sends them along with its own instructions through `--append-system-prompt` (ADR-0043);
- uses neither `--bare`, which ignores subscription sign-in, nor `--system-prompt`; instructions go in through `--append-system-prompt`;
- shows the user the `authMethod`, because an `ANTHROPIC_API_KEY` in the environment takes priority over the subscription.

Only the effect of `--setting-sources user` was tested (Claude Code 2.1.330, 2026-11-23): with the flag, the hook did not run and the project's `CLAUDE.md` was not loaded. Without the flag, the hook always ran, but `CLAUDE.md` was loaded only in a repository under `~`, in a single run; in a repository under `/tmp` it was never loaded, and the cause was not investigated. The rest is untested. Pin a minimum CLI version and detect features in `system/init`.
