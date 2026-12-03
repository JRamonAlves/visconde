# How T3 Code integrates agents and what Visconde can reuse

Research on 2026-10-25. Scope: local Electron, macOS/Linux, TSX code visualization, read-only alpha 0.0.1, an initial semantic view and technical expansion on demand. This document holds research and recommendations, not implementation.

## Conclusion for the decision

T3 drives existing runtimes through adapters. In the public code consulted:

- Codex runs as a `codex app-server` subprocess, with structured messages over stdin/stdout.
- Claude runs through `@anthropic-ai/claude-agent-sdk`, which starts and drives the Claude Code executable.
- T3's common interface handles sessions, turns, events and replies to approval requests.

Visconde can adopt this separation without building an agent's execution loop. [Common adapter][adapter], [Codex process][codex-process], [Claude execution][claude-query].

For the alpha, I recommend starting with the Codex app-server and keeping a second adapter planned for Claude Code. If choosing between the two is a launch requirement, the Claude path needs specific validation of authentication and support. The SDK T3 uses proves technical feasibility; it does not transfer any commercial authorization T3 may have to Visconde.

## Source and limits of the inspection

- **Local install:** the inventory of names under `/Users/vtex-ramon/workspaces` revealed no checkout identifiable as T3 Code. I did not examine the app's private configuration.
- **Public source:** the [official site](https://t3.codes/) names `pingdotgg/t3code` as the repository. I cloned the public source into `/tmp/visconde-t3-research.i9jzvn/t3code`, without installing dependencies or running project scripts.
- **Revision:** [`38162960213e4952d6d225c5054c3976234f41e6`](https://github.com/pingdotgg/t3code/commit/38162960213e4952d6d225c5054c3976234f41e6), committed `2026-10-25T13:44:35-07:00`. Every code link below pins that SHA.
- **Providers covered:** the public registry includes Codex, Claude, Cursor, Grok, OpenCode, Antigravity, Pi, Muse and the ACP Registry. I investigated only Codex and Claude in detail. Having a driver does not prove feature parity across providers. [Registry][drivers].
- **Not done:**
  - I did not compare this checkout with the installed app or run the adapters.
  - I did not use this conversation's MCP tool metadata as evidence of the implementation.
- **Safety:**
  - I read no tokens and changed no real authentication, threads or MCP configuration.
  - I checked the ancestor paths and the empty repository before writing; I found no additional `AGENTS.md`.
  - The instructions given in the conversation still apply.

## Connection, transport and the adapter's responsibility

### Codex

T3 picks `binaryPath` or `codex`, builds arguments starting with `app-server`, supplies the environment and `CODEX_HOME` when configured, and creates the process.

- Its client connects the child's output to protocol reading and the child's input to writing.
- The parser accumulates fragments up to the newline, including messages split across chunks.
- So it does not interpret the terminal's visual interface.

[Process startup][codex-process], [arguments][codex-args], [pipes][codex-pipes], [parser][codex-parser].

The adapter sends `initialize` and `initialized` once per shared connection. It creates conversations with `thread/start` and resumes with `thread/resume`, resending the thread's MCP configuration. [Handshake][codex-init], [creation and resume][codex-resume].

The official documentation describes:

- bidirectional JSON-RPC without the `jsonrpc` field, with one JSON object per line on the default stdio transport;
- `thread/list`, `thread/read` and history pagination. Listing or reading a conversation is not the same as resuming it;
- `turn/start.outputSchema`, which requests a structured result per turn.

[OpenAI Docs: app-server](https://learn.chatgpt.com/docs/app-server).

### Claude Code

The main path observed uses the Agent SDK's `query({ prompt, options })`.

- The input is an `AsyncIterable` fed by a queue, and the output also becomes an async stream.
- The options include model, partial messages, directory, tools, permissions and executable path.
- On macOS/Linux, T3 supplies a spawner with pipes and a process group, so MCP subprocesses are terminated too and no orphaned children are left.

[Query and MCP registration][claude-query], [input and output][claude-stream], [options][claude-options], [process group][claude-process].

That is different from saying T3 just runs `claude -p` and reads text. The API the app uses is the SDK; the CLI remains the runtime it drives. I did not audit the SDK dependency's internal code in this research.

There is a documented alternative for a smaller adapter: `claude -p` with `--output-format stream-json --verbose --include-partial-messages`.

- For a structured result, the documentation shows `--output-format json --json-schema`.
- Capture `session_id` and use `--resume <id>`.
- The documentation also distinguishes SIGINT, which interrupts the turn, from SIGTERM, which may leave it with no recorded result.

This is an option for Visconde, not a description of T3's main adapter. [Claude: programmatic execution](https://code.claude.com/docs/en/headless).

### Limit of the abstraction

`ProviderAdapterV2SessionRuntime` offers `ensureThread`, `resumeThread`, `startTurn`, `interruptTurn`, `respondToRuntimeRequest`, `readThreadSnapshot` and an event stream. Optional features stay optional.

This is the reusable part of the design: the UI does not need to know Codex's RPCs or the Claude SDK's messages. Copying T3's full orchestration would bring functions the alpha does not need, such as subagents, rollback and background work. [Contract][adapter].

## Subscription and authentication

### Codex has two paths in T3

1. **Existing CLI.** The user installs Codex on the machine and signs in. T3 documents `codex login` and reusing that install. The driver distinguishes this path from `setupMode: "managed"`. [T3 guide][codex-guide], [mode selection][codex-driver].
2. **Managed install with ChatGPT.**
   - T3 acquires the executable, prepares its own directory and configures `openai_token_sharing` against `https://api.openai.com/v1`, with Responses and WebSockets disabled.
   - An authentication command queries T3's token broker.
   - The code strips environment overrides that could redirect the credential.
   - Authorization uses PKCE, a persistent host identifier and plan-sharing scopes.

   [Managed runtime][codex-managed], [authorization][codex-auth].

So it would be wrong to sum up the current public version as "T3 never manages authentication". It offers both strategies. Visconde can start with the user's signed-in install and defer managed onboarding.

OpenAI documents ChatGPT plan sharing for open, locally hosted apps. That consent does not grant access to ChatGPT conversations. The flow includes client registration and a stable host identity. [OpenAI Docs: overview](https://developers.openai.com/siwc/token-sharing-open-source).

The official app-server example:

- passes the app's own access token to the subprocess through the environment;
- identifies the app in `clientInfo`;
- says to renew the token, restart the process and resume the thread.

That example uses `env_key`; the inspected T3 uses a per-command broker. They are not identical implementations. Never use reading another app's tokens as an onboarding shortcut. [OpenAI Docs: app-server with ChatGPT](https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server).

### Claude requires separating technical execution from authorization

T3 queries the SDK's `initializationResult()` and gets metadata such as `subscriptionType`, `tokenSource` and `apiProvider`. The probe sends no prompt to the model. This shows recognition of a signed-in install, including by subscription; it does not prove which agreements authorize T3 to distribute it that way. [Probe][claude-auth].

The Agent SDK documentation states that third parties may not offer claude.ai login or rate limits in their products without prior approval, and points to API authentication. [Claude: Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview).

The compliance page also covers products that run the unmodified Claude Code binary:

- It allows them to keep the binary's own authentication methods, with each user paying for and authenticating their own usage.
- It forbids collecting, storing or intermediating claude.ai credentials.
- It clarifies that the restriction does not stop the user from signing in to the intact binary with their subscription.

[Claude: compliance, offering the CLI and credentials](https://code.claude.com/docs/en/legal-and-compliance).

My technical reading is that driving the intact CLI, with authentication completed in Anthropic's flow, deserves a separate assessment from offering one's own agent via the SDK with claude.ai login. The exact combination Visconde proposes needs confirmation from Anthropic before promising subscription support. This research does not determine the legal classification and does not presume any private T3 agreement.

## Threads, sessions and persistence

The code separates identities that should not collapse into a single column in Visconde:

- `appThreadId`: a conversation owned by T3, with presentation state and a link to the project.
- `providerInstanceId`: the selected provider configuration/instance.
- `providerSessionId`: a runtime session managed by T3. Do not assume it matches the conversation's native ID.
- `nativeThreadRef.nativeId`: the native identifier used to continue the conversation with the provider.

The Codex mapping keeps all these fields. The database has separate tables for provider sessions, threads and turns, plus events and a relation between sessions and app threads. So the displayed history does not depend only on keeping the process alive. [Mapping][native-ids], [persistence][persistence], [persisted events][events-db], [bindings][bindings].

Resuming:

- **Codex:** `thread/resume` takes the native ID and uses `excludeTurns: true`.
- **Claude:**
  - T3 allocates an ID for the conversation, passes `sessionId` at creation and `resume` when continuing.
  - After releasing an idle process, it uses persisted turns to decide that it must resume the session.

[Codex][codex-resume], [Claude creation][claude-create], [Claude identity][claude-options], [Claude recovery][claude-recovery].

The name `providerSessionId` also appears in the MCP credential registry, where it identifies an authorization namespace generated by the registry itself. Do not confuse that UUID with the CLI session. [MCP registry][mcp-registry].

I did not confirm a universal importer for all external conversations from the terminal or the official apps. The evidence above establishes creation, linking and resumption of the conversations T3 drives. For the alpha, keeping only sessions created by Visconde avoids depending on private formats and on discovering other apps' histories.

## Streaming, cancellation and approvals

**Codex:**

- It emits `item/agentMessage/delta`; the adapter accumulates the deltas per turn/item.
- Requests such as `item/commandExecution/requestApproval` become pending records, with an awaited decision and an event for the app. The reply resolves the matching request.
- Cancelling calls `turn/interrupt` with the native IDs.

[Deltas][codex-deltas], [approval][codex-approval], [reply][codex-response], [interruption][codex-interrupt].

**Claude:**

- T3 consumes SDK messages, calls `queryRuntime.interrupt()` to interrupt and `close` to shut down.
- `canUseTool` translates requests into T3's own events and waits for replies.
- The code distinguishes tool availability, pre-approval and permission mode; for reading, it narrows the tool set and may use `dontAsk`.

[Streaming and interruption][claude-stream], [callback][claude-approval], [read policy][claude-readonly].

For Visconde:

- Partial progress should feed a provisional visualization.
- Only a completed turn with validated output should replace the persisted snapshot.
- Cancellation, failure and completion need distinct states.
- I recommend rejecting any write attempt in the alpha, instead of opening an approval that would undermine the read-only promise.

## MCP: registration, lifetime, trust and installation

### T3's internal MCP

The app offers an HTTP `/mcp` endpoint. The registry:

- creates a random 32-byte credential, keeps its hash in memory, and ties the authorization to the thread, the provider instance and the capabilities;
- uses a default activity window of 24 hours. A valid call renews activity, while calls with an already-expired credential do not reactivate it;
- lets the trusted runtime update its activity;
- supports revocation per thread, per namespace and globally.

The manager reuses compatible credentials, or revokes and issues another. [Registry and lifetime][mcp-registry], [validation and revocation][mcp-lifetime], [session lifecycle integration][mcp-lifecycle].

Registering the server per agent:

- **Codex:** T3 injects `mcp_servers.t3-code` into the thread's create/resume configuration.
- **Claude:** T3 prepares an HTTP entry and calls `setMcpServers()` after opening the query. The comment explains that this sends credentials over stdin, keeping them out of the process arguments.

These paths register the internal server without running `codex mcp add` or `claude mcp add` and without rewriting the user's global configuration. [Codex configuration][codex-mcp], [Claude configuration][claude-mcp], [Claude dynamic registration][claude-query].

The endpoint requires authentication. The implementation also checks access in the handlers and rejects write operations for external clients authorized only to read. Annotations such as `readOnlyHint` do not replace these controls. [Middleware][mcp-http], [access control][mcp-access].

There is also another flow: agents T3 did not start can connect to the environment's `/mcp` via OAuth and receive access the user approved. That is different from a thread's internal credential. Visconde's alpha does not need to expose this external access. [Outside agents guide][outside-agents], [alternative authentication in the middleware][mcp-http].

### The user's external MCPs

The Codex override replaces only the `t3-code` entry, keeping the other configured servers. T3's guide says to restart the session after changing MCPs, plugins or skills, keeping the conversation. In the paths examined, I found no evidence sufficient to describe a generic MCP server installer in T3. [Override][codex-mcp], [session restart][restart-guide].

Where MCP configuration lives:

- **Codex:** MCPs live in `~/.codex/config.toml` or in a trusted project's `.codex/config.toml`. Entries can point to a local command or an HTTP URL.
- **Claude:**
  - The local and user scopes live in `~/.claude.json`, while the project scope uses `.mcp.json`.
  - The Claude documentation warns that headless/SDK sessions load project MCPs without the interactive prompt.
  - `--strict-mcp-config` limits the sources loaded, subject to managed policies.

[OpenAI Docs: MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli), [Claude: MCP scopes and trust](https://code.claude.com/docs/en/mcp).

Configuring and installing are different:

- **Configuring** means recording the command, arguments, URL, environment, scope and authentication.
- **Installing** means obtaining the executable and its dependencies.
  - A command using `npx` or `uvx` may download code at startup.
  - A remote URL requires no local install of the server.

So saving an entry does not prove the server exists, started or is trustworthy. That distinction must show up in any future Visconde MCP configuration.

## Recommended slice for alpha 0.0.1

The proposals below are product decisions derived from the research, not features already implemented in Visconde.

1. **Separate process.** Keep the Electron UI separate from the process that drives the agents.
   - The adapter offers availability detection, starting/resuming analysis, receiving events, cancelling and shutting down.
   - Keep the Codex or Claude Code runtime and its existing tools.
2. **The user's own CLI.** Start with the CLI the user signed in to.
   - Show the provider, version, connection state and an actionable error.
   - Detected authentication and a model list do not replace a real successful turn.
   - Defer managing installs, multiple accounts and our own OAuth.
3. **Semantic result contract.** Define it as functional areas, responsibilities, relations and evidence at file/symbol/lines.
   - Ask for technical detail only for the expanded node.
   - Show TSX snippets as on-demand evidence, with no IDE tree and no editing.
4. **Own snapshot outside the analyzed project.**
   - It holds:
     - the schema version and the project identity;
     - the Git revision when there is one, and the hashes of the analyzed files;
     - the date, the provider/model and the native IDs;
     - the validated result.
   - The agent session helps continue the analysis, while the snapshot lets the visualization reopen without calling the model.
   - Code changes should mark evidence as stale.
5. **Read-only by configuration and capability.** Restrict it to the selected project.
   - In Codex, use a read-only filesystem policy and deny escalations.
   - In Claude, limit tools and deny writes; plan mode alone is not a sandbox.
   - Do not copy T3's permissive modes as the default.
   - Validate the guarantee on macOS and Linux before announcing it.
6. **Inherited hooks, plugins and MCPs.** Control these too. An external subprocess does not become safe just because the prompt asks it to read.
   - T3's own code warns that `mcp_servers={}` merges in Codex rather than removing existing servers.
   - An empty policy must be verified, not presumed.

   [Example in T3][codex-mcp-off].

7. **No MCP marketplace at first.** The agent can produce a structured result without our own MCP.
   - If semantic expansion needs to query a local index, add a Visconde server later, with read operations, per-project scope and a per-session credential.
   - The app writes the validated snapshot; the agent gets no tool for writing to the project.

## What still needs confirmation

- **Authorization:** authorization and support for the specific combination of intact CLI, programmatic control and Claude subscription in Visconde. The official pages distinguish scenarios; they do not settle this product automatically.
- **Minimum versions:** the minimum CLI/SDK versions compatible with the chosen subset. I ran no tests of compatibility, subscription usage, cancellation or resumption.
- **The read-only guarantee:** whether it holds against hooks, commands, plugins and MCPs, including when the process exits unexpectedly. The code consulted does not replace Visconde's own validation on both operating systems.
- **Outside this research's evidence:** importing external histories, MCP Apps parity and the behavior of the other providers.
- **The private install:** it may differ from this public SHA. No conclusion here identifies its code or its commercial agreements.

[adapter]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/packages/provider-core/src/server/ProviderAdapter.ts#L543-L625
[drivers]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/provider/builtInDrivers.ts#L18-L38
[codex-process]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L1535-L1577
[codex-args]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/provider/codexLaunchArgs.ts#L5-L15
[codex-pipes]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/packages/effect-codex-app-server/src/_internal/stdio.ts#L13-L22
[codex-parser]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/packages/effect-codex-app-server/src/protocol.ts#L406-L430
[codex-init]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L1777-L1803
[codex-resume]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L6600-L6669
[claude-query]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L920-L999
[claude-stream]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L1021-L1140
[claude-options]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L1377-L1470
[claude-process]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L322-L349
[codex-guide]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/docs/user/providers-codex.md#L1-L26
[codex-driver]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/provider/Drivers/CodexDriver.ts#L112-L139
[codex-managed]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/provider/CodexManagedRuntime.ts#L22-L137
[codex-auth]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/provider/CodexChatGptAuth.ts#L515-L540
[claude-auth]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/provider/ClaudeProvider.ts#L330-L392
[native-ids]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L837-L873
[persistence]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/persistence/Migrations/055_OrchestrationV2.ts#L128-L175
[events-db]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/persistence/Migrations/055_OrchestrationV2.ts#L16-L37
[bindings]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/persistence/Migrations/OrchestrationV2/ProviderSessionBindings.ts#L4-L27
[claude-recovery]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L9616-L9638
[claude-create]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L10479-L10528
[codex-deltas]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L4243-L4255
[codex-approval]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L5114-L5166
[codex-response]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L7227-L7263
[codex-interrupt]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L7072-L7092
[claude-approval]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L9169-L9255
[claude-readonly]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L2295-L2404
[mcp-registry]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/mcp/McpSessionRegistry.ts#L59-L136
[mcp-lifetime]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/mcp/McpSessionRegistry.ts#L140-L189
[mcp-lifecycle]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/ProviderSessionManager.ts#L437-L490
[codex-mcp]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L1326-L1354
[claude-mcp]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L1538-L1568
[mcp-http]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/mcp/McpHttpServer.ts#L149-L181
[mcp-access]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/mcp/McpToolAccess.ts#L68-L115
[outside-agents]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/docs/user/outside-agents.md#L1-L76
[restart-guide]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/docs/user/composer.md#L224-L235
[codex-mcp-off]: https://github.com/pingdotgg/t3code/blob/38162960213e4952d6d225c5054c3976234f41e6/apps/server/src/textGeneration/CodexTextGeneration.ts#L40-L49
