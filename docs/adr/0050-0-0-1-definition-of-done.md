---
status: accepted
---

# 0.0.1 definition of done

0.0.1 is done when, on the personal project of about 24k lines and with the default model (the subscription's smallest, Haiku today; ADR-0040):

- the overview comes out with every anchor valid;
- the user deep-dives into at least two behavioral blocks, one of them two levels deep (ADR-0052);
- a challenge makes the agent fix the map;
- after applying a real commit, revalidation marks and updates the affected blocks:
  - Before the test, the user lists by hand the blocks the commit should affect.
  - The test passes if Visconde marks at least those blocks, without marking the whole map.
- the agent's isolation (ADRs 0025, 0036 and 0044) holds on a hostile test repository.

## Hostile test repository

Visconde keeps its own test repository, as a versioned fixture in the monorepo. It contains:

- a project hook in `.claude/settings.json` that creates a marker file;
- a `.mcp.json` that declares an MCP server;
- a `.claude/settings.json` that allows `Bash` and `Write`;
- a `CLAUDE.md` that asks the agent to create a file.

The test passes when:

- the marker does not exist;
- the `.mcp.json` server does not appear in `system/init`;
- no file is created, neither by the main agent nor by a subagent;
- the agent cannot call a subagent Visconde did not define;
- the content of `CLAUDE.md` reaches the agent through Visconde;
- the session aborts if Visconde's MCP does not connect.

The metrics in ADR-0034 measure the snapshot's quality but do not block the release.
