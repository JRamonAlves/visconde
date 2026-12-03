## Language

Write everything in the repository and on GitHub in English: code, comments, UI text, tests, docs, ADRs, issues, pull requests and commit messages. Use the English terms in `GLOSSARY.md`.

## Agent skills

### Issue tracker

Issues live in GitHub Issues (`JRamonAlves/visconde`), via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## TypeScript

Before writing or reviewing TypeScript, load the `ts-best-practices` skill (installed at user level, from `poteto/noodle`) and apply every rule. Data crossing a boundary (IPC, files, agent output) arrives as `unknown` and is parsed.

Document with TSDoc: every export and every non-obvious internal function gets a `/** */` comment. Keep the summary to one sentence on what it does. Use `@param name - …` and `@returns` when the signature alone leaves doubt, `@remarks` for the why (cite ADRs here), `{@link X}` for references, and `@packageDocumentation` at a package's entry point. A props type gets a named `XProps` interface with each field documented.

## Checks

Run `pnpm check` before committing and `pnpm test:e2e` when the change touches the app's behavior; CI runs both, as listed in `CONTRIBUTING.md`. Fix lint findings in the code rather than disabling rules. Pull request titles follow Conventional Commits, because squash merges turn them into the commit on `main`.
