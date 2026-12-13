# Changelog

The format follows Keep a Changelog, and the versions follow SemVer. Before 1.0, a minor version
may change commands, flags, config, or output shape. The version entry will describe each change.

## Unreleased

### Breaking

- Node.js 24 or newer is required (`engines.node` is `>=24`). Node.js 22 is in maintenance. Migration: move to Node.js 24 or 26.

### Fixed

- `init` writes the config's own `import type { Config }` line in the extension this project's own relative imports use: `./archstrict.types.ts` where the project writes `.ts` specifiers, `./archstrict.types` where its relative specifiers carry no extension, and `./archstrict.types.js` otherwise. Before, it always wrote `.js`, so a project on `allowImportingTsExtensions` corrected the one line by hand. `fix` already read the same evidence per file; both now read it in one place.
- A `tag-order` violation's `do` names what the importing file may depend on: `remove this import, or move what it needs: a 'layer:core' file may depend on 'layer' values core, never 'app'`. Before, it named a position in `sequence`, which read as an instruction to edit the sequence, the one fix that makes the rule agree with the code instead of the other way round.
- A module declared private with `surface: []` reads apart from a module whose named surface file is absent. Its bypass evidence says the surface list is empty and every file in it is private, instead of trailing off after "which has no". Its `do` offers the two fixes that work, dropping the import or naming a surface, and no longer says to add `index.ts`, which cannot become a surface no glob names. `check`'s count line adds the breakdown, `modules without a public surface: 2 (1 declared private, with an empty surface list)`, `modulesDeclaredPrivateNames` on the JSON result names them, and the note that offers a ranked surface counts only the modules that named a surface whose file is absent.
- `skills/archstrict/references/prove-rules.md` says that `simulate` exits 1 whenever `added` is not empty, which is what a passing positive control produces, so a script that spawns it through a helper that throws on a nonzero exit, such as `execFileSync`, throws on the first control that works. It also says to assert a positive control on a name (`todoModule`, `config.value`) beside the `config.pointer`, because a pointer's index moves when a config entry is added above it.
- `skills/archstrict/references/rules.md` says that `guard: true` reads the same on an `allow` list as on a `deny` list, `allow: []` over `pkg` included, which is the shape that bans every package at once.

## 0.7.0 (2026-10-29)

### Breaking

- A `friends` entry whose `file` matches no file in its module, or whose `from` matches no analyzed file, is an `empty-rule-set` violation. Each miss is reported on its own, at `declaredModules[i].friends[j]`. The entry exempts nothing until both match. Migration: point `file` at a file in that module and `from` at an analyzed file, or remove the entry. See `skills/archstrict/references/rules.md`.
- A glob that starts with `**/` matches a file at the project root. `**/*.test.ts` matches `foo.test.ts` as well as `src/foo.test.ts`. A `**/` after a literal prefix is unchanged, so `src/**/*.ts` still does not match `foo.ts`. Migration: an `exclude`, `classify`, `declaredModules` glob, `friends` `from`, or `mustBeEmpty` glob that starts with `**/` now includes those root files. Narrow the glob, or name the root file in a more specific entry, when it should stay out. `archstrict init` still writes `*.test.ts` beside `**/*.test.ts`.
- A `classify` glob that matches files but never supplies their tags is an `empty-rule-set` violation. The most specific glob still wins, by literal prefix length and then by fewer wildcards. The report names the glob that loses every file it matches. A glob that wins for at least one file, or that loses only to an entry with the same tags, stays silent. Migration: give the losing glob a longer literal prefix, or fewer wildcards at the same prefix (`src/app/*.test.ts` beside `src/app/**`, instead of `**/*.test.ts`), or remove the entry. See `skills/archstrict/references/rules.md`.

### Added

- `declaredModules[].visibility` names the files that may import a module, as one project-relative glob. A file outside it gets a `public-surface-bypass` even at the module's surface, unless a `friends` entry names it. A file inside it sees an ordinary module, with a public surface and private internals. One glob on the inner modules of a directory (`visibility: "src/records/**"`) keeps them internal to that directory without a `friends` entry on each. A visibility that matches no analyzed file is an `empty-rule-set` violation at `declaredModules[i].visibility`. `rules <path>` leaves a module out of `importableFrom` when the path is outside its visibility. Run `archstrict init` again to add the field to `archstrict.types.ts`.

### Fixed

- `fix` writes each `export type` re-export in the style of the file's own relative imports, with a `.ts`, `.js`, or no extension and single or double quotes, and puts it after the file's last import or re-export. Before, it always wrote `.js` in double quotes at the end of the file, below the code. A file with no import still gets the lines at its end.
- `hotspots` follows renames. A file moved into another module directory keeps its earlier commits, and they count for the module it is in now. Before, the move left the new module with no history and gave the old one a commit for the deletion, so a re-architecture could not be measured with the step that is meant to confirm it.
- A public-surface bypass whose `package.json` `exports` map did not resolve to a source file says to set `surface` to the imported file. When adding `<module>/index.ts` would make every exports entry resolve, and every analyzed file already sits in that module directory, the `do` also offers that file. A `./dist/index.js` map whose source already lives under `src/` does not, and neither does a map that would still miss another entry. `check` prints a note naming that module when a bypass targets it.
- When `check` counts `require()` or `import x = require(...)`, the text line says those imports were not checked and names up to eight files. A count of zero stays `unsupported syntax: 0`. `--json` still reports `unsupportedSyntax` as a number.
- `recommend`'s mega-module note names two real child directories and a glob for each. A module whose files are siblings says that it has no child directory and to group those files. `init`'s fresh-run note, `todo`'s freeze note, `recommend`'s surface choice, and `check`'s footer use the same fact. `check`'s `dominantModule` object includes `childDirectories`. After a freeze note, `todo` prints `do: archstrict recommend`.
- `node:ffi` is a builtin edge. Node 26's modules that must use the `node:` prefix are `node:ffi`, `node:sea`, `node:sqlite`, `node:test`, and `node:test/reporters`. `check` on Node 22 does not see `node:ffi` in `module.builtinModules`, so that import was an unresolved specifier. A bare `ffi` import is still a package.
- `recommend`'s file-per-module note names two single-file modules from that directory. The example used to say `a.ts` and `b.ts` even when the project had neither, and pasting it declared a module that matched nothing.

## 0.6.0 (2026-10-21)

### Added

- `ARCHSTRICT_ENGINE=tsrs` runs the edge walk (parsing each analyzed file, listing its imports, and resolving them) on [tsrs](https://www.npmjs.com/package/tsrs), a native port of the TypeScript 7 compiler. typescript 6.0.3 stays the default. Every verb, the MCP server, and the edit hooks read the variable; an unset or empty value selects `typescript`, and any other value is an error with a `do:` line, in text and as `--json` `{ error, do }`. Rule 6 (`type-leak`), `search`, `fix`, and everything else that needs the type checker stay on typescript 6.0.3, as do each file's module format and each import's resolution mode. tsrs is not a dependency: install `tsrs@0.14.1-ts7.1.0-dev.20260929` exactly; another version is refused. tsrs has binaries for linux x64 and arm64 (glibc and musl) and darwin arm64 only; elsewhere archstrict stops and names the platform, and it never falls back to the default engine on its own. A tsconfig that sets `baseUrl` or the node10 or classic resolution is refused under tsrs, because TypeScript 7 resolves fewer imports there and reports no error. On archstrict, nukadoko, and solarsql both engines gave the same edges. The edge cache records the engine, so a switch rebuilds it. See `skills/archstrict/references/engine.md`.

### Fixed

- A `point` side written in the wrong shape stopped `check` with `Cannot read properties of undefined (reading 'every')`, which named no field. The common case is `exclude: ["tag"]`, the shape `tags` takes, where `exclude` is `{ tags: [...] }`. Config loading now refuses a `from` or `to` that is neither a glob nor `{ tags: [...] }`, a `tags` that is not an array of strings, and an `exclude` that is not `{ tags: [...] }`, naming the field, the shape it got, and the edit.

## 0.5.0 (2026-10-21)

### Added

- `archstrict --version` prints the installed package version and exits 0. The usage table names it.

### Changed

- `recommend`'s `layered-order` proposal puts modules in layers instead of one module per step. It used to sort modules that no edge orders by name, so the proposed rule forbade imports between unrelated siblings that no real edge argued against: on nukadoko's 26 modules it proposed 26 steps where the edges support 11 layers. A layer of one module keeps that module's name as its tag value; a wider layer is named `level<n>`, and a new evidence line lists its members. A balanced pair that shares a layer no longer counts against `support`.

### Fixed

- The MCP server reported version `0.0.0` to its client. It now reports the installed package version.

## 0.4.0 (2026-10-16)

### Added

- `edges.allowDeny` and `edges.point` entries accept `guard: true` for a ban on an import that no file has yet. `empty-rule-set` no longer reports such a rule for evaluating zero edges, as long as the `allowDeny` source tag is on a file in scope, its `targetNamespace` is `pkg` or a namespace classify assigns, and outside `pkg` each `deny` value is a value classify assigns, or, for `point`, `from` matches a file, a glob `to` matches a file, and each `to` tag is a `pkg:` tag or a tag classify assigns. A `guard` other than `true` or `false` is a config error. A guard rule that fails one of these is still reported, and its evidence names what is missing. A zero-edge rule without `guard` is still reported, and its `do` now says to set `guard: true` when the rule bans a future import. `edgeRuleCoverage` still shows the zero. See `skills/archstrict/references/rules.md`.
- `archstrict diagram` draws `archstrict.config.ts` as a Mermaid flowchart on stdout. The first unscoped `order` rule becomes the layout: one box per layer, highest first, holding the modules whose files all carry that tag. A tag, glob, or tag predicate that a rule names becomes a dashed pill that lists the modules holding a matching file, with `(n/m files)` when only part of a module matches. `pkg:` targets become red hexagons. `deny` and `point` draw red dashed arrows, `allow` draws green ones, and `exceptions`, `ignoredCycles`, `deprecated`, and `mustBeEmpty` each have their own look. A rule's `edgeType` or `importForm` other than `both` always shows on its label. `--format markdown` adds a heading, a legend table, and the facts the arrows cannot carry. `--detail names|rules|reasons`, `--direction TB|BT|LR|RL`, and `--focus <module>` change what is drawn, and `--json` prints the document with its nodes and links. The verb reads file names, builds no import graph, and writes nothing. See `skills/archstrict/references/diagram.md`.
- `archstrict --help`, `-h`, and `help` print one usage table and exit 0 without running a verb. `archstrict <verb> --help` prints that verb's line. `init`, `todo`, `fix`, and `agents` are marked `[writes files]`. An unknown verb prints the table and exits 1. A failure without its own `do` uses `archstrict <verb> --help`.

### Changed

- Loading `archstrict.config.ts` rejects an unknown key at the top level and in every entry that did not check its keys before: `classify`, `classifyByDirectoryName`, `declaredModules` and its `friends`, `deprecated`, `mustBeEmpty`, `allowDeny` `exceptions`, and `point` tag predicates. Before, a `classify` entry written with `tag` instead of `tags` loaded and left its files untagged. The error names the key and the accepted keys, and its `do` says to remove the key. A config that loaded before can now fail to load; rename or remove the key it names.
- The CLI imports a verb only when that verb runs. `--help`, an unknown verb, and a usage error no longer load the TypeScript compiler or the MCP SDK, so `archstrict --help` takes about 40 ms instead of about 0.5 s.
- The MCP `check` tool accepts optional `rule` and `module` arguments and filters with the same rule and module check as `archstrict check`. Past 20 violations it returns each shown group's count, one example, and the `do:` that reruns that group. Groups the text report cuts stay as counts, with the `do:` for the largest remaining group.
- The package-files test runs `npm pack --dry-run --ignore-scripts` once per file. `prepare` is `npm run build`, and that flag keeps the pack from rebuilding `dist/`. CI no longer runs `npm run build` after `npm ci`. The Windows job's `node dist/cli.js check` depends on `prepare` having run under `npm ci`. The packed list must not contain a path under `.agents/skills/`.
- `npm run typecheck` includes `src`, `test`, `scripts`, `features`, and root `*.ts`. It checks TypeScript files in those paths. `scripts` holds `.mjs` files only, which `tsc` skips. `test/fixtures` is excluded, except a fixture a test imports.
- The CI test job runs `npm run dogfood:nukadoko` after `npm test`.
- CI pins `actions/checkout` at v7.0.1 and `actions/setup-node` at v7.0.0, the same commits as the publish workflow. Each `setup-node` step sets `package-manager-cache: false`, so the job does not write an npm cache.
- A version bump in `package.json` that lands on `main` now starts the publish workflow. The workflow publishes to npm after the `publish` environment approves the run, then creates the `v*` tag and the GitHub release. Nobody pushes a release tag by hand.
- The TypeScript 7 probe job sets `continue-on-error: true`. A failed install or a version guard in that job stays visible on the job, and the workflow run stays successful.
- Run `archstrict init` again after upgrading archstrict. `archstrict.types.ts` says to do that after an upgrade, and after adding, removing, or renaming a `declaredModules` entry.
- `Config.scope` stays on the type and is reserved. Nothing reads it. Set `exclude` to leave files out of analysis. `archstrict init` writes that sentence on the generated type, and the Prisma and VS Code converters no longer emit `scope`.
- `archstrict check <file>` and `archstrict simulate` print one `note:` line when that file is excluded, outside the project, or not analyzed. `--json` and the exit code stay the same, so the PostToolUse hook stays silent. `archstrict fix` on a missing file exits 1 and reports `no such file`, the same failure `archstrict check` reports for a missing file.
- The section `archstrict agents` writes says to run `npx archstrict rules <path>` and `npx archstrict check`. The skill says the CLI runs as `npx archstrict <verb>` and that a `do:` line leaves out the `npx` prefix.
- `archstrict check` prints each footer `do:` once, with the next action first. The `archstrict todo` line says that the first run freezes once. `--json` `nextSteps` lists those same lines.
- An unknown `--rule` or `--module` value sets `do:` to the same `archstrict check` command without that filter. With no git history, `archstrict hotspots` points `do:` at the module with the most active violations, or says to run inside a git repository. `archstrict init --json` says to add each declare line to `declaredModules`.

### Removed

- `archstrict check` and `archstrict todo` no longer match a `public-surface-bypass` entry that omits `specifier` and `target`. Every published version writes both. An entry without them is stale and does not suppress the violation.
- `archstrict check` and `archstrict todo` no longer read the pre-release per-module todo files or the `.archstrict-todo-initialized` marker. Frozen debt lives only in the project-root `archstrict.todo.json`. No published version wrote that layout.

### Fixed

- `archstrict recommend` picks each proposal's tag namespace from those no part of the config names. Before, it skipped only the namespaces that `classify` and `classifyByDirectoryName` assign, so a namespace used only by an `edges` rule could be reused, the `leaf-kernel` proposal always used `kind`, and `proposedClassify` always used `role`. `proposedClassify` is also added to the config's own `classify` the way a proposal fragment is, and `recommend.md` now documents it.
- `archstrict recommend` adds its proposed `classify` entries to the config's own instead of listing them beside it. Before, a proposed entry with the same glob as an existing one, such as an exact entry for a single-file module, made recommend fail with an equally-specific classify error that `check` never reports, and a broader existing entry took the proposed tag away from the files it covers. The fragment now shows each changed or new entry with the config's tags and the proposed tag together, and `addedViolations` is measured on that combined `classify`.
- `archstrict recommend`'s `layered-order` proposal picks a tag namespace the config does not already use, as the other proposals do. Before, it always used `role`, and a config that already tags files with `role:` made recommend fail because the proposed order rule did not list those values.
- `archstrict recommend` leaves a module with no edge to another module out of the `layered-order` proposal and names it on a `left out` evidence line. Before, the topological sort placed such a module in the order by name, so the proposal read as if real edges put it there. A module whose only edges are a balanced pair stays in the order.
- `archstrict recommend` counts the edges of a balanced pair, two modules with the same edge count each way, in the `layered-order` support, and names the pair on its own evidence line. Before, support left those edges out and could read 100% beside added violations, because whichever way the order places the pair, one direction's edges break it.
- `node:sqlite`, `node:test`, `node:sea`, and `node:test/reporters` are builtin edges. `check` counted them as unresolved specifiers, because Node lists these scheme-only builtins only with the `node:` prefix. A bare `sqlite` still resolves as a package.
- `archstrict todo` accepted any argument and ran its first-run freeze for `todo --dry-run`, writing `archstrict.todo.json`. An argument other than `--json` is now an error (`unknown option`), and nothing is written.
- The `@modelcontextprotocol/sdk` dependency is pinned at 1.32.1 instead of 1.30.0, outside the range of advisory GHSA-6qxp-vccf-f47h (`>=1.12.0 <1.31.0`). The MCP server and its tools are unchanged.

## 0.3.0 (2026-10-10)

### Changed

- `archstrict todo`'s first run names the uncovered files when it refuses. The message lists the first three project-relative paths, then a count of the rest. Its `do:` is `archstrict check --rule uncovered-module`.
- A missing `archstrict.config.ts` names the nearest ancestor directory that has one, and its `do:` is `cd <that directory> && archstrict <verb>`. A directory with no config in any ancestor still says `do: archstrict init`.
- A `cycle` violation's `config` pointer names the declared module that governs the cycle. It no longer points at `ignoredCycles`. That field is a suppression, and the cycle `do:` does not edit it.
- A `type-leak` `do:` ends with `or run archstrict fix` when the leaked type is already exported from the file that declares it. That is the leak `archstrict fix` re-exports in one step. A declaration that file does not export keeps the earlier text.
- `archstrict recommend` prints each pattern proposal's config fragment in text output, under that proposal's evidence. The `do:` line says to paste the fragment into `archstrict.config.ts` before `archstrict simulate`.
- The MCP check tool appends a ReportError `do:` line to the tool error.
- Each MCP input property has one sentence. Simulate content is the full file text, or null to delete the file. Check and rules paths are project-relative, and rules accepts a path that does not exist yet.
- When archstrict is not installed, the plugin MCP stub says so in its initialize instructions and names `npm install -D archstrict`. The README states that case.
- A `public-surface-bypass` `do:` is built from paths that exist. When a surface file is present, it names that file and the imported file, and says to add the export there first if it is missing. When none is present, it names the surface file to add (`index.ts` when that name is configured) and the imported file, and offers `surface: "<file>"` on that module as the other fix. A single-file module with no surface file still says to set `surface` to that file.

### Fixed

- Both edit hooks find the project by walking up from the edited file to the nearest `archstrict.config.ts`, and run that directory's `node_modules/.bin/archstrict` from that directory. A hook `cwd` inside the project, including after `cd` and inside a git worktree, still reports the edited file. A nested package is checked with its own config. No config, or a missing binary beside that config, prints `{}`. PostToolUse also prints `{}` and exits 0 when the binary's output is not JSON.
- A change set that contains `archstrict.config.ts` previews in whole-project mode without `--whole-project`. A source-only change stays scoped. The MCP simulate tool uses the same choice. `archstrict.config.ts` matches the PreToolUse hook's extension filter, so that preview runs inside the hook's existing time budget.
- The Prisma and VS Code config converters now start when an absolute path reaches them through a symlink. `fileURLToPath(import.meta.url)` names the real file, and `process.argv[1]` can keep the symlink path. The check still accepts an argv string that already equals that file, and it also accepts `realpath` of argv.
- `archstrict check <dir>` reports a type leak at a surface file inside that directory, and exits 1 when that leak blocks. `archstrict check <file>` still reports a type leak only when that file is a module surface.
- `archstrict check <dir>` reports each violation whose path is that directory or a file inside it, and exits 1 when any of them block. `archstrict check <file>` still reports only that file.
- `archstrict simulate` no longer writes `node_modules/.cache/archstrict` when it builds the baseline graph. A preview stays off disk. The files it used to create are `edges.json`, `augmentations.json`, and the edge shards.
- The default PreToolUse hook no longer returns `permissionDecision` `"allow"` when an edit would add a violation. It still returns `hookEventName` and `additionalContext`, so the preview sits next to the tool result and the edit keeps the normal permission prompt. `ARCHSTRICT_PRETOOLUSE=deny` still denies the tool call before the write.
- The Prisma and VS Code config converters now start when their own path contains a space. The run-as-main check compared a URL pathname with `process.argv[1]`. A pathname percent-encodes a space, and on Windows it starts with `/C:/`. The check uses `fileURLToPath`.

## 0.2.1 (2026-10-04)

### Fixed

- On Windows, `archstrict check` reported every import into a module as `public-surface-bypass`. This included imports of the module's own surface file. Walk paths used backslashes. TypeScript's resolved paths use forward slashes. Every path in the graph now uses the TypeScript spelling. CI runs the check on Windows.

## 0.2.0 (2026-10-01)

### Added

- This repository includes `.claude-plugin/marketplace.json`. Claude Code users can install the plugin with `/plugin marketplace add meganemura/archstrict` and `/plugin install archstrict@archstrict`.
- `declaredModules[].glob` accepts an array of paths that share one directory, so a flat directory can name a multi-file seam without a directory move. Surface and friends resolve against that directory. The type-leak boundary is each listed file. Paths in two directories, and an empty array, are config errors.
- `archstrict init` prints that the generated map is an inventory. A container of only files is told to group seams with a glob array. A directory that holds at least four fifths of the files (and at least eight) is named so it can be split before `archstrict todo`.
- `archstrict recommend` adds `mapNotes` (`mega-module`, `file-per-module`). A surface proposal for the mega-module says to split it before freezing its bypasses.
- `archstrict check` and `archstrict todo` name the case where one module holds most analyzed files and most public-surface bypasses, including bypasses a todo file already suppresses. The next command is to split that module before freezing more. `check <file>` leaves the note out.
- While the config has no `edges` rule, a whole-project `check` prints one `summary:` line: the
  config so far freezes today's import graph, not a target architecture. Its `do:` lines name
  `archstrict recommend`, `archstrict hotspots`, and the rearchitect reference. `--json` carries
  the same text as `nextSteps`. `check <file>` leaves it out.
- A cycle between two modules now names the imports on each side and two moves in its `do:`:
  extract the shared part into a leaf module both import, or pass the dependency in from the side
  that owns it, and run `archstrict simulate` on the planned change first. A lopsided pair still
  names its minority imports first. A cycle of three or more modules keeps the earlier text.
- A `type-leak` `do:` now tells two cases apart. A type this module owns needs only a name on this
  surface. A type owned by another module with no surface needs a surface on that module, or the
  exposing export must leave this surface.

### Changed

- Every verb that walks the project (`init`, `check`, `todo`, `simulate`, `hotspots`, `recommend`)
  now skips gitignored paths. archstrict reads the root and nested `.gitignore` files, the ones
  above the project root, and the repository's `info/exclude` with git's own pattern rules, and
  never runs git. A local scratch directory such as `tmp/` no longer floods `check` with
  `uncovered-module` violations. A gitignored file stays resolvable as an import target. A config
  that already declares a module inside a gitignored directory keeps analyzing that module; remove
  the declaration to drop it.

### Documentation

- The skill, recommend reference, and re-architecture notes tell an adopter to treat `init` as an inventory, to split a mega-module before freezing it, to group a flat directory with a `glob` array, to install the skill once per user, and where a CLI and a graph helper sit.
- The README (and its Japanese twin) has one Install section per host. Claude Code users add the
  repository marketplace, then install `archstrict@archstrict` for the skill, edit hooks, and MCP
  server. Other agents install the skill with `gh skill install`, add the `AGENTS.md` section with
  `archstrict agents`, and run `archstrict check` in CI, since the edit hooks are Claude Code only.

## 0.1.0 (2026-09-29)

### Added

- `archstrict init [dir] [--json]` declares one module per top-level directory holding TypeScript
  source and one per loose top-level source file, so the first `check` covers every analyzed file
  by construction, and writes `archstrict.types.ts`.
- `archstrict check [file] [--json] [--rule <id>] [--module <name>] [--frozen]` reports module
  boundary violations: a public-surface bypass, an import cycle, an uncovered module, an empty rule
  set, a deprecated module edge whose count grew, a type leaked out of a surface, and a tag-boundary,
  tag-order, or point-rule violation from the constraint engine. `--rule` and `--module` filter both
  the text and JSON output; `--frozen` also reports todo-matched violations without affecting the
  exit code.
- `archstrict todo [--json]` freezes current violations into one project-root
  `archstrict.todo.json`, grouped by module name, on the first run, then only prunes stale entries
  afterward. A module marked `strict` in config can never accumulate a todo entry.
- `archstrict rules <path> [--json]`, `archstrict search <query> [--json]`,
  `archstrict recommend [dir] [--json]`, `archstrict fix [file] [--dry-run] [--json]`, and
  `archstrict hotspots [--since <ref>] [--json]` describe a path's constraints, search declared
  public surfaces, propose a boundary config from real edges, fix a surface bypass by adding a
  re-export, and rank modules by Git change frequency, co-change, fan-in, fan-out, and frozen debt.
- `archstrict simulate [--json] [--whole-project]` previews proposed source or config changes
  against the full rule pipeline without writing to disk, reading the change set from stdin.
- `archstrict.config.ts` declares a project's modules, their public-surface file name, tags
  (`classify`/`classifyByDirectoryName`), edges between tags (`allowDeny`, `order`, `point`), known
  cycle exceptions (`ignoredCycles`), and directories that must hold no code (`mustBeEmpty`).
- A violation always carries a rule id, `path:line:col`, the evidence, a `because` reason, and a
  `do:` command, in both text and JSON output.
- A Claude Code plugin (`.agents/`): a `PreToolUse` hook previews an Edit, Write, or MultiEdit
  through `simulate` before the write lands, a `PostToolUse` hook confirms the result through
  `check` right after, and an MCP server exposes the same verbs as tools.
- An agent skill (`skills/archstrict/SKILL.md` and its references) and `llms.txt` give a coding
  agent the workflow and the rule reference without reading the source.
