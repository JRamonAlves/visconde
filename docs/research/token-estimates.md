# Token estimates for reading code

Research done on 2026-10-25. Scope: support the design of version 0.0.1 of an Electron viewer, with read-only code and an on-demand semantic snapshot. No private project was accessed. There were no calls to model APIs, no use of credentials and no running of scripts from the downloaded repositories.

## Planning numbers

The numbers below are the file contents in **one pass over the text**, without prompts, file names, line numbering, extra tool output or agent responses. `k` means a thousand tokens. Measurements use `tiktoken 0.12.0`, encoding `o200k_base`.

| Case                                                                              |                           Source tokens in one pass | Nature of the number                                            |
| --------------------------------------------------------------------------------- | --------------------------------------------------: | --------------------------------------------------------------- |
| Private project, 7k backend lines and 17k frontend lines, counting physical lines | Reference **187k**; planning range **150k to 270k** | Inferred from public TS/TSX samples                             |
| Same project, if the 24k lines exclude comments and blank lines                   | Reference **212k**; planning range **180k to 320k** | Inferred with a different LOC denominator                       |
| Redis 7.2.4 engine, C/H scope defined below                                       |                                       **1,290,281** | Exact local measurement for this corpus and tokenizer           |
| Small production code, Zustand 5.0.3, `src/` with 1,344 physical lines            |                                          **10,244** | Exact local measurement; tests and docs left out                |
| Hypothetical TS/TSX project with 4k physical lines                                |                                      **20k to 40k** | Illustrative extrapolation, without measuring a 4k-line project |

For a presentation that needs a single rough number for the private project, **200k source tokens** is a useful reference. The combined range of 150k to 320k makes the doubt about how lines were counted explicit. It is neither a statistical interval nor a guarantee of fitting in a model.

Showing local files, highlighting syntax, navigating symbols or rendering an already-saved snapshot costs **zero LLM tokens**, as long as those operations are local and call no model. Generating or updating the snapshot with an agent costs the tokens that actually go into and come out of the calls. Read-only mode prevents changes but does not eliminate inference cost.

## Corpus and pinned revisions

The historical versions below are reproducible samples. They do not necessarily represent current versions or dependency recommendations. Taxonomy is archived, per its README; it is still useful as a TSX text sample.

| Primary source                                                                                  | Measured revision                                          | Slice                                                                        |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [NestJS](https://github.com/nestjs/nest/tree/d0fb875e23e3e6baae8537efd41d54709acade0c)          | `d0fb875e23e3e6baae8537efd41d54709acade0c`, tag `v10.4.15` | `packages/core/**/*.ts` and, separately, TS/TSX files inside `sample/*/src/` |
| [Taxonomy](https://github.com/shadcn-ui/taxonomy/tree/298a8857c7128a0d121e7f699dfd729f23b3966d) | `298a8857c7128a0d121e7f699dfd729f23b3966d`                 | Tracked `.tsx` and `.ts` files, counted separately                           |
| [Zustand](https://github.com/pmndrs/zustand/tree/3f9127f4ebc9c846ac6ace3f502af199280ae884)      | `3f9127f4ebc9c846ac6ace3f502af199280ae884`, tag `v5.0.3`   | Every `.ts` in `src/`, including declarations kept in the project            |
| [Redis](https://github.com/redis/redis/tree/d2c8a4b91e8c0e6aefd1f5bc0bf582cddbe046b7)           | `d2c8a4b91e8c0e6aefd1f5bc0bf582cddbe046b7`, tag `7.2.4`    | `.c` and `.h` files directly in `src/`, with the exclusions below            |

Nest provides both internal framework code and backend examples. Taxonomy provides components, pages, layouts and routes of a Next.js app. Its TSX includes server components, interface content and inline SVG; it does not represent only code that runs in the browser. Zustand is a small library in the production slice, not a full application nor a whole repository under 5k lines counting tests and docs.

### Inclusion rules

- Only Git-tracked files are selected. Each file counts once, even if another file has identical content.
- Original UTF-8 text, comments, headers and whitespace stay in the tokenizer input. There is no minification, comment stripping or reformatting.
- Dependencies, vendor code, builds, minified files, binaries and lockfiles are left out. Selecting by extension also excludes CSS, images, Markdown/MDX, manifests and JSON configuration from the TS/TSX corpus.
- Tests in `test`, `tests` and `__tests__` directories, plus `.spec.*` and `.test.*` files, are left out. Nest's backend examples are included only in the sample labeled as examples.
- The two generated `graphql.schema.ts` files in the Nest examples are left out. Importing generated code does not make the importing file generated.
- In Redis, `deps/`, `tests/`, example modules in `src/modules/`, docs and scripts are left out. Conditional tests embedded in production files, such as `REDIS_TEST` blocks, stay: reading the whole file also reads those blocks.

The main Redis scope holds server code, data structures, persistence, replication, Sentinel, module support and the AOF/RDB checkers. It is the database engine's own code, not an application that uses Redis nor data stored at runtime.

Additional Redis exclusions, applied literally by the script:

- Clients and tools: `redis-cli.c`, `redis-benchmark.c`, `cli_commands.c`, `cli_commands.h`, `cli_common.c`, `cli_common.h`, `sparkline.c`, `sparkline.h`.
- Helpers incorporated or adapted from third parties: `crc16.c`, `geohash.c`, `geohash.h`, `geohash_helper.c`, `geohash_helper.h`, `lzf.h`, `lzfP.h`, `lzf_c.c`, `lzf_d.c`, `mt19937-64.c`, `mt19937-64.h`, `pqsort.c`, `pqsort.h`, `rand.c`, `rand.h`, `setproctitle.c`, `sha1.c`, `sha1.h`, `sha256.c`, `sha256.h`, `siphash.c`, `strl.c`. The files' own headers record their origin. This is an operational boundary of the corpus, not a full authorship audit.
- Table and art: `crc16_slottable.h` and `asciilogo.h`. Test helper: `testhelp.h`.
- `commands.def` is left out because it is generated. The [pinned Makefile](https://github.com/redis/redis/blob/d2c8a4b91e8c0e6aefd1f5bc0bf582cddbe046b7/src/Makefile#L438) shows it is generated from `src/commands/*.json`. Those JSON files are command definitions, not user data, and get a separate additional count.

## Measurements

A physical line is each LF-delimited line, including the last one if it does not end in LF. [cloc](https://github.com/AlDanial/cloc), version 2.10, splits lines into blank, comment and code. The classification is cloc's, not a semantic analysis. In every group, the sum of those three categories matches the independent physical count.

| Corpus                                | Files | Physical lines |  Blank | Comments | Code, cloc | `o200k_base` tokens | `cl100k_base` tokens |
| ------------------------------------- | ----: | -------------: | -----: | -------: | ---------: | ------------------: | -------------------: |
| Nest core                             |   172 |         13,627 |  1,302 |      871 |     11,454 |              90,343 |               89,406 |
| Nest examples                         |   281 |          4,366 |    542 |       65 |      3,759 |              26,704 |               26,216 |
| Taxonomy TSX                          |    94 |          6,253 |    612 |        8 |      5,633 |              51,877 |               50,672 |
| Taxonomy TS                           |    31 |          1,258 |    173 |       44 |      1,041 |               7,016 |                6,952 |
| Zustand `src/`                        |    15 |          1,344 |    150 |       77 |      1,117 |              10,244 |               10,147 |
| Redis engine C/H                      |   131 |        131,508 | 13,599 |   31,972 |     85,937 |           1,290,281 |            1,285,028 |
| Redis C/H including clients and tools |   139 |        144,307 | 14,556 |   33,235 |     96,516 |           1,407,985 |            1,402,187 |
| Redis command definitions JSON        |   392 |         23,626 |      2 |        0 |     23,624 |             133,092 |              133,073 |

The two Redis C/H rows overlap; do not add them. Engine plus JSON definitions comes to **1,423,373 tokens**. C/H with clients, tools and JSON comes to **1,541,077 tokens**. None of these totals includes the whole checkout indiscriminately.

I used [`tiktoken`](https://github.com/openai/tiktoken) locally, summing `len(encoding.encode_ordinary(text))` per file. The main encoding is `o200k_base`; `cl100k_base` shows the sensitivity to another public encoding. Their [vocabularies and patterns are defined in version 0.12.0](https://github.com/openai/tiktoken/blob/0.12.0/tiktoken_ext/openai_public.py). The per-file sum may differ slightly from tokenizing a concatenated text, on top of the separators and metadata added in real use.

**These are not measurements of Codex or Claude Code usage.** Codex and Claude Code are agents that may use different models. I did not map the chosen tokenizer to a concrete subscription model. The difference between the two encodings stayed under 2.4% in these samples, but that does not bound the error for Claude or any other model. Anthropic's documentation offers [counting per model and structured message](https://platform.claude.com/docs/en/build-with-claude/token-counting); that endpoint was not called.

## Estimating the 24k private lines

The ratios below use the files' full text in the numerator. The per-code-line column **still includes the tokens of the file's comments and whitespace**; only the denominator changes.

| Sample                  | Tokens per physical line | Tokens per code line, cloc |
| ----------------------- | -----------------------: | -------------------------: |
| Backend, Nest core      |                     6.63 |                       7.89 |
| Backend, Nest examples  |                     6.12 |                       7.10 |
| Interface, Taxonomy TSX |                     8.30 |                       9.21 |
| TS support, Taxonomy    |                     5.58 |                       6.74 |
| TS library, Zustand     |                     7.62 |                       9.17 |

Applying the exact Nest core and Taxonomy TSX averages:

```text
If they are physical lines:
7,000 × (90,343 / 13,627) + 17,000 × (51,877 / 6,253)
≈ 187,446 source tokens

If they are code lines per cloc:
7,000 × (90,343 / 11,454) + 17,000 × (51,877 / 5,633)
≈ 211,773 source tokens
```

For planning, I widen the observed ratios to accommodate a different coding style:

- **Physical lines:** 5 to 9 tokens per backend line and 7 to 12 per frontend line give 154k to 267k tokens, rounded to **150k to 270k**.
- **Code lines:** 6 to 12 and 8 to 14, respectively, give 178k to 322k, rounded to **180k to 320k**.

These margins are planning choices, not percentiles of a population. The private backend and frontend were assumed comparable to TS and TSX. An application with extensive SQL, large object literals, inline SVG, translations, very long lines or another language may fall outside them. Neither a framework sample nor a single frontend represents every personal application.

There is also no universal token ceiling for a project under 5k lines. Provisionally using 5 to 10 tokens per physical line suggests 5k to 10k tokens for 1k lines, or 20k to 40k for 4k. This only extrapolates the order of magnitude of the TS/TSX samples; very dense files may exceed the range.

## Source volume, context and session usage

Source volume is a property of the corpus and the tokenizer. The context window limits the usable content in one request; it has to fit instructions, history, tools and room for generation. It is not the same as the accumulated token count of a session. The limits depend on the model. [OpenAI's documentation on context](https://developers.openai.com/api/docs/guides/conversation-state#managing-the-context-window) distinguishes input, output and applicable reasoning tokens. So 200k source tokens do not guarantee the whole project fits in one call.

Agents search and read files as the task requires. Claude Code documents its exploration loop, tools and [what takes up the context](https://code.claude.com/docs/en/how-claude-code-works). The [Codex CLI](https://learn.chatgpt.com/docs/codex/cli) also works by exploring the repository with local tools. Opening the project does not mean sending every file. Conversely, a passage already read can reappear in the history of later calls without a new read from disk.

An illustrative formula for the session:

```text
S = tokens of the full corpus in one pass
f = fraction of the source tokens actually explored, between 0 and 1
r = average number of times that material appears in the model inputs
H = sum of the other inputs across all calls
O = sum of tokens generated across all calls

Accumulated input I ≈ S × f × r + H
Accumulated total T ≈ I + O
```

- **`r`** includes re-presentation in the history, not just explicit rereads.
- **`H`** includes prompts, instructions, tool schemas, paths, numbered lines, summaries and re-presented earlier outputs, without counting again the code already covered by `S × f × r`.
- **`O`** includes generated tool calls, intermediate text and the final snapshot; reasoning tokens must be considered when the model counts them.
- **`f`** is a fraction of tokens, not a percentage of files.

None of these parameters was measured in real agent sessions.

| Assumed scenario                         |         S |    f |   r |      H |     O |   Input I |   Total T |
| ---------------------------------------- | --------: | ---: | --: | -----: | ----: | --------: | --------: |
| Read the whole small Zustand corpus once |    10,244 | 100% |   1 |  4,000 | 2,000 |    14,244 |    16,244 |
| Explore part of the private project      |   200,000 |  10% |   2 | 10,000 | 4,000 |    50,000 |    54,000 |
| Broader snapshot of the private project  |   200,000 |  50% |   3 | 20,000 | 8,000 |   320,000 |   328,000 |
| Investigate one Redis subsystem          | 1,290,281 |   5% |   2 | 20,000 | 6,000 | ≈ 149,028 | ≈ 155,028 |

These scenarios explain the arithmetic. They do not predict duration, snapshot quality, the number of turns needed or semantic coverage. A snapshot that requires global understanding may need much more than the assumed 5% or 10%.

Cached input is still reused input. For example, if a session has 50k tokens of accumulated input and 60% of them get a cache hit, that is 30k cached input tokens and 20k without a cache hit. The corpus does not shrink and the window does not grow. The [official prompt caching documentation](https://developers.openai.com/api/docs/guides/prompt-caching) explains context reuse and the API's specific accounting. A cache hit is not guaranteed, and telemetry may distinguish cache writes from cache reads.

I do not convert tokens into money, available messages or a percentage of a subscription. That would require the model, the account and the product's documented rules; a local count does not provide that conversion. A future agent measurement should record the model, version, input tokens, cached input, output and reasoning available in the telemetry, plus the files actually examined.

## Reproduction

This run's temporary directory is `/tmp/visconde-token-research.5WrCHh`. It holds the checkouts, `measure.py`, `results.json`, file lists and SHA-256 manifests. The report below lets you reproduce the work even after that directory is removed. None of these temporary artifacts goes into the app's repository.

Use Python 3.13, `tiktoken==0.12.0` and `cloc` 2.10. In this run, Python was 3.13.12. Install only the measurement tools; do not run builds, npm installs or scripts from the sampled projects. Downloading the tokenizer's public vocabularies runs no inference.

Create an empty temporary directory and run:

```bash
uv venv --python 3.13 .venv
uv pip install --python .venv/bin/python 'tiktoken==0.12.0'
git -c core.hooksPath=/dev/null clone --depth 1 --branch 7.2.4 https://github.com/redis/redis.git redis
git -c core.hooksPath=/dev/null clone --depth 1 --branch v10.4.15 https://github.com/nestjs/nest.git nest
git -c core.hooksPath=/dev/null clone --depth 1 --branch v5.0.3 https://github.com/pmndrs/zustand.git zustand
git init taxonomy
git -C taxonomy remote add origin https://github.com/shadcn-ui/taxonomy.git
git -C taxonomy fetch --depth 1 origin 298a8857c7128a0d121e7f699dfd729f23b3966d
git -C taxonomy -c core.hooksPath=/dev/null checkout --detach FETCH_HEAD
```

Check `git rev-parse HEAD` in each checkout against the revisions table. Save the following script as `measure.py` next to them and run `.venv/bin/python measure.py`.

```python
import hashlib
import json
import subprocess
from pathlib import Path

import tiktoken

BASE = Path(__file__).resolve().parent
ENCODINGS = {name: tiktoken.get_encoding(name) for name in ('o200k_base', 'cl100k_base')}
VENDOR = set('crc16.c geohash.c geohash.h geohash_helper.c geohash_helper.h lzf.h lzfP.h lzf_c.c lzf_d.c mt19937-64.c mt19937-64.h pqsort.c pqsort.h rand.c rand.h setproctitle.c sha1.c sha1.h sha256.c sha256.h siphash.c strl.c'.split())
GENERATED = {'crc16_slottable.h', 'asciilogo.h'}

def tracked(repo):
    return [Path(p) for p in subprocess.check_output(['git', '-C', str(BASE / repo), 'ls-files', '-z']).decode().split('\0') if p]

def ts_source(p):
    return (p.suffix in {'.ts', '.tsx'}
            and not {'test', 'tests', '__tests__', 'node_modules', 'dist', 'build', 'vendor', 'generated', '.next'} & set(p.parts)
            and not any(s in p.name for s in ('.spec.', '.test.', '.min.'))
            and p.name != 'graphql.schema.ts')

groups = {}
nest = tracked('nest')
groups['nest_core'] = ('nest', [p for p in nest if str(p).startswith('packages/core/') and ts_source(p)])
groups['nest_samples'] = ('nest', [p for p in nest if p.parts[0] == 'sample' and 'src' in p.parts and ts_source(p)])
taxonomy = [p for p in tracked('taxonomy') if ts_source(p)]
groups['taxonomy_tsx'] = ('taxonomy', [p for p in taxonomy if p.suffix == '.tsx'])
groups['taxonomy_ts'] = ('taxonomy', [p for p in taxonomy if p.suffix == '.ts'])
groups['zustand_src'] = ('zustand', [p for p in tracked('zustand') if p.parts[0] == 'src' and ts_source(p)])
redis = tracked('redis')
groups['redis_c_h'] = ('redis', [p for p in redis if p.parent == Path('src') and p.suffix in {'.c', '.h'} and p.name not in VENDOR | GENERATED | {'testhelp.h'}])
CLIENT_TOOLS = set('redis-cli.c redis-benchmark.c cli_commands.c cli_commands.h cli_common.c cli_common.h sparkline.c sparkline.h'.split())
groups['redis_engine'] = ('redis', [p for p in groups['redis_c_h'][1] if p.name not in CLIENT_TOOLS])
groups['redis_commands_json'] = ('redis', [p for p in redis if str(p).startswith('src/commands/') and p.suffix == '.json'])

report = {'tiktoken': tiktoken.__version__, 'cloc': subprocess.check_output(['cloc', '--version']).decode().strip(), 'groups': {}}
for name, (repo, paths) in groups.items():
    paths = sorted(paths)
    listfile = BASE / f'{name}.files'
    listfile.write_text(''.join(str(BASE / repo / p) + '\n' for p in paths))
    cloc = json.loads(subprocess.check_output(['cloc', '--json', '--quiet', '--skip-uniqueness', '--by-file', f'--list-file={listfile}']))
    rows = []
    for p in paths:
        raw = (BASE / repo / p).read_bytes()
        assert b'\0' not in raw
        source = raw.decode('utf-8')
        rows.append({'path': p.as_posix(), 'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw), 'physical': source.count('\n') + int(bool(source) and not source.endswith('\n')), **{enc: len(tokenizer.encode_ordinary(source)) for enc, tokenizer in ENCODINGS.items()}})
    totals = {key: sum(row[key] for row in rows) for key in ('bytes', 'physical', *ENCODINGS)}
    totals.update({key: cloc['SUM'][key] for key in ('blank', 'comment', 'code')})
    assert totals['physical'] == totals['blank'] + totals['comment'] + totals['code'], (name, totals)
    manifest = ''.join(f"{row['sha256']}  {row['path']}\n" for row in rows)
    (BASE / f'{name}.manifest').write_text(manifest)
    report['groups'][name] = {'repo': repo, 'commit': subprocess.check_output(['git', '-C', str(BASE / repo), 'rev-parse', 'HEAD']).decode().strip(), 'files': len(rows), 'totals': totals, 'manifest_sha256': hashlib.sha256(manifest.encode()).hexdigest(), 'per_file': rows}
    print(name, len(rows), json.dumps(totals), flush=True)
(BASE / 'results.json').write_text(json.dumps(report, indent=2) + '\n')
```

Each manifest holds `sha256  relative_path` lines, sorted by path and LF-terminated. These are the hashes of the measured manifests, for checking selection and content:

| Group                 | Manifest SHA-256                                                   |
| --------------------- | ------------------------------------------------------------------ |
| `nest_core`           | `ebb456e5a7199e3adc14e7125ba7bccc7320570e7954bbb2f81537821077c194` |
| `nest_samples`        | `934db22fee30bf82c86ac72fff8ede35c625f4800083c405af3ec66dc648c143` |
| `taxonomy_tsx`        | `094f0763fefb559079aeed43ec01fedfe08f68f2a901f58622a1fa9ddf828c0f` |
| `taxonomy_ts`         | `9b3ed30258d1e6515c7de975b24be408985c954aa913cd081041e11dc09ba126` |
| `zustand_src`         | `613f3b91cf8df99499245c41bdd35259838ad376417fd941ba5df37eec6c5fdd` |
| `redis_c_h`           | `7a8ac5930307238e081cf85a4363fb945e8b44de0cbc456c23170e5639d8ebb1` |
| `redis_engine`        | `eff53a1b96b5ce2b114565cf895a976ce78ab6c266b1e475ffddb17918b80046` |
| `redis_commands_json` | `97d8c512c7815cae2b687241fc0a3a183959cbe675830e811cbcc63e10bb5c12` |
