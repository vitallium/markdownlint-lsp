# Changelog

All notable changes to this project will be documented in this file.

## [0.11.3] - 2026-12-18

### Bug Fixes

- Include error detail and context in diagnostic messages (#57)
- Omit YAML source text from config warnings (#59)
- Normalize workspace roots before configuration discovery (#60)
- Serialize workspace settings refreshes before validation (#63)
- Preserve config kind when loading .markdownlint/config on Windows (#61)

### Testing

- Distinguish server requests from responses with overlapping IDs (#62)

### Miscellaneous Tasks

- Replace Biome with Oxlint and Oxfmt (#58)
- Harden checks and simplify the platform matrix (#64)
- *(deps)* Update pnpm to v12.30.1 (#67)
- Configure Dependabot for pnpm (#68)
- *(deps-dev)* Bump oxfmt from 0.82.0 to 0.83.0 (#70)
- *(deps)* Bump js-yaml from 5.5.0 to 5.6.0 (#72)
- *(deps-dev)* Bump @cloudflare/oxlint-config from 0.2.0 to 0.3.0 (#73)
- *(deps)* Bump markdown-it from 15.0.3 to 15.1.0 (#71)
- *(deps)* Bump glob from 13.0.6 to 13.0.7 (#75)

## [0.11.2] - 2026-11-28

### Bug Fixes

- Apply inherited markdownlint-cli2 rules in the editor (#55)

### Testing

- Prune redundant markdownlint LSP checks (#56)

## [0.11.1] - 2026-10-27

### Bug Fixes

- Keep intentional lint violations in markdown fixtures (#53)

## [0.11.0] - 2026-10-27

### Features

- Pass a `markdownItFactory` to `lint()`
- Load `customRules` and `markdownItPlugins` modules

### Bug Fixes

- Fall back to built-in rules when custom rules fail
- Skip non-string `modulePaths` entries
- Keep a configured `markdownItFactory`
- Preserve rule defaults across settings sources
- Avoid raw configuration dumps in trace logs (#35)
- Convert batched Unicode edits sequentially (#36)
- Reload CommonJS configuration entrypoints (#39)
- Watch extended markdownlint configuration files (#40)
- Guard watcher registration and scope package.json watch (#42)
- Validate config content and silence missing JS config probes (#43)
- Keep linting when ignore patterns contain invalid entries (#44)
- Prevent stale configuration after cache invalidation (#45)
- Offer quick fixes at diagnostic start positions (#46)
- Decode Unicode test client messages correctly (#48)
- Accept workspace paths with two-dot names (#49)
- Honor nested markdownlintignore exceptions (#50)
- Preserve line endings in individual quick fixes (#51)
- Stop buffer lint from reading CLI2 file lists (#52)
- Adapt to vscode-languageserver v11 and markdownlint 0.42

### Refactor

- *(server)* Consolidate validation state into DocumentValidationState class (#10)

### Documentation

- Document custom rules, markdown-it plugins, and the JavaScript gate
- Correct the CLI2 configuration example (#47)

### Styling

- Run `biome lint`

### Testing

- Cover custom rules and markdown-it plugins

### Miscellaneous Tasks

- Remove outdated plans

## [0.10.0] - 2026-09-24

### Features

- Log config loading outcomes

### Bug Fixes

- *(config)* Parse JSONC comments
- Apply client settings on cold start
- *(ci)* Avoid yielding when startup settings are absent
- Preserve code action lookup semantics

### Performance

- *(code-actions)* Use Map for O(1) diagnostic fix pair lookup

### Styling

- Apply formatting

### Miscellaneous Tasks

- Update `js-yaml` to v5.4.2
- V0.10.0

## [0.9.2] - 2026-09-03

### Bug Fixes

- Load both markdownlint-cli2 and markdownlint configs when both present
- Make packaged server executable
- Mark `lib/index.mjs` as executable
- Address linting issues in IgnorePatternSet refactor

### Refactor

- *(document-runtime)* Consolidate per-URI state into DocumentState class
- *(ignore)* Create unified IgnorePatternSet for consolidated ignore matching

### Documentation

- Overhaul README with installation, usage, configuration, and features

### Miscellaneous Tasks

- *(deps)* Update pnpm to v11.18.0
- Remove redundant test tooling
- Release 0.9.2

## [0.9.1] - 2026-08-01

### Bug Fixes

- Resolve race condition in validation queue

### Miscellaneous Tasks

- Release v0.9.1

## [0.9.0] - 2026-07-31

### Features

- *(server)* Support .markdownlintignore files

### Bug Fixes

- *(server)* Normalize relative paths to forward slashes for minimatch
- *(server)* Recursively match bare directory names in ignores patterns

### Miscellaneous Tasks

- Stop testing on Node.js v20
- *(deps)* Update markdownlint to v0.41.0
- Pin GitHub actions to SHAs to prevent tag hijacking
- *(deps)* Update js-yaml to v5.2.1
- Add Biome linting job to CI workflow
- *(deps)* Update `mocha` to v11.7.6
- *(deps)* Update `biome` to v2.5.3
- *(deps)* Update `markdownlint` to v0.41.1
- *(deps)* Update biome to v2.5.5
- *(deps)* Update ignore to v7.0.6
- *(deps)* Update js-yaml to v5.2.2
- Release 0.9.0

## [0.8.0] - 2026-05-10

### Features

- *(server)* Respect ignores glob patterns from config

### Bug Fixes

- *(server)* Restore ignores precedence and settings support
- *(config)* Require opt-in for JavaScript configs
- *(server)* Register workspace folder updates
- *(server)* Prefer nested workspace roots
- *(server)* Clear ignored document fixes

### Refactor

- *(server)* Split lifecycle and validation services

### Testing

- Harden diagnostics waiting in test client
- Isolate configuration state in integration tests

### Miscellaneous Tasks

- *(deps)* Update biome to v2.4.6
- *(deps)* Update biome to v2.4.7
- *(deps)* Update minimatch to v10.2.5
- Release v0.8.0

## [0.7.0] - 2026-02-15

### Features

- Implement proper LRU cache for config loading
- Add "Fix All" code action with overlap handling

### Bug Fixes

- Initialization options should override project configs
- Add URI validation to prevent server crashes
- Prevent stale validations from pending timeouts
- Clear stale code action fixes on lint errors
- Provide quick fixes when diagnostics missing
- Guard config trace logging
- *(server)* Negotiate position encodings
- *(server)* Queue validations
- *(server)* Merge initialization settings
- *(server)* Key config cache by directory
- *(config)* Redact sensitive logs
- *(config)* Load js configs
- *(server)* Apply fix-all edits

### Styling

- Run biome

### Testing

- Fix race condition

### Miscellaneous Tasks

- Remove .npmignore
- Remove testing documentation files
- Wrap README description to 72 characters
- *(deps)* Bump `@biomejs/biome` to v2.3.2
- *(deps)* Update `js-yaml` to v4.1.1
- Add `lint` and `lint:fix` tasks
- Initial setup
- *(deps)* Update `chai` to v6.2.2
- *(deps)* Update `markdownlint` to v0.40.0
- *(deps)* Remove redundant pkgs from dev deps
- *(deps)* Enable `pnpm` via corepack
- Remove `pnpm` version
- Log skipped fix-all overlaps
- Release v0.7.0

## [0.6.0] - 2025-10-26

### Features

- Implement code actions
- Resolve root path from workspace folders

### Bug Fixes

- Register workspace folder handlers after capabilities are set
- Use correct workspace root for each document
- Prevent stale diagnostics with version tracking
- Skip config loading for non-file URIs
- Clamp text edits to line bounds
- Watch package.json for config changes
- Correct config precedence order
- Clear stale diagnostics when validation fails
- Clean up config cache on document close
- Use path.relative for robust workspace root detection
- Guard config merge when settings missing
- Treat workspace roots as valid subdirectories

### Refactor

- Remove unused #getWorkspaceRoot method
- Centralize root path resolution

### Documentation

- Remove non-existent test references from AGENTS.md

### Performance

- Throttle validation on open and change events
- Cache config loading results
- Prevent duplicate validation on document save
- Debounce config file change events
- Increase config change debounce from 100ms to 300ms

### Testing

- Add comprehensive behavior tests for markdownlint LSP server

### Miscellaneous Tasks

- Add CHANGELOG.md
- *(deps)* Update markdownlint to v0.39.0
- Add Zed settings
- Add AGENTS.md file
- Remove unused globby dependency
- Remove empty onWillSave handler
- *(server)* Remove redundant comments
- *(agents)* Add note about pnpm package manager
- *(agents)* Wrap long lines in AGENTS.md
- *(release)* V0.6.0

## [0.5.1] - 2025-09-18

### Bug Fixes

- *(scripts)* Correct main entry point from index.js to index.mjs
- *(lsp)* Check workspace folders capability properly
- *(lsp)* Prevent validation of closed documents
- *(lsp)* Implement tracing correctly

### Refactor

- *(lsp)* Use fileURLToPath for proper URI handling

### Styling

- Run biome again

### Miscellaneous Tasks

- *(deps)* Update `@biomejs/biome` to v2.2.4
- Bump version to 0.5.1

## [0.5.0] - 2025-07-18

### Features

- Add willSave handler to LSP server
- Add didSave handler to LSP server
- Add explicit position encoding support to LSP server
- Add throttling for didSave validation

### Styling

- Format code with biome

### Miscellaneous Tasks

- Bump version to 0.5.0

## [0.4.0] - 2025-07-17

### Features

- Add support for RC-style configuration files

### Bug Fixes

- Improve configuration file watching and CLI2 compliance

### Miscellaneous Tasks

- Bump version to 0.4.0

## [0.3.0] - 2025-07-11

### Features

- Support nested configurations

### Documentation

- Add vibe coded warning to README

## [0.2.0] - 2025-07-10

### Features

- *(config)* Add support for markdownlint-cli2 configs
- Add workspace folder support
- Implement config caching for better performance
- Replace console logging with proper LSP tracer

### Miscellaneous Tasks

- Switch to pnpm
- Add biome

