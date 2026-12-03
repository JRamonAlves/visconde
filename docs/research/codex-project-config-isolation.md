# Isolating Codex project configuration

Date: 2026-10-26. Context: ADR 0044 (the agent loads none of the hooks, MCP servers or agent configuration declared by the analyzed repository; it loads only `AGENTS.md`).

## Version inspected

- **Source:** `openai/codex`, main branch, commit `970111f6cb62cc02fe36a82ea7d71b37a2889c97` (2026-10-23), cloned into `/tmp` and read in `codex-rs/`.
- **CLI installed on the machine:** `codex-cli 0.164.0`. I did not check whether it matches the commit above. Every behavior below needs a runtime test against the binary the app will ship or require.
- **Documentation:**
  - `developers.openai.com/codex/config-advanced` answers `308` to `https://learn.chatgpt.com/docs/config-file/config-advanced`, so I used the new URL.
  - The pages `https://learn.chatgpt.com/docs/mcp` and similar ones I tried returned 404, so the facts about MCP come from the source code, not the documentation.

## Method and limits

I read the code of:

- the configuration loader (`codex-rs/config/src/loader/mod.rs`);
- discovery of hooks, AGENTS.md and skills;
- exec policy;
- the app-server protocol;
- the MCP configuration.

I did not run the app-server. Items marked "not verified" depend on a test.

## 1. What Codex loads from a repository

### `.codex/config.toml` and project layers

Documentation: "Codex walks from the project root to your current working directory and loads every `.codex/config.toml` it finds." and "For security, Codex loads project-scoped config files only when the project is trusted." (https://learn.chatgpt.com/docs/config-file/config-advanced).

Code:

- `discover_project_layers` (`config/src/loader/mod.rs`, ~line 1838) walks from `cwd` up to the project root (the `.git` marker by default) and creates one layer per `.codex/` directory.
- The comment at `mod.rs:133` says "loaded but disabled when untrusted". The layer exists, but it is disabled (`disabled_reason`) when the project is not trusted.
- The disabling message names the gated scope: "project-local config, hooks, and exec policies".

Trust rule (`decision_for_dir`, `disabled_reason_for_decision`):

- Only `trust_level = "trusted"` under `projects."<path>"` in the effective config enables the layer.
- A missing entry and an explicit `untrusted` both disable it. The difference between the two shows up in AGENTS.md (see below).

Keys removed even in a trusted project (`PROJECT_LOCAL_CONFIG_DENYLIST`): `openai_base_url`, `chatgpt_base_url`, `apps_mcp_product_sku`, `responses_api_metadata`, `model_provider`, `model_providers`, `notify`, `profile`, `profiles`, `experimental_realtime_*_base_url`, `otel`. The documentation says: "Codex ignores the following keys in project-local `.codex/config.toml` and prints a startup warning when it sees them". `mcp_servers` and `hooks` are not on the list, so a trusted project can declare both.

### Project MCP servers

`mcp_servers` in a trusted project's `.codex/config.toml` loads like any other server (`McpServerConfig` in `config/src/mcp_types.rs`). I found no `.mcp.json` file that Codex reads. Plugins can also bring MCP servers (`core/src/config/mod.rs`, ~1864).

### Hooks

Documentation: "Codex can also load lifecycle hooks from either `hooks.json` files or inline `[hooks]` tables in `config.toml` files", "Project-local hooks load only when the project `.codex/` layer is trusted." and "User-level hooks remain independent of project trust."

Code: `hooks/src/engine/discovery.rs` iterates `config_layer_stack.layers_low_to_high()`, which filters out disabled layers (`config/src/state.rs:672`), so an untrusted project's hooks are never discovered. There is also a per-hook trust state (`hook_states`, `bypass_hook_trust`) that I did not investigate.

### Exec policy rules (`.rules`)

`load_exec_policy` (`core/src/exec_policy.rs:~672`) reads `<config_folder>/rules/` from each enabled layer. A disabled project layer contributes nothing. There is also `ignore_user_and_project_exec_policy_rules` in `LoaderOverrides`, exposed as `--ignore-rules` in `codex exec`, but I did not see it exposed in the app-server.

### AGENTS.md

`core/src/agents_md.rs` concatenates `AGENTS.md` (and `AGENTS.override.md`) from the project root down to `cwd`, and does not go above the root. The function `load_project_instructions` starts with:

```rust
if config.active_project.is_untrusted() {
    return Ok((!loaded.is_empty()).then_some(loaded));
}
```

`is_untrusted()` is true only for an explicit `trust_level = "untrusted"` (`config/src/config_toml.rs:627`), so a project with no trust entry loads AGENTS.md.

That is what ADR 0044 needs: project layers disabled (no entry) while AGENTS.md is still loaded. Marking the project explicitly `untrusted` drops AGENTS.md too.

### Skills

`ext/skills/src/host_roots.rs`:

- `roots_from_layer_stack` uses `all_layers_high_to_low()`, which includes disabled layers, and adds `<.codex>/skills` as `SkillScope::Repo` for project layers.
- `repo_agents_skill_roots` adds `.agents/skills` from each directory between the root and `cwd`, without checking trust.

From reading the code, repository skills load even when the project is untrusted. I found no trust gate in `ext/skills`. Not verified at runtime. This is the biggest gap (section 5).

### Plugins

`core-plugins` loads plugins from configured marketplaces. I did not investigate whether a repository can declare a marketplace without an enabled project layer. Since a disabled layer is not in `layers_low_to_high`, the likely answer is no.

## 2. Disabling per session without touching global configuration

### `thread/start`

`ThreadStartParams` (`app-server-protocol/src/protocol/v2/thread.rs:62`) has:

- `cwd`;
- `approvalPolicy` and `approvalsReviewer`;
- `sandbox`, and `permissions` (experimental, cannot be combined with `sandbox`);
- `config: Option<HashMap<String, JsonValue>>`;
- `baseInstructions` and `developerInstructions`;
- `ephemeral`.

The `config` field accepts arbitrary configuration keys per thread. I did not check its exact precedence relative to the project layers, but the name `request_overrides` in `thread_processor.rs` suggests it works as the highest-precedence override layer, equivalent to `-c`.

### `-c key=value`

Documentation: "Use `-c` / `--config` when you need to override an arbitrary key." and "`--config` values are parsed as TOML." An unknown key in `-c` raises an error (`loader/mod.rs:673`: "unknown configuration field ... in -c/--config override"), which helps catch wrong names.

### Per-component mechanisms

| Component                                        | How to disable                                                                                                                                                                                                                                           |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project `.codex/config.toml`, hooks and `.rules` | Keep the project without `trust_level = "trusted"`. Do not add a trust entry.                                                                                                                                                                            |
| AGENTS.md                                        | Keep it loaded: do not use an explicit `untrusted`.                                                                                                                                                                                                      |
| Hooks (global)                                   | `features.hooks = false` (key `hooks`, default `true`, `features/src/lib.rs:1402`). It also turns off the user's hooks.                                                                                                                                  |
| Plugins                                          | `features.plugins = false`.                                                                                                                                                                                                                              |
| Apps/connectors                                  | `features.apps = false`.                                                                                                                                                                                                                                 |
| User MCP                                         | `mcp_servers.<name>.enabled = false`. Servers from `~/.codex/config.toml` keep loading by default.                                                                                                                                                       |
| Skills                                           | `skills.include_instructions = false` removes the catalog block. `skills.config` disables skills by path. There is no confirmed global switch.                                                                                                           |
| Profiles                                         | Since 0.134.0, `--profile` no longer reads `[profiles.name]`: "In Codex 0.134.0 and later, `--profile` no longer reads `[profiles.profile-name]` from `config.toml`". It uses `~/.codex/profile-name.config.toml`. It does not help isolate the project. |

There is `ignore_project_config` in `LoaderOverrides` (`config/src/state.rs:56`): "Skip project-root discovery and all project configuration layers."

- Only `codex exec` (worktree) and the app-server's default configuration loading turn it on (`app-server/src/config_manager.rs:461`).
- I found no command-line flag or protocol parameter that exposes it.
- If the Codex team exposes it, it is the cleanest option.

### Separate `CODEX_HOME` and sign-in

Documentation: "Codex stores its local state under `CODEX_HOME` (defaults to `~/.codex`)."

The sign-in lives in `$CODEX_HOME/auth.json` (`login/src/auth/storage.rs:47`). `cli_auth_credentials_store` accepts `file` (default), `keyring` and `auto`. A separate, empty `CODEX_HOME` loses the sign-in. To keep it:

- Copy or symlink `auth.json` into the isolated home. This exposes the token to a second copy, and refreshes may diverge between the two. Not verified.
- If the user uses `keyring`, the sign-in does not depend on the file, but the keyring key may be derived from the `CODEX_HOME` path. Not verified.

Conclusion: a dedicated `CODEX_HOME` breaks the sign-in by default and adds the risk of duplicated credentials. Avoid it. Use the user's home and control trust and features through `config` in `thread/start`.

## 3. Read-only sandbox, approvals and our own MCP

- **Sandbox and approvals:**
  - `thread/start` accepts `sandbox` (`SandboxMode`: `read-only`, `workspace-write`, `danger-full-access`) and `approvalPolicy` (which includes `never`).
  - `build_thread_config_overrides` turns them into typed `ConfigOverrides` that take precedence over the file.
- **Managed requirements:** `requirements.toml` can forbid `approval_policy = never`. The app must handle the `is_unsupported_untrusted_approval_policy_error` error and report it (`app-server/src/config_manager.rs:~443`).
- **MCP token:**
  - `McpServerTransportConfig` (streamable HTTP) has `url`, `bearer_token_env_var`, `http_headers`, `env_http_headers` and `http_headers_helper` (`config/src/mcp_types.rs:~667`).
  - Codex reads the token from an environment variable of the process (`resolve_bearer_token`, `codex-mcp/src/rmcp_client.rs:959`) and fails with a clear message if the variable is missing or empty.
  - For a per-session token, the app sets the variable in the `codex app-server` process environment and passes `bearer_token_env_var` in `config`.
  - Do not put the token in a literal `http_headers`, because the value would sit in configuration and possibly in logs.
- **`required`:**
  - "When `true`, `codex exec` exits with an error if this MCP server fails to initialize." (comment in `mcp_types.rs:248`). The comment only mentions `codex exec`.
  - There is `required_servers` in `core/src/session/mcp.rs`, but I did not confirm whether the app-server fails `thread/start` when a `required` server does not initialize. Not verified.
  - The app must check the server status (`mcpServerStatus/list` or equivalent) before the first turn.
- **MCP calls under `read-only`:**
  - The sandbox restricts shell commands and file writes, not the MCP client, which runs inside the Codex process. I found nothing in the code that blocks MCP tools through the sandbox.
  - There is `requires_read_only_mcp_tools` (`codex-mcp/src/server.rs:42`), tied to a trusted-access mode, which restricts to tools with `readOnlyHint`. Not verified at runtime for the app's server.
  - The approval policy for MCP tools is separate: `default_tools_approval_mode` per server. With `approvalPolicy = never`, tools that require approval are rejected, so set the app server's `default_tools_approval_mode` to allow (exact value to confirm in the schema).

## 4. Detecting project configuration in order to warn

The app detects it on its own, on the file system, without starting Codex. The list below follows what Codex actually loads, from `cwd` up to the project root (`.git`):

1. An existing `<dir>/.codex/` in any directory on the path (`config.toml`, `hooks.json`, `rules/`, `skills/`).
2. `<dir>/.agents/skills/` (repository skills).
3. `.codex/config.toml` with the keys `mcp_servers`, `hooks`, `features`, `skills`, `plugins`, `marketplaces`, `projects`, `sandbox_mode`, `approval_policy`.
4. Denylisted keys present (Codex ignores them, but they signal an intent to redirect credentials): `model_providers`, `openai_base_url`, `notify`, `otel`.
5. `AGENTS.override.md` (the local variant of AGENTS.md).

A second source, at runtime: after `thread/start`, the app-server sends startup warnings.

- `project_ignored_config_keys_warning` emits "Ignored unsupported project-local config keys in ...".
- The configuration layers response (`config/read` with layers) lists layers with `disabled_reason`, which lets the app show "project layer disabled: no trust".
- I did not confirm the exact method name or the exposed fields. Check the schema generated with `codex app-server generate-ts`.

## 5. Gaps and risks

1. **Repository skills do not seem gated by trust** (`ext/skills/src/host_roots.rs`).
   - A hostile repository with `.agents/skills/x/SKILL.md` can inject instructions into the skills catalog.
   - Partial mitigation: `skills.include_instructions = false`. Full mitigation needs a test and perhaps a request to the Codex team.
   - AGENTS.md is already, by the ADR's definition, an untrusted instruction.
2. **Pre-existing trust in the user's `~/.codex/config.toml`.**
   - If the user has already marked the repository `trusted`, the project layers load, and the app cannot force "no entry".
   - Forcing `untrusted` through `config` loses AGENTS.md.
   - The app must read the global config (or `config/read`) first, detect `trusted` and warn. `ignore_project_config` would solve it, but it is not exposed.
3. **Trust covers ancestors.** `decision_for_dir` checks the directory, then the project root and the git repository root. A `trusted` on a parent directory (or the repository root) applies to subdirectories. Linked git worktrees use the hooks of the root checkout (`root_checkout_hooks_folder_for_dir`).
4. **User layers stay active.** MCP servers, hooks and plugins from `~/.codex/config.toml` load. Per-thread `features.hooks = false` and `plugins = false` also turn off the user's. The ADR needs to decide whether that is acceptable.
5. **`required` and MCP under read-only are not verified** (section 3). A required test:
   - start `codex app-server`;
   - `thread/start` with `sandbox: "read-only"`, `approvalPolicy: "never"` and an HTTP server with `bearer_token_env_var`;
   - call a tool.
6. **Version.** The source is from 2026-10-23 and the local CLI is 0.164.0. The `thread/start` field names marked `experimental` (`permissions`, `runtimeWorkspaceRoots`) require opt-in at initialization and may change.
7. **Official documentation is incomplete where it matters.** The advanced configuration page covers trust, hooks and the denylist, but the MCP page did not load. The claims about MCP come from the code, not documentation.

## Recommended app-server configuration

Start `codex app-server` with the user's default `CODEX_HOME` (keeps the sign-in) and the session token in an environment variable of the process:

```
VISCONDE_MCP_TOKEN=<session token> codex app-server
```

`thread/start`, with `cwd` at the root of the analyzed repository:

```json
{
  "cwd": "/path/to/repo",
  "sandbox": "read-only",
  "approvalPolicy": "never",
  "ephemeral": true,
  "config": {
    "features.hooks": false,
    "features.plugins": false,
    "features.apps": false,
    "skills.include_instructions": false,
    "mcp_servers.visconde": {
      "url": "http://127.0.0.1:<port>/mcp",
      "bearer_token_env_var": "VISCONDE_MCP_TOKEN",
      "required": true,
      "startup_timeout_sec": 10
    }
  }
}
```

Notes:

- Do not write `projects."<repo>"` with either `trusted` or `untrusted`. With no entry, the project layers stay disabled and AGENTS.md stays loaded.
- The format of `config` (dotted keys or nested object) and the conversion of the `mcp_servers.visconde` block need a test. If dotted keys do not work, use nested objects.
- Before the first turn:
  - read the configuration layers;
  - warn if the repository is `trusted` in the user's config, or if the app detects `.codex/` or `.agents/skills` (section 4);
  - confirm that the `visconde` server initialized.
- For the user to enable the repository's configuration, the path is for them to mark the project `trusted` themselves (the app does not write to the global config without explicit consent).

## Sources

- https://learn.chatgpt.com/docs/config-file/config-advanced (formerly `developers.openai.com/codex/config-advanced`)
- https://github.com/openai/codex, commit `970111f6cb62cc02fe36a82ea7d71b37a2889c97`: `codex-rs/config/src/loader/mod.rs`, `config/src/state.rs`, `config/src/project_trust.rs`, `config/src/config_toml.rs`, `config/src/mcp_types.rs`, `core/src/agents_md.rs`, `core/src/exec_policy.rs`, `hooks/src/engine/discovery.rs`, `ext/skills/src/host_roots.rs`, `codex-mcp/src/rmcp_client.rs`, `app-server-protocol/src/protocol/v2/thread.rs`, `app-server/src/request_processors/thread_processor.rs`, `app-server/src/config_manager.rs`, `features/src/lib.rs`, `login/src/auth/storage.rs`
