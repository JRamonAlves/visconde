# Contributing

## Setup

Use Node 22 (see `.node-version`) and pnpm 9 (`corepack enable` picks the version in `package.json`).

```sh
pnpm install
pnpm dev
```

## Before opening a pull request

```sh
pnpm check       # lint, format check, typecheck, unused code, unit tests
pnpm test:e2e    # builds the app and drives it with Playwright
```

`pnpm format` rewrites files with Prettier. `pnpm lint --fix` applies the ESLint fixes that are safe.

## What CI enforces

Every pull request runs:

| Check       | Command              | Catches                                                                                  |
| ----------- | -------------------- | ---------------------------------------------------------------------------------------- |
| Lint        | `pnpm lint`          | Type-aware ESLint: no `as` casts, no `any`, exhaustive switches, valid TSDoc             |
| Format      | `pnpm format:check`  | Code not formatted with Prettier                                                         |
| Typecheck   | `pnpm typecheck`     | Type errors in every package                                                             |
| Unused code | `pnpm knip`          | Unused files, exports and dependencies                                                   |
| Build       | `pnpm build`         | The app no longer bundles                                                                |
| Unit tests  | `pnpm test`          | Regressions, on Linux, macOS and Windows                                                 |
| Coverage    | `pnpm test:coverage` | Reported on the pull request; no minimum yet                                             |
| End-to-end  | `pnpm test:e2e`      | The Electron app no longer opens a repository                                            |
| PR title    | —                    | A title that does not follow [Conventional Commits](https://www.conventionalcommits.org) |

`main` only accepts squash-merged pull requests with every check green, so the PR title becomes the commit message.

## Conventions

- Everything is written in English, with the terms in `GLOSSARY.md`.
- TypeScript follows `AGENTS.md`: parse data at boundaries, no casts, TSDoc on every export.
- Decisions with lasting impact get an ADR in `docs/adr/`.
