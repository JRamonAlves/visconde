# Decisions

Record of Visconde's decisions, in chronological order. The statuses:

- `presumed`: a proposed decision nobody challenged, which still needs explicit confirmation.
- `proposed`: lists options with no choice made yet.
- `review pending`: an accepted decision the user will review.
- `deferred`: a topic left for later.
- `partially accepted`: only some of the ADR's options were chosen.
- `superseded by`: points to the ADR that took this one's place.

| ADR                                                            | Decision                                                                                           | Status                   |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------ |
| [0001](0001-electron-desktop-app.md)                           | Local desktop app in Electron, first for macOS and Linux                                           | accepted                 |
| [0002](0002-bring-your-own-subscription-no-own-harness.md)     | Use existing agents on the user's subscription, without our own harness                            | accepted                 |
| [0003](0003-audience-developers.md)                            | Initial audience: developers                                                                       | accepted                 |
| [0004](0004-agent-essential-no-file-tree.md)                   | The agent is essential and the app has no file tree                                                | accepted                 |
| [0005](0005-behavioral-view-first.md)                          | Behavioral view first, technical view on demand                                                    | accepted                 |
| [0006](0006-no-running-application.md)                         | The running application is out of scope                                                            | accepted                 |
| [0007](0007-progressive-discovery.md)                          | Progressive discovery with explicit uninvestigated regions                                         | accepted                 |
| [0008](0008-editing-by-selection-and-annotation.md)            | Editing through the map means selecting and writing the request                                    | accepted                 |
| [0009](0009-impact-includes-unedited-code-and-tests.md)        | Impact analysis covers unedited code and tests, before and after the edit                          | accepted                 |
| [0010](0010-single-repository-scope.md)                        | Investigation scope limited to one repository in the alpha                                         | accepted                 |
| [0011](0011-repository-test-conventions.md)                    | The agent investigates the repository's test conventions                                           | accepted                 |
| [0012](0012-alpha-0-0-1-scope.md)                              | 0.0.1 is exploration and the current snapshot only                                                 | accepted                 |
| [0013](0013-persistent-snapshot-revalidated-by-git.md)         | Persistent snapshot, revalidated from the Git diff                                                 | accepted                 |
| [0014](0014-typescript-tsx-first.md)                           | TypeScript and TSX are the first supported language                                                | accepted                 |
| [0015](0015-read-only-code-reader.md)                          | Read-only code reader, without calling the model                                                   | accepted                 |
| [0016](0016-one-agent-per-session.md)                          | One agent per session, chosen by the user's subscription                                           | superseded by 0053       |
| [0017](0017-app-owns-the-map.md)                               | The app stores the map; the agent sends structured updates                                         | accepted                 |
| [0018](0018-adapter-and-internal-mcp-integration.md)           | One adapter per agent and one internal MCP server per session                                      | accepted                 |
| [0019](0019-interactions-that-call-the-agent.md)               | "Analyze code" starts the agent; navigating is local                                               | accepted                 |
| [0020](0020-challenge-by-text.md)                              | Wrong interpretations are challenged in text                                                       | accepted                 |
| [0021](0021-visualization-from-app-elements.md)                | The agent composes the visualization from elements the app renders                                 | accepted                 |
| [0022](0022-evaluation-with-three-projects.md)                 | Evaluate the alpha with three projects of different sizes                                          | accepted                 |
| [0023](0023-symbol-anchored-references.md)                     | Code references anchored on symbols                                                                | accepted                 |
| [0024](0024-codex-first.md)                                    | Codex is the first integration; Claude Code comes later                                            | superseded by 0053       |
| [0025](0025-claude-code-through-the-users-cli.md)              | Claude Code comes in through the user's own CLI, without touching credentials                      | accepted                 |
| [0026](0026-two-documents-with-cross-references.md)            | Behavioral and technical views in separate documents, with cross-references                        | accepted                 |
| [0027](0027-closed-versioned-types.md)                         | Block and relation types come from closed, versioned lists                                         | accepted                 |
| [0028](0028-evidence-and-confidence.md)                        | Every claim on the map declares its evidence                                                       | accepted                 |
| [0029](0029-anchor-format.md)                                  | The anchor identifies file, symbol and hash, and the app validates it                              | accepted                 |
| [0030](0030-semantic-ids-chosen-by-the-agent.md)               | The agent chooses stable semantic IDs                                                              | accepted                 |
| [0031](0031-incremental-operations-and-compact-reads.md)       | The agent writes through incremental operations and reads through compact queries                  | accepted                 |
| [0032](0032-layout-by-the-app.md)                              | The app decides the layout                                                                         | accepted                 |
| [0033](0033-snapshot-location-chosen-by-the-user.md)           | The user chooses where the snapshot is stored                                                      | accepted                 |
| [0034](0034-initial-snapshot-metrics.md)                       | Initial metrics for evaluating the snapshot                                                        | accepted, review pending |
| [0035](0035-codex-through-the-installed-cli.md)                | 0.0.1 reuses the Codex CLI the user installed and signed in to                                     | superseded by 0053       |
| [0036](0036-read-only-agent-in-0-0-1.md)                       | The agent runs read-only in 0.0.1                                                                  | accepted                 |
| [0037](0037-apache-2-0-license.md)                             | Apache-2.0 license                                                                                 | accepted                 |
| [0038](0038-snapshot-location-set-when-opening-the-project.md) | The snapshot location is chosen when opening the repository, with the app directory as the default | accepted                 |
| [0039](0039-other-relation.md)                                 | The relation list has an `other` escape hatch                                                      | accepted, review pending |
| [0040](0040-cost-strategies.md)                                | Strategies to reduce cost and make the map verifiable                                              | partially accepted       |
| [0041](0041-map-appears-during-analysis.md)                    | The map appears while the analysis runs                                                            | accepted                 |
| [0042](0042-interrupted-analysis-keeps-the-map.md)             | A cancelled or failed analysis keeps what was done                                                 | accepted                 |
| [0043](0043-analysis-instructions.md)                          | Analysis instructions come from Visconde, and the agent consults the project's documentation       | accepted                 |
| [0044](0044-isolate-analyzed-repository-config.md)             | The agent ignores the analyzed repository's hooks, MCPs and settings                               | accepted                 |
| [0045](0045-mcp-over-local-http.md)                            | Visconde's MCP server runs over local HTTP, with a per-session token                               | accepted                 |
| [0046](0046-hostile-instructions-out-of-0-0-1.md)              | Defense against hostile instructions in the analyzed repository is out of 0.0.1                    | accepted                 |
| [0047](0047-interface-stack.md)                                | Stack: React, electron-vite, React Flow with ELK, Shiki and the TypeScript compiler API            | accepted                 |
| [0048](0048-pnpm-monorepo.md)                                  | pnpm monorepo with the map schema in its own package                                               | accepted                 |
| [0049](0049-one-document-per-deep-dive.md)                     | Each deep dive produces its own document                                                           | accepted                 |
| [0050](0050-0-0-1-definition-of-done.md)                       | 0.0.1 definition of done                                                                           | accepted                 |
| [0051](0051-distribution-deferred.md)                          | Distribution comes after 0.0.1                                                                     | deferred                 |
| [0052](0052-recursive-deep-dive-down-to-code.md)               | Deep dives are recursive and end at the code                                                       | accepted                 |
| [0053](0053-claude-code-only-agent.md)                         | Claude Code is the only agent                                                                      | accepted                 |
| [0054](0054-app-computes-the-anchor.md)                        | The agent names file and symbol; the app computes the rest of the anchor                           | accepted                 |
| [0055](0055-no-turn-limit.md)                                  | No turn limit: the agent decides when the analysis ends                                            | accepted                 |
