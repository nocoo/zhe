# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/),
and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [v2.5.13] - 2027-01-02

### Changed
- Upgrade `@nocoo/basalt` to `^3.10.5` and polish mobile Safari & 6-zone compliance (`viewport-fit=cover`, light/dark `theme-color`, responsive `AppShell` with `hidden md:flex` desktop sidebar + persistent `SidebarDrawer`, direct `ContentIsland`, `AppHeader` `titleAs="span"`, Todos `<SheetBody>`, safe-area bottom bars, `grid-cols-1` + `min-w-0` grids, and redundant primitive class cleanup).
- Bump `@ai-sdk/openai` 4.0.144 to 4.0.145, `@ai-sdk/anthropic` 4.0.128 to 4.0.129, `ai` 7.1.19 to 7.1.23, and `vite` 8.4.5 to 8.4.6.

### Fixed
- Bump `ws` 8.23.1 to 8.23.4 (security).

## [v2.5.12] - 2026-12-29

### Fixed
- Align `/api/live` with `system1-live`: wrap D1 proxy `SELECT 1 AS ok` in a shared 2,000 ms deadline (`withDeadline`), return fail-closed `503` with `status: "down"` and `checks.db` when D1 is unconfigured or failing, remove raw error message leakage, log structured `console.error` only on failure, and set `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`, `X-Robots-Tag: noindex`, and `X-Content-Type-Options: nosniff`.

## [v2.5.11] - 2026-12-27

### Added
- Migrate runtime container to bun 1.5 aot
- Upgrade basalt 3.10 and segment tabs

### Changed
- Adapt container smoke and deploy verification
- Disable next image opt and move vite
- Unify filter borders and toolbar icons

## [v2.5.10] - 2026-12-26

### Changed
- Target page-header data-slot after basalt 3.9 removes aria-labelledby
- Migrate bare HTML controls to basalt primitives
- Normalize basalt spacing, padding, radii, and semantic ink
- Revert basalt card anti-clipping hacks and strip CSS overrides
- Bump @nocoo/basalt to ^3.9.0
- Bump @nocoo/basalt to ^3.8.0
- Bump ai 7.0.183 to 7.1.19
- Bump @ai-sdk/openai 4.0.125 to 4.0.144
- Bump @ai-sdk/anthropic 4.0.110 to 4.0.128
- Bump @aws-sdk/s3-request-presigner 3.1189.0 to 3.1197.0
- Bump @aws-sdk/client-s3 3.1189.0 to 3.1197.0
- Bump vite 8.4.2 to 8.4.5
- Bump url-metadata 6.3.1 to 6.3.3
- Align .dockerignore allowlist with patches directory
- Export P1 BuildKit GHA cache and upgrade base-ci to v2026.29
- Bump typescript 7.0.2 to 7.1.2
- Bump @playwright/test 1.66.0 to 1.66.1
- Bump @types/react 19.3.3 to 19.3.4
- Override parse5 to ^8.1.1 (GHSA-wp8c-jm64-5g84)

### Fixed
- Include patches directory in Docker build context
- Upgrade domutils to 4.1.2 with cheerio compatibility patch
- Revert breaking domutils@4 override (incompatible with cheerio@1.2.0)
- Update deployment contract test SHA and patch G2 OSV overrides

## [v2.5.9] - 2026-12-20

### Changed
- Bump `next` from `16.5.1` to `16.5.3` (#1176)
- Replace macOS-only `scripts/typecheck.sh` with `bunx next typegen && bun check --no-script`

## [v2.5.8] - 2026-12-20

### Added
- Compact nested x link and quote cards

## [v2.5.7] - 2026-12-20

### Added
- Unify compact card density across site
- Compact x feed card layout

## [v2.5.6] - 2026-12-20

### Changed

- Upgrade `@nocoo/basalt` to `3.7.0` and unify sidebar controls (`SidebarItem`, `SidebarGroup`, `SidebarGroupAction`).

### Fixed

- Sort `readdir` entries in eagle test.

## [v2.5.5] - 2026-12-19

### Changed
- Migrate to Bun 1.5 native tooling across web, CLI, and Worker (replace Biome and Vitest, switch hooks to `.githooks`, and upgrade CI to `base-ci v2026.28`)
- Bump Bun stage in `Dockerfile` to `oven/bun:1.5.0`
- Cover `actions/link-organization.ts` in unit tests and enforce it in the L1 coverage gate

### Fixed
- Scope API E2E runner to `./tests/api` so `bun test` does not substring-match `cli/tests/api-client.test.ts`
- Accept optional `charset=utf-8` parameter on `text/plain` in `/api/tmp/upload/[token]` API test under Bun 1.5 `FormData`

### Removed
- Drop unused `yaml` dependency

## [v2.5.4] - 2026-12-18

### Changed
- Bump node to 26.15.1 and base-ci v2026.27

## [v2.5.3] - 2026-12-18

### Changed
- Simplify login badge card

## [v2.5.2] - 2026-12-18

### Changed
- Adopt basalt login-badge component

## [v2.5.1] - 2026-12-16

### Added
- Allow single-item requeue for completed tasks

## [v2.5.0] - 2026-12-16

### Added
- Add immersive lightbox for x media

### Changed
- Sync nextjs agent rules
- Bump semver to 7.8.6
- Migrate l3-stress workflow to cf cli
- Bump postcss 8.5.34 → 8.5.35
- Bump @playwright/test 1.65.2 → 1.66.0
- Bump @types/node 26.6.11 → 26.6.12
- Bump @testing-library/user-event 14.6.14 → 14.6.15
- Bump vite 8.4.1 → 8.4.2
- Bump next 16.5.0 → 16.5.1
- Bump @aws-sdk/client-s3 and @aws-sdk/s3-request-presigner 3.1184.0 → 3.1189.0
- Migrate from wrangler to cf cli 1.0
- Normalize agents.md and repo skills to v3
- Bump @biomejs/biome 2.6.9 → 2.6.10
- Bump tailwind-merge 3.7.2 → 3.7.3
- Bump next 16.4.6 → 16.5.0
- Bump vite 8.4.0 → 8.4.1
- Bump @vitejs/plugin-react 6.3.0 → 6.3.1
- Bump @testing-library/user-event 14.6.13 → 14.6.14
- Bump @playwright/test 1.65.1 → 1.65.2
- Bump @aws-sdk/s3-request-presigner 3.1178.0 → 3.1184.0
- Bump @aws-sdk/client-s3 3.1178.0 → 3.1184.0
- Bump ws 8.21.0 → 8.23.1 (GHSA-37g9-w4hg-h9qr)
- Bump tailwind-merge 3.7.1 → 3.7.2
- Bump postcss 8.5.33 → 8.5.34
- Bump recharts 3.11.0 → 3.11.3
- Upgrade @nocoo/basalt to 3.6.3
- Migrate to zero-secret Tailscale SSH and production environment

### Fixed
- Allow one-hop referenced media capture
- Restore danger styling on dialogs and alerts
- Override css-what and bump cli vite
- Align sidebar folder create action
- Restore webhook card and fab styling

## [v2.4.0] - 2026-11-29

### Added
- Resolve short links, 404s, and click analytics at the edge

### Changed
- Batch dashboard, overview, and R2 GC queries
- Restore stable actions context and stop idle background polling
- Route local dev and tests through Wrangler Worker and strip proxy.ts redirects
- Bump vite 8.3.8 → 8.4.0
- Bump @vitest/coverage-v8 5.1.1 → 5.1.2
- Bump vitest 5.1.1 → 5.1.2
- Bump @types/react 19.3.0 → 19.3.3
- Bump @types/node 26.6.6 → 26.6.11
- Bump @biomejs/biome 2.6.8 → 2.6.9
- Bump @aws-sdk/client-s3 and @aws-sdk/s3-request-presigner 3.1173.0 → 3.1178.0
- Bump ai 7.0.178 → 7.0.183
- Bump @ai-sdk/openai 4.0.122 → 4.0.125
- Bump @ai-sdk/anthropic 4.0.107 → 4.0.110
- Prune DOM view/branch tests and enforce 90/85 thresholds
- Enable PR concurrency cancellation and upgrade base-ci to v2026.25
- Migrate to unified pipeline.yml (base-ci v2026.24)
- Upgrade base-ci to v2026.20
- Bump base-ci pins to v2026.19
- Consolidate L4 Playwright specs, parallelize workers, and bump base-ci to v2026.18 (#1137)
- Streamline L1 unit, move api and integration tests to L3, set 80% L1 floor
- Move container smoke into P1: Package slot
- Exclude view tests and guard focus/empty runs
- Trim L4 Playwright E2E to core Chromium journeys
- Bump base-ci to v2026.16

### Removed
- Remove legacy analytics/KV leftovers and update docs
- Route KV writes through Worker native binding and remove cron full-sync
- Remove KV connector-cache and redundant connector auth query
- Drop redundant GHA cache-to export already handled by D2
- Align workflows to base-ci v2026.17 and drop next build from S1
- Remove residual view tests and add direct viewmodel/motion tests

## [v2.3.11] - 2026-11-23

### Changed
- Align tags surface token assertion with Basalt 3.6.0
- Upgrade @nocoo/basalt to 3.6.0
- Bump @biomejs/biome 2.6.6 → 2.6.8
- Bump @vitest/coverage-v8 5.1.0 → 5.1.1
- Bump vitest 5.1.0 → 5.1.1
- Bump @ai-sdk/provider 4.0.38 → 4.0.39
- Bump ai 7.0.173 → 7.0.178
- Bump @ai-sdk/openai 4.0.118 → 4.0.122
- Bump @ai-sdk/anthropic 4.0.105 → 4.0.107
- Bump recharts 3.10.1 → 3.11.0
- Bump @aws-sdk/s3-request-presigner 3.1169.0 → 3.1173.0
- Bump @aws-sdk/client-s3 3.1169.0 → 3.1173.0
- Bump @testing-library/user-event 14.6.10 → 14.6.13
- Bump tailwind-merge 3.7.0 → 3.7.1
- Normalize AGENTS.md to system1 v2 standard

### Fixed
- Remove duplicate SheetClose button in todo detail sheet for Basalt 3.6.0
- Reuse Basalt DialogContent closeLabel instead of duplicate DialogClose buttons
- Keep command palette mounted while typing and prevent search page URL echo

## [v2.3.10] - 2026-11-20

### Added
- Add consistent leading icons to dashboard page titles.
- Expand demo fixtures with varied content, sample images, and card layout examples.

### Fixed
- Refine the login button and preserve the compact Basalt badge proportions.
- Align grid cards and fill their image previews while preserving the natural height of X masonry cards.
- Normalize sidebar items, breadcrumb hierarchy, page title and subtitle typography, and spacing below page headers.
- Use a segmented list/grid switch for links and ideas.
- Move the API Keys shortcut into a standalone banner on the Webhook page.

## [v2.3.9] - 2026-11-18

### Fixed
- Restore `@utility animate-fade-up` and staggered card entrance animations across links, ideas, GitHub/X libraries, tags, uploads, overview stats, and storage summary cards, restore `transition-shadow hover:ring-basalt-border` on `IdeaCard`/`IdeaRow`, and align list/storage skeleton motion & surfaces.

## [v2.3.8] - 2026-11-18

### Fixed
- Replace non-existent `*-basalt-space-card-sm` utility classes with `*-basalt-card-sm` across link cards, footers, skeletons, and filter/toolbar popovers, and align idea-editor skeleton card padding to `p-basalt-card`.

## [v2.3.7] - 2026-11-18

### Fixed
- Interrupt opening card editor (#1111)
- Align dashboard navigation and spacing (#1110)

## [v2.3.6] - 2026-11-18

### Changed
- Upgrade @nocoo/basalt to 3.5.1 and align the shell, card surfaces, tokens and icons with its public API

### Removed
- Remove copied UI primitives and redundant Lucide, Radix, cmdk, Sonner and animation dependencies

## [v2.3.3] - 2026-10-28

### Fixed
- Honor `DEPLOY_ORIGIN_MARKER` in production deploy verification

## [v2.3.2] - 2026-10-26

### Changed
- Tailscale WIF deploy to jp2

## [v2.3.1] - 2026-10-25

### Changed
- Poll the card preview geometry after a viewport change

### Fixed
- Reveal the folder menu when focus enters the row

## [v2.3.0] - 2026-10-25

### Added
- Single-row page header and aligned toolbar density
- Stage verified jp2 docker deployments
- Harden standalone container packaging

### Changed
- Align the group actions and neutralize hover
- Document the Basalt sidebar geometry contract
- Match the Basalt sidebar geometry
- Matte cards with Basalt ring instead of shadow
- Record the single-row page chrome contract
- Release 2.2.12 → 2.2.13
- Bump ai 7.0.152 → 7.0.153
- Bump @biomejs/biome 2.6.2 → 2.6.3
- Bump @ai-sdk/openai 4.0.101 → 4.0.102
- Bump @ai-sdk/anthropic 4.0.87 → 4.0.88
- Release 2.2.11 → 2.2.12
- Bump undici override ^8.11.2 → ^8.12.2
- Override zod to 4.6.6
- Bump next 16.4.2 → 16.4.3
- Bump vite 8.3.4 → 8.3.5
- Bump @biomejs/biome 2.5.15 → 2.6.2
- Bump @ai-sdk/openai 4.0.98 → 4.0.101
- Bump @ai-sdk/anthropic 4.0.84 → 4.0.87
- Bump lucide-react 1.59.0 → 1.61.0
- Bump happy-dom 21.0.3 → 21.0.4
- Bump ai 7.0.146 → 7.0.152
- Bump @aws-sdk/client-s3 3.1153.0 → 3.1156.0
- Bump @aws-sdk/s3-request-presigner 3.1153.0 → 3.1156.0
- Bump node base image to 22.23.4
- Repin nocoo/base-ci to ac635753
- Bump @nocoo/basalt to 3.2.1
- Record approved deployment setup
- Record verified migration preparation
- Plan private jp2 migration

### Fixed
- Single keyboard entry for nav groups and unambiguous filter name
- Align header toolbar controls at 28px
- Preserve shell during search navigation

## [v2.2.11] - 2026-10-20

### Changed
- Align tag surfaces with basalt 3.2
- Scope bulk actions to their toolbar
- Upgrade happy-dom to 21.0.3
- Upgrade lucide to 1.59.0
- Upgrade postcss to 8.5.31
- Upgrade aws s3 dependencies
- Upgrade ai sdk dependencies
- Upgrade basalt to 3.2.0

## [v2.2.10] - 2026-10-20

### Added
- Add global creation keyboard shortcut

### Fixed
- Use cmd j for global creation

## [v2.2.9] - 2026-10-16

### Added
- CLI: `zhe --skill` prints the packaged agent skill Markdown to stdout (offline, no subcommand execution when `--skill` precedes the command).

## [v2.2.8] - 2026-10-16

### Changed
- Simplify L3 browser E2E specs: replace layout, focus, and animation-frame assertions with user-level dialog and CRUD happy paths.
- Align `@nocoo/zhe` package version with root `2.2.8` for npm publish.

### Fixed
- Correct `verifyKey` JSDoc: todos-only API keys can pass `zhe login` via the standard `links:read` insufficient-scope 403.

## [v2.2.7] - 2026-10-16

### Added
- Add `todos:read` and `todos:write` API scopes with `/api/v1/todos` REST endpoints and `zhe todo` CLI commands

## [v2.2.6] - 2026-10-16

### Changed
- Bump react-arborist to 4.0.1
- Add react-dnd and react-dnd-html5-backend as direct dependencies (v4 peer requirement)
- Run `test:unit` with `--pool=forks` so happy-dom suites load ESM-only tree DnD peers reliably

## [v2.2.5] - 2026-10-16

### Changed
- Upgrade happy-dom to 21.0.1 (#995)

## [v2.2.3] - 2026-10-13

### Changed
- Bump minor and patch dependencies

## [v2.2.2] - 2026-10-13

### Fixed
- Reduce idle connector polling

## [v2.2.1] - 2026-10-13

### Changed
- Verify hidden x metadata across sources
- Isolate bookmark viewport scenarios

### Fixed
- Restore x bookmark masonry and media

## [v2.2.0] - 2026-10-13

### Added
- Refine bookmark footer interactions
- Unify bookmark actions and card layouts

### Changed
- Isolate R2 public-domain fallback tests from inherited environment values
- Upgrade basalt to 3.0.0
- Synchronize early editor dismissal
- Preserve upstream card test fixes
- Await card entrance before scroll checks
- Verify card menu interaction states

### Fixed
- Update vulnerable selector parsing, image processing and source-map dependencies
- Preserve sheet padding at tablet widths
- Support keyboard tag scrolling in safari
- Fit idea grids to available space
- Keep card actions clear of floating create
- Isolate search navigation and update basalt
- Preserve clean checkout release inputs

## [v2.1.9] - 2026-10-01

### Added
- Unify local Demo, E2E and Production selection with owned native D1, KV and R2 environments.

### Changed
- Upgrade AI SDK providers, AWS S3 SDKs, URL metadata, Lucide, OpenCLI, Node types, Biome, Vite, Vitest and Cloudflare tooling.
- Authenticate local fixtures through Auth.js and isolate automated credentials, ports, builds and storage.
- Document local environment operation and the shared media connector plan.

### Fixed
- Upgrade Next.js to 16.3.8 and patch Undici in Web, Worker and CLI dependency trees.
- Synchronize the OpenCLI adapter version guard with its installed dependency.
- Use provider-boundary fixtures instead of Xray business mocks and verify environment lifecycle and browser captures.
- Smooth local environment switching and keep the sign-in label on one line.
- Record the existing analytics.source schema fix in migration 0036 for fresh databases; production already has the column.

### Removed
- Remove unused lint-staged and its configuration; retain full staged-snapshot lint checks.
- Remove the filesystem R2 test backend in favor of native local bindings.

## [v2.1.8] - 2026-09-26

### Added
- Unify dashboard action interactions

### Changed
- Align creation journeys with global fab
- Serialize builds with browser verification

### Fixed
- Authenticate built HTTP tests with guarded local sessions
- Test builds and batch local migrations
- Stabilize and streamline release gates
- Keep compact card controls reachable
- Retain primary x details across card layouts
- Preserve desktop card sizing and motion
- Adapt card actions to narrow containers

## [v2.1.7] - 2026-09-25

### Added
- Add x media downloads and bulk visibility

### Changed
- Target bottom toolbar for x bulk deletion
- Disambiguate bulk visibility action
- Verify fixed x selection toolbar

### Fixed
- Keep media download spinner compact

## [v2.1.6] - 2026-09-24

### Changed
- Upgrade AI SDK providers, AWS S3 SDKs, Next.js, Drizzle and Worker tooling to their latest stable versions.
- Upgrade url-metadata to 6.1.0 and retain request-filtering-agent 3.2.1 with private-IP rejection regression coverage.
- Remove registry mirror URLs from the dependency lockfile.
- Consolidate browser journeys and migrate the project handbook to AGENTS.md.

## [v2.1.5] - 2026-09-22

### Fixed
- Validate the staged Git snapshot before committing, including when the working tree contains an unstaged correction.
- Preserve pre-commit failures and clean up temporary checks and interrupted child processes.

### Changed
- Enforce at least 95% statements, branches, functions and lines within the existing unit coverage scope.
- Expand regression tests for data failures, connector behavior, asynchronous cleanup, filtering and UI edge states.

## [v2.1.4] - 2026-09-21

### Fixed
- Keep grid preview centers clickable when card actions wrap.
- Show eight columns on large external displays and six at MacBook widths in X and grid collections, including loading placeholders.

## [v2.1.3] - 2026-09-21

### Added
- Add shared enrichment records across link, X, and GitHub collections, with queue status, content previews, and single or bulk retry.
- Record future connector attempts and capture counts, preserving existing jobs as explicitly labeled snapshots.

### Fixed
- Match the hide button hover to other card actions and align enrichment retry with the original-post link.
- Preserve loaded enrichment history while polling for new events.
- Keep grid card actions within narrow cards and prevent filters from squeezing page headings.

## [v2.1.2] - 2026-09-20

### Added
- Add persistent post visibility toggles

### Fixed
- Preserve categories in narrow x cards
- Disable worker default and preview urls

## [v2.1.1] - 2026-09-19

### Changed
- Allow an isolated local Worker port for release checks
- Allow local UI assertions to wait for busy dev servers
- Serialize local browser runs on shared development machines
- Budget cold route compilation and bound API workers
- Cache connector scheduling in KV and discover jobs incrementally

## [v2.1.0] - 2026-09-19

### Added
- Refine bookmark cards and add sequential bulk deletion across collections

### Changed
- Allow initial collection loading in AI editor journeys
- Match X collection browser checks to the six-column layout

### Fixed
- Remove inline baseline spacing from collection headings
- Use compact icon controls in collection toolbars
- Align collection controls and refresh browser journeys for shared menus

## [v2.0.1] - 2026-09-18

### Fixed
- Clarify AI review and require explicit creation of suggested tags

## [v2.0.0] - 2026-09-18

### Added
- Unify multi-field search and compact source-aware results
- Autoplay visible GIFs and display small media sizes in KB
- Unify AI bookmark organization and add adaptive X video archiving

### Changed
- Update sidebar search navigation assertion
- Compact collection headers and align filter options

### Fixed
- Show GIF badges consistently and loop archived animations

## [v1.26.2] - 2026-09-17

### Added
- Unify enriched search and add keyboard-accessible results page

### Changed
- Standardize claude handbook
- Upgrade basalt to 2.1.8
- Update wrangler
- Update workers-types
- Update biome
- Update s3-request-presigner
- Update client-s3
- Align AI SDK provider interfaces
- Align vitest 5.0.1

### Fixed
- Keep favicons and transparent previews visible in dark mode

## [v1.26.1] - 2026-09-17

### Fixed
- Wait ten seconds before webpage capture
- Replace screenshot providers with deletion controls
- Delete stored screenshots and queue R2 cleanup

## [v1.26.0] - 2026-09-17

### Added
- Surface serialized webpage preview completion
- Refresh generated previews without reloading bookmarks
- Serialize preview jobs and publish idempotent R2 screenshots
- Capture compact Retina webpage previews with OpenCLI
- Add Hexly project link and header tooltips

### Changed
- Locate homepage controls by accessible names
- Document Retina previews and serialized scheduling

### Fixed
- Restore baseline lint and unit coverage gates

## [v1.25.2] - 2026-09-17

### Added
- Add shared flip-and-flight editors for Grid, GitHub and X bookmark cards
- Animate card deletion and smoothly fill gaps across Grid, List, GitHub, X and Inbox, respecting reduced motion

### Changed
- Use a regular edit dialog in List mode

### Fixed
- Keep editors open after note save failures and handle deletion errors without leaving cards busy

## [v1.25.1] - 2026-09-16

### Added
- Keep repository cards equal height with at most four columns
- Analyze full READMEs with saved AI fields

## [v1.25.0] - 2026-09-16

### Added
- Add GitHub repository views and categorized source navigation
- Load repository summaries and resolve README links
- Add persistent special-source filters to lists and Inbox
- Share source preferences and exclude X media suggestions
- Collect GitHub stars commits and complete READMEs
- Add leased GitHub capture and README APIs
- Define GitHub repository snapshots and storage

### Changed
- Document special-source filters and GitHub Connector setup
- Share source icons filters and Markdown rendering

## [v1.24.5] - 2026-09-16

### Added
- Run Eagle archiving independently alongside X enrichment
- Add durable opt-in Eagle image sidecar

### Changed
- Preserve retry state assertions during concurrent recovery
- Exclude generated Wrangler bundles from lint
- Describe Eagle sidecar configuration and recovery
- Upgrade wrangler to 4.131.2 (#886)
- Upgrade lucide-react to 1.46.0 (#885)
- Upgrade ai to 7.0.100 (#884)
- Upgrade @cloudflare/workers-types to 5.20260914.1 (#882)
- Upgrade @aws-sdk/s3-request-presigner to 3.1132.0 (#881)
- Upgrade @aws-sdk/client-s3 to 3.1132.0 (#880)
- Upgrade @types/node to 26.5.1 (#876)
- Upgrade @testing-library/dom to 10.4.2 (#875)
- Upgrade @jackwener/opencli to 1.8.7 (#874)
- Upgrade tailwind-merge to 3.7.0 (#872)
- Upgrade yaml to 2.9.1 (#869)
- Upgrade next to 16.3.5
- Upgrade happy-dom to 20.14.5
- Upgrade @ai-sdk/openai to 4.0.66
- Upgrade @ai-sdk/anthropic to 4.0.53
- Upgrade vite to 8.3.0
- Upgrade lint-staged to 17.5.1
- Upgrade biome to 2.5.13

### Fixed
- Share Eagle attempt deadlines and drain terminal output
- Harden Eagle recovery and media verification
- Exclude ignored coverage artifacts from Biome (#874)
- Align OpenCLI adapter contract with 1.8.7 (#874)

## [v1.24.4] - 2026-09-14

### Fixed
- Diagnose rejected API keys without logging credentials
- Distinguish missing credentials from HTTP 401
- Make expiry explicit and default to permanent

## [v1.24.3] - 2026-09-14

### Changed
- Upgrade React to 19.3.0

### Fixed
- Align card actions and standardize menu icons

## [v1.24.2] - 2026-09-14

### Fixed
- Refine dense X cards with poster previews and editable media ratios
- Collect coverage in isolated Node processes
- Retain saved media edits across background refreshes
- Persist owner corrections to media dimensions
- Isolate test output to keep local previews running

## [v1.24.1] - 2026-09-14

### Changed
- Require Caddy URLs for local browser previews

### Fixed
- Compact X bookmark cards and unify detail actions
- Include unavailable bookmarks in queue statistics
- Report Connector progress and session statistics
- Accept API keys with granular scopes

## [v1.24.0] - 2026-09-13

### Added
- Prepare safe article link previews
- Add cross-category library and compact bookmark cards
- Render enriched X bookmarks with Basalt controls
- Enrich saved X links through existing R2 storage
- Integrate X connector with shared login

### Changed
- Isolate default configuration from local login
- Refine content cards and add subtle elevation
- Record verified Snail retirement
- Document shared CLI connector and Snail migration gates
- Validate bundled connector and browser video playback
- Upgrade @types/react-dom to 19.3.0
- Bump @types/react to 19.3.0
- Preserve coverage-path report artifact in quality workflow
- Migrate ci to base-ci quality and test-job
- Upgrade basalt to 2.1.7
- Bump @ai-sdk/anthropic to 4.0.50
- Bump @aws-sdk/client-s3 to 3.1128.0
- Align workers types with wrangler
- Bump wrangler to 4.130.0
- Upgrade worker sharp override
- Bump lucide-react to 1.43.0
- Bump s3 request presigner to 3.1128.0
- Bump baseline-browser-mapping to 2.11.21
- Refresh bilingual README with current features

### Fixed
- Align expanded bookmark panels and article headlines
- Support long bookmark URLs on D1
- Retain animated GIF attachments
- Refresh uploads after video and poster deletion
- Preserve concurrent media deletion and cleanup
- Preserve large media request streams
- Support URL collection as a first-class integration
- Preserve verified base-ci integration

## [v1.23.2] - 2026-09-08

### Changed
- Bump basalt to 2.1.2

## [v1.23.1] - 2026-09-08

### Changed
- Use input for folder rename
- Use input for folder create
- Align density comments with basalt
- Reexport basalt command palette
- Wrap basalt empty state
- Use basalt toast
- Reexport basalt menus
- Use basalt button sizes
- Reexport basalt input area
- Reexport basalt badge
- Reexport basalt collapsible
- Reexport basalt overlay primitives
- Reexport basalt form primitives
- Use basalt page header
- Use basalt theme toggle

### Fixed
- Use lg size for custom slug
- Match skeleton header spacing
- Use lg size for modal primaries
- Restore dialog header body gap
- Keep mobile todo close on screen
- Wire toaster theme to document
- Restore overlay close size and spacing

### Removed
- Drop unused control height tokens
- Drop unused radix cva sonner

## [v1.23.0] - 2026-09-08

### Added
- Stagger fade-up on list and grid items
- Densify card grids to six columns
- Add title and subtitle to remaining pages
- Add overview title and basalt sections
- Migrate shell and login to basalt
- Wire basalt theme and accent
- Refine logo presentation

### Changed
- Read cli version from package.json
- Align l3 specs with page header copy
- Assert island heading after login setup
- Put list filters on page header
- Scope tag color picker to create form
- Wait for hydration before cmd-k
- Hold scripts in first-paint check
- Scope app title and ai nav
- Pin headings after basalt header
- Wrap button and input with basalt
- Wrap page header and cards
- Stop lint-staged from stashing in hooks
- Add @nocoo/basalt 2.1.0
- Bump @cloudflare/workers-types to 5.20260906.1
- Bump lint-staged to 17.5.0
- Bump @cloudflare/workers-types to 5.20260905.1
- Bump @ai-sdk/openai to 4.0.60
- Resolve AWS SDK dependency conflict from main
- Bump ai to 7.0.93
- Upgrade Cloudflare workers types
- Upgrade lucide-react to 1.41.0
- Upgrade playwright to 1.63.0
- Upgrade s3 request presigner to 3.1127.0
- Upgrade ai sdk openai to 4.0.59
- Bump aws s3 client to 3.1127.0
- Bump wrangler to 4.129.0
- Upgrade vitest to 5.0.0
- Bump url-metadata to 5.12.0
- Bump lucide-react to 1.40.0
- Upgrade biome to 2.5.12
- Upgrade happy-dom to 20.14.0
- Update @types/react-dom to 19.2.7
- Bump workers types to 5.20260903.1
- Bump s3 request presigner
- Bump client-s3 to 3.1126.0
- Bump @types/node to 26.4.1
- Bump user-event to 14.6.7 (#756)
- Bump ai-sdk anthropic to 4.0.49
- Upgrade postcss to 8.5.28
- Bump client-s3 to 3.1123.0 (#724)
- Bump @ai-sdk/openai to 4.0.53 (#723)
- Upgrade ai to 7.0.87
- Bump s3-request-presigner to 3.1123.0 (#725)
- Bump lucide-react to 1.38.0 (#728)
- Upgrade next to 16.3.4
- Bump @ai-sdk/anthropic to 4.0.46
- Bump @vitejs/plugin-react to 6.1.1 (#707)
- Bump happy-dom to 20.12.0 (#713)
- Upgrade wrangler to 4.127.1
- Bump @cloudflare/workers-types to 5.20260831.1
- Bump @types/node to 26.4.0
- Upgrade lint-staged to 17.4.1
- Bump @testing-library/react to 16.3.3
- Upgrade biome to 2.5.11

### Fixed
- Frame storage tables as cards
- Frame idea editor panes as cards
- Raise dark-mode contrast on primary fill
- Align loading skeletons with page layouts
- Frame todo list and detail as cards
- Fill ai settings in a full-width card
- Nest app header breadcrumbs by nav group
- Align page header with control density
- Keep short filters beside create
- Keep todo content on island surface
- Drop fake dashboard breadcrumb
- Mark tag and api key surfaces
- Mark leftover surfaces as l1
- Drop hardcoded control fills
- Name collapsed sidebar icon links
- Hide closed nav groups from tab order
- Mark nested editor routes current
- Align leftover control surfaces
- Honor basalt mobile sidebar contract
- Mark current sidebar page for a11y
- Keep default input at form density
- Restore page header content gap
- Stop double padding on cards
- Restore dark color-scheme and accent
- Run theme init before first paint

## [v1.22.3] - 2026-08-28

### Changed
- Point enrichment registry at lib

### Fixed
- Run suggest metadata refresh from lib

## [v1.22.2] - 2026-08-28

### Added
- Refresh metadata before ai suggest
- Detect links missing scraped metadata

### Changed
- Note metadata refresh in suggest flow

### Fixed
- Keep suggest note focus ring visible

## [v1.22.1] - 2026-08-26

### Added
- Restyle suggest steps and catalog picks
- Apply note and extra catalog options
- Return catalogs from suggest route
- Parse note in link org suggest

### Changed
- Align suggest apply sequence in spec
- Update ai suggest note and catalog picks
- Cover edited note in suggest e2e
- Bump wrangler to 4.126.0
- Bump workers-types to 5.20260826.1
- Bump cli vitest to 4.1.11
- Bump ai to 7.0.82
- Bump s3-request-presigner to 3.1119.0
- Bump @aws-sdk/client-s3 to 3.1119.0
- Bump @ai-sdk/openai to 4.0.49
- Bump @ai-sdk/anthropic to 4.0.44
- Bump next to 16.3.3
- Bump @types/node 26.2.0 -> 26.3.0
- Bump @aws-sdk/s3-request-presigner 3.1116.0 -> 3.1117.0
- Bump @aws-sdk/client-s3 3.1116.0 -> 3.1117.0
- Bump lucide-react to 1.34.0
- Bump picomatch to 4.0.7
- Upgrade ai 7.0.77 → 7.0.78
- Upgrade @types/react-dom to 19.2.5

## [v1.22.0] - 2026-08-24

### Added
- Show suggest steps and transcripts
- Track suggest steps and transcripts
- Return suggest prompt and raw text
- Return raw text from ai task
- Add suggest-link-org dialog
- Add link org suggestion runner
- Add AI settings page
- Add AI settings API
- Add user_settings AI columns

### Changed
- Document suggest dialog transcripts
- Extract suggest step helpers
- Seed owned link for AI apply
- Assert persisted folder on apply
- Include AI models in coverage
- Seed session user for L2 AI
- Add authenticated L2 AI contracts
- Assert suggest apply persists
- Await custom fetch redirect error
- Restore coverage for AI core
- Add next-ai and ai sdk deps
- Mark AI spec Codex sign-off
- Tighten AI SSRF and Anthropic auth
- Unify AI model factory in spec
- Close Codex round-3 AI spec gaps
- Close Codex round-2 AI spec gaps
- Fold Codex P1-P3 into AI spec
- Add AI link suggestion design

### Fixed
- Parse suggest json without leaking
- Send bearer auth for manifest keys
- Use chinese copy for AI ui
- Wrap disabled AI tooltip trigger
- Always sync applied tags to client
- Block ipv6 documentation prefix
- Drop dead current-folder fallback
- Use token primitives on AI controls
- Treat null AI JSON as parse error
- Validate AI settings PUT schema
- Keep dialog open on tag apply fail
- Dedupe dashboard tag apply state
- Verify link before ensuring tags
- Deny non-global unicast AI URLs

## [v1.21.3] - 2026-08-23

### Added
- Add tags settings management page
- Add tags management viewmodel

### Changed
- Align biome.json schema to 2.5.10
- Bump @biomejs/biome to 2.5.10
- Bump next to 16.3.2
- Bump @cloudflare/workers-types to 5.20260822.1
- Bump aws-sdk s3 packages to 3.1116.0
- Bump @aws-sdk/client-s3 to 3.1115.0
- Bump vite to 8.2.2
- Bump wrangler to 4.125.0
- Bump @cloudflare/workers-types to 5.20260821.1
- Bump @vitejs/plugin-react to 6.1.0
- Bump @aws-sdk/s3-request-presigner to 3.1115.0
- Bump lucide-react to 1.33.0
- Bump happy-dom to 20.11.6
- Bump @aws-sdk/client-s3 to 3.1114.0
- Bump s3-request-presigner to 3.1114.0
- Bump @cloudflare/workers-types to 5.20260819.1
- Bump wrangler to 4.124.0 (#632)
- Bump @aws-sdk/s3-request-presigner to 3.1113.0 (#634)
- Bump @aws-sdk/client-s3 to 3.1113.0 (#631)
- Bump @vitest/coverage-v8 to 4.1.11
- Bump vitest to 4.1.11
- Bump user-event to 14.6.5
- Bump lucide-react to 1.32.0
- Sync main after #617; keep aws-sdk s3 packages at 3.1112.0
- Align biome.json schema to 2.5.9
- Bump @biomejs/biome to 2.5.9
- Bump @aws-sdk/s3-request-presigner to 3.1112.0
- Bump @aws-sdk/client-s3 to 3.1112.0
- Bump @cloudflare/workers-types to 5.20260818.1 (#616)
- Bump wrangler to 4.123.0
- Bump next to 16.3.1
- Bump @aws-sdk/s3-request-presigner to 3.1110.0
- Bump @aws-sdk/client-s3 to 3.1110.0 (#604)
- Bump workers types to 5.20260814.1
- Bump @aws-sdk/client-s3 to 3.1109.0
- Bump @aws-sdk/s3-request-presigner to 3.1109.0
- Bump workers types to 5.20260813.1
- Bump wrangler to 4.122.0
- Sync config schema to 2.5.8
- Bump wrangler to 4.121.0
- Bump workers types to 5.20260812.1
- Bump @testing-library/user-event to 14.6.4
- Bump @biomejs/biome to 2.5.8
- Bump @aws-sdk/s3-request-presigner to 3.1108.0
- Bump @aws-sdk/client-s3 to 3.1108.0
- Bump @aws-sdk/client-s3 to 3.1107.0
- Bump @aws-sdk/s3-request-presigner to 3.1107.0
- Bump workers types to 5.20260811.1
- Bump wrangler to 4.120.1
- Bump lucide-react to 1.31.0
- Bump @testing-library/jest-dom to 7.0.1
- Bump sonner to 2.0.8
- Bump workers types to 5.20260810.1
- Document node-based docker build stages
- Lock retryDashboardData for links load failure
- Dedupe search plan section 2.5.5
- Address second-pass codex search plan gaps
- Revise global search plan after codex review
- Plan global search unification for cmd-k
- Bump workers types to 5.20260809.1
- Honor experimental L3 probe failures
- Sync main and resolve AWS SDK dependency conflict
- Bump @aws-sdk/client-s3 to 3.1106.0
- Bump workers types to 5.20260808.1
- Bump s3 request presigner to 3.1106.0
- Bump @types/node to 26.2.0
- Bump happy-dom to 20.11.2
- Bump lucide-react to 1.30.0
- Bump wrangler to 4.120.0
- Sync main and resolve dependency conflict
- Bump @aws-sdk/client-s3 to 3.1105.0
- Bump s3 request presigner to 3.1105.0
- Bump postcss to 8.5.26
- Bump vite to 8.2.1
- Bump lucide-react to 1.29.0
- Bump @aws-sdk/client-s3 to 3.1104.0
- Bump s3 request presigner to 3.1104.0
- Bump wrangler to 4.119.0
- Quarantine flaky wrangler L2 probes
- Quarantine flaky wrangler L3 probes
- Bump biome to 2.5.7
- Sync config schema to 2.5.7
- Accept generated agent rules
- Bump testing library user event to 14.6.3
- Bump nanoid to 6.0.1
- Bump next to 16.3.0
- Require postcss 8.5.23 or newer
- Bump s3 client to 3.1103.0
- Bump s3 request presigner to 3.1103.0
- Bump workers types to 5.20260804.1
- Require undici 7.29.0 or newer
- Bump @cloudflare/workers-types to 5.20260801.1 (#515)
- Bump @aws-sdk/s3-request-presigner to 3.1101.0
- Add smoke test locking undici override at >=8.9.0
- Bump undici override to >=8.9.0
- Bump url-metadata to 5.10.0
- Add L3 stress reproduction workflow (fixed-count, not retry-until-pass)
- Promote wrangler artifacts to required, fix hidden-file version marker
- Fault-inject L2/L3 shutdown paths against real subprocesses
- StartLocalStack owns the tee-log flush on unexpected exit
- Matrix wrangler 4.116 vs 4.118 + upload internal logs & report
- Fail-fast preserves logs + downstream processes (STU-2287)
- Wait for pipes to close + flush log before firing crash handler
- Upload wrangler-dev log and playwright report as artifacts
- Persist full wrangler-dev log + fail-fast on unexpected exit
- Bump @cloudflare/workers-types to 5.20260731.1 in worker/
- Bump wrangler to 4.118.0 in worker/
- Bump url-metadata to 5.9.0
- Bump lint-staged to 17.3.0
- Bump @aws-sdk/client-s3 to 3.1101.0
- Report every unexpected wrangler exit + cover with unit tests
- Surface wrangler dev crash instead of ECONNREFUSED avalanche
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1099.0
- Bump @playwright/test to 1.62.1
- Bump @types/react to 19.2.18
- Bump @types/react-dom to 19.2.4
- Bump @vitejs/plugin-react to 6.0.5
- Bump lucide-react to 1.28.0
- Bump vite to 8.2.0
- Bump wrangler to 4.116.0
- Bump url-metadata to 5.8.2
- Bump recharts to 3.10.1
- Bump react-arborist to 3.16.0
- Bump lucide-react to 1.27.0
- Bump lint-staged to 17.2.0
- Bump @types/node to 26.1.2
- Bump @playwright/test to 1.62.0
- Bump biome.json schema to 2.5.6
- Bump @biomejs/biome to 2.5.6
- Bump wrangler to 4.115.0 and @cloudflare/workers-types
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1098.0
- Bump @radix-ui/* patch batch
- Bump next to 16.2.12
- Bump postcss to 8.5.25
- Bump next-auth to 5.0.0-beta.32

### Fixed
- Render tag badges from stored color
- Keep tag palette on defined chart colors
- Restore atomic bun.lock for s3-request-presigner bump
- Enforce nanoid >=3.3.18 for GHSA-2v37-7h3g-55p8
- Build next with node on railway
- Remove broken edit-emoji row menu item
- Enforce safe nanoid in cli
- Downgrade STU-2287 causal claim to hardening
- Bound outbound fetches with AbortSignal timeout

### Removed
- Remove unused autoresearch files
- Make l3-stress inputs actually drive the matrix and drop continue-on-error
- Drop STU-2287 causal claim in AbortSignal assertion
- Drop unused brace-expansion dependency

## [v1.21.2] - 2026-07-23

### Fixed
- Sync todo detail emoji on update

## [v1.21.1] - 2026-07-23

### Added
- Add compact size to form controls

### Changed
- Add design token contract to core docs
- Record todos control density contract
- Document control density tokens
- Bump biome.json schema to 2.5.5
- Pin sharp>=0.35.0 override in root and worker
- Bump wrangler to 4.113.0 and @cloudflare/workers-types to 5.20260721.1
- Bump @biomejs/biome to 2.5.5
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1092.0
- Bump postcss to 8.5.21
- Bump react and react-dom to 19.2.8
- Bump next to 16.2.11
- Bump @testing-library/jest-dom to 7.0.0
- Bump url-metadata to 5.8.0
- Bump recharts to 3.10.0
- Bump react-arborist to 3.15.0
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1091.0
- Bump @auth/core to 0.41.3
- Bump @cloudflare/workers-types to 5.20260719.1
- Bump postcss to 8.5.20
- Bump react-arborist to 3.14.0
- Bump @radix-ui/* to latest patch/minor
- Bump lint-staged to 17.1.0
- Bump happy-dom to 20.11.0
- Bump @cloudflare/workers-types to 5.20260718.1
- Bump wrangler to 4.112.0
- Bump @cloudflare/workers-types to 5.20260717.1
- Bump lucide-react to 1.25.0
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1090.0
- Bump @cloudflare/workers-types to 5.20260716.1
- Bump vite to 8.1.5
- Bump url-metadata to 5.7.5
- Bump tailwindcss + @tailwindcss/postcss to 4.3.3
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1089.0
- Migrate @nocoo/cli-base → @nocoo/base-cli ^0.3.0
- Bump wrangler to 4.111.0
- Bump @cloudflare/workers-types to 5.20260715.1
- Bump @biomejs/biome to 2.5.4
- Bump aws-sdk to 3.1088.0

### Fixed
- Align editor skeleton with icon-sm size
- Use icon-sm instead of xs+h-7 patches
- Restore Button sm, add xs for toolbar
- Use ui checkbox in todo tree rows
- Align todo detail pane control density
- Unify todos filter bar compact controls

## [v1.21.0] - 2026-07-14

### Added
- Polish tree row and detail pane
- Add lightweight emoji picker component
- Add Radix ContextMenu primitive
- Add optional emoji column to todos
- Unify page shell with links/ideas conventions
- Localize detail pane copy to Chinese
- Localize tree row menu + Untitled placeholder
- Localize delete-confirm dialog to Chinese
- Localize due chip labels to Chinese

### Changed
- Align Ideas and Storage specs with a11y DOM changes
- Replace remaining ESLint references with Biome
- Record Biome/TS7 migration retrospective notes
- Bump TypeScript to 7.0.2
- Document Biome as the project linter
- Replace ESLint with Biome
- Bump @cloudflare/workers-types to 5.20260713.1
- Bump lint/tooling devDeps
- Bump aws-sdk to 3.1086.0 and url-metadata to 5.7.4
- Bump postcss 8.5.17 → 8.5.18
- Bump @eslint-react/eslint-plugin 5.14.5 → 5.14.6
- Bump @cloudflare/workers-types 5.20260711.1 → 5.20260712.1 in worker
- Bump nanoid 5.1.16 → 6.0.0
- Bump @cloudflare/workers-types 5.20260710.1 → 5.20260711.1 in worker
- Bump @eslint-react/eslint-plugin 5.14.1 → 5.14.5
- Bump postcss 8.5.16 → 8.5.17
- Bump @aws-sdk/client-s3 and s3-request-presigner 3.1084.0 → 3.1085.0
- Bump @cloudflare/workers-types 5.20260708.1 → 5.20260710.1 in worker
- Bump @eslint-react/eslint-plugin 5.13.2 → 5.14.1
- Bump eslint 10.6.0 → 10.7.0

### Fixed
- Stop wrapping Markdown preview in a button
- Include Node types under TypeScript 7
- Use overlay open-buttons instead of nested interactive shells
- Stop nesting buttons in idea and link cards
- Pass stable selection prop to arborist Tree
- Map /dashboard/todos to 待办 breadcrumb
- Replace shadcn border-input with basalt border-border in todos-page-parts

## [v1.20.0] - 2026-07-10

### Added
- Add todos to global search
- Add 待办 to sidebar
- Add narrow-viewport responsive fallback for todos
- Add /dashboard/todos two-pane tree page
- Add TodoTagChip and TodoDueChip primitives
- Add todos slice to DashboardServiceProvider
- Add useTodosViewModel and todos viewmodel parts
- Add todo CRUD + move server actions
- Add scoped todos with write-time cycle/depth guard on move
- Add todo-tag-color and todo-due helpers
- Add todos and todo_tags tables (migration 0021)

### Changed
- Sync search dialog placeholder after C14 rename
- Add L2 tests for guarded todo move + cross-move race
- Add L1 component tests for todos page
- Add react-arborist
- Eliminate Phase 2/3 crash gap via safe-tail position (v1.3)
- Two-phase move + subtree-height guard + doc sweep (v1.2)
- Fix move contract race + simplify due date to date-only (v1.1)
- Revise design after v0 review
- Draft todo feature design
- Bump wrangler 4.107.1 → 4.110.0 in worker
- Bump @eslint-react/eslint-plugin 5.12.1 → 5.13.2
- Bump vite 8.1.3 → 8.1.4
- Bump url-metadata 5.7.2 → 5.7.3
- Bump lucide-react 1.23.0 → 1.24.0
- Bump @aws-sdk/{client-s3,s3-request-presigner} 3.1083.0 → 3.1084.0
- Bump @biomejs/biome 2.5.2 → 2.5.3 in cli
- Bump vitest + @vitest/coverage-v8 4.1.8 → 4.1.10 in cli+worker
- Bump @cloudflare/workers-types 5.20260706.1 → 5.20260708.1 in worker
- Bump wrangler 4.107.0 → 4.107.1 in worker
- Bump @eslint-react/eslint-plugin 5.11.2 → 5.12.1
- Bump @types/node 26.1.0 → 26.1.1 (root + cli)
- Bump @aws-sdk/{client-s3,s3-request-presigner} 3.1080.0 → 3.1083.0
- Bump @cloudflare/workers-types 5.20260705.1 → 5.20260706.1 in worker
- Bump typescript-eslint 8.62.1 → 8.63.0
- Bump vitest + @vitest/coverage-v8 4.1.9 → 4.1.10
- Bump @aws-sdk/{client-s3,s3-request-presigner} 3.1079.0 → 3.1080.0
- Bump 13 @radix-ui/* packages (patch)
- Add root .npmrc for supply chain security baseline
- Bump url-metadata 5.7.0 → 5.7.2
- Bump @eslint-react/eslint-plugin 5.10.4 → 5.11.2
- Bump @cloudflare/workers-types 5.20260704.1 → 5.20260705.1 in worker
- Bump @cloudflare/workers-types 5.20260703.1 -> 5.20260704.1 in worker
- Bump @eslint-react/eslint-plugin 5.10.3 -> 5.10.4
- Bump recharts 3.9.1 -> 3.9.2
- Bump @cloudflare/workers-types 4 → 5 (worker/)
- Bump @eslint-react/eslint-plugin 5.10.1 → 5.10.3
- Prewarm dashboard routes in beforeAll to survive L3 contention
- Split read path into actions/upload-read.ts
- Assert page-owned upload-zone + heading after Uploads nav
- Bump vite 8.1.2 -> 8.1.3
- Bump picomatch 4.0.4 -> 4.0.5
- Bump @eslint-react/eslint-plugin 5.10.0 -> 5.10.1
- Bump wrangler 4.106.0 -> 4.107.0 in worker
- Bump @cloudflare/workers-types 4.20260701.1 -> 4.20260702.1 in worker
- Bump @aws-sdk/{client-s3,s3-request-presigner} 3.1078.0 -> 3.1079.0
- Bump lucide-react 1.22.0 -> 1.23.0
- Bump @types/node 26.0.1 -> 26.1.0
- Bump next + @next/eslint-plugin-next 16.2.9 -> 16.2.10
- Bump @cloudflare/workers-types 4.20260630.1 -> 4.20260701.1 in worker
- Bump @biomejs/biome 2.5.1 -> 2.5.2 in cli
- Bump @aws-sdk/{client-s3,s3-request-presigner} 3.1077.0 -> 3.1078.0
- Upgrade dependencies (batch 2026-07-01)
- Bump wrangler 4.105.0 -> 4.106.0 in worker
- Bump vite 8.1.0 -> 8.1.2
- Bump recharts ^3.9.0 -> ^3.9.1
- Bump 14 @radix-ui/* packages to latest patch/minor
- Bump @cloudflare/workers-types 4.20260629.1 -> 4.20260630.1 in worker
- Bump @aws-sdk/{client-s3,s3-request-presigner} 3.1076.0 -> 3.1077.0
- Bump @cloudflare/workers-types 4.20260628.1 -> 4.20260629.1 in worker
- Bump url-metadata 5.6.1 -> 5.7.0
- Bump typescript-eslint 8.62.0 -> 8.62.1
- Bump brace-expansion 5.0.6 -> 5.0.7
- Bump tailwindcss + @tailwindcss/postcss 4.3.1 -> 4.3.2
- Bump @aws-sdk/{client-s3,s3-request-presigner} 3.1075.0 -> 3.1076.0
- Bump @cloudflare/workers-types 4.20260626.1 -> 4.20260628.1 in worker
- Bump @eslint-react/eslint-plugin 5.9.5 -> 5.10.0
- Bump eslint-plugin-import-x 4.17.0 -> 4.17.1
- Bump lucide-react 1.21.0 -> 1.22.0
- Bump postcss 8.5.15 -> 8.5.16
- Bump url-metadata 5.6.0 -> 5.6.1
- Bump url-metadata 5.5.3 -> 5.6.0
- Bump @cloudflare/workers-types 4.20260625.1 -> 4.20260626.1 in worker
- Bump @eslint-react/eslint-plugin 5.9.3 -> 5.9.5
- Bump eslint 10.5.0 -> 10.6.0
- Bump wrangler 4.104.0 -> 4.105.0 in worker
- Bump @cloudflare/workers-types 4.20260624.1 -> 4.20260625.1 in worker
- Bump @eslint-react/eslint-plugin 5.9.2 -> 5.9.3
- Bump url-metadata 5.5.2 -> 5.5.3
- Bump @cloudflare/workers-types 4.20260623.1 -> 4.20260624.1 in worker
- Bump @types/node 26.0.0 -> 26.0.1
- Bump nanoid 5.1.15 -> 5.1.16
- Bump wrangler 4.103.0 -> 4.104.0 in worker
- Bump vite 8.0.16 -> 8.1.0
- Bump url-metadata 5.5.0 -> 5.5.2
- Bump recharts ^3.8.1 -> ^3.9.0
- Bump @vitejs/plugin-react 6.0.2 -> 6.0.3
- Bump @playwright/test 1.61.0 -> 1.61.1
- Bump @cloudflare/workers-types 4.20260621.1 -> 4.20260623.1 in worker
- Bump @biomejs/biome 2.5.0 -> 2.5.1 in cli
- Bump @aws-sdk/client-s3 and @aws-sdk/s3-request-presigner 3.1074.0 -> 3.1075.0

### Fixed
- Mock getUploads via @/actions/upload-read in viewmodel test
- Commit-only waitForURL for /dashboard/uploads

## [v1.19.5] - 2026-06-23

### Changed
- Pass --ignore-scripts to global wrangler install
- Bump url-metadata to 5.5.0
- Bump typescript-eslint to 8.62.0
- Bump globals to 17.7.0
- Bump eslint-plugin-import-x to 4.17.0
- Bump @eslint-react/eslint-plugin to 5.9.2
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1074.0

### Fixed
- Api-keys row+form nested in L2 Card use bg-background for layer separation
- Banner warning text use amber-700/300 to meet AA on bg-warning/10
- Badge footer drop translucent+border, use bg-background
- Link-filter-bar chips rounded-lg -> rounded-widget
- Skeleton placeholders bg-muted -> bg-background
- Idea-card icon container bg-muted -> bg-background
- Markdown prose code blocks bg-background no border
- Storage rows hover:bg-accent/30 -> hover:bg-background/50
- Api-keys rows/form use rounded-card bg-secondary, banner uses warning token
- Editor-split header bg-muted/30 -> bg-background
- Backy/xray inline panels use bg-background no border (was bg-muted/50)
- Sidebar inner groups use bg-card, toolbars use bg-background (drop border)
- Dialog content use bg-background (was bg-card)
- Summary-grid L2 use bg-secondary no border (was bg-card+border)
- Flip light mode L1/L2 to B05 order (L0 94 < L1 97 < L2 100)

## [v1.19.4] - 2026-06-23

### Changed
- Apply tailwind v4 utility renames
- Migrate config to v4 CSS-first form
- Bump tailwindcss 3.4.19 → 4.3.1, swap postcss/animate stack
- Bump globals to 17.6.0
- Bump @cloudflare/workers-types to 4.20260621.1
- Clear osv-scanner ignores — all 8 entries unused

### Fixed
- Drop @apply in base layer to satisfy v4 + turbopack

## [v1.19.3] - 2026-06-22

### Changed
- Prefer turning duplicate rules off over dual-disable
- Cover worker/ and stop double-reporting exhaustive-deps
- Rewrite eslint retro for the @eslint-react adoption
- Suppress false-positives and merge duplicate imports
- Adopt @eslint-react + jsx-a11y + import-x for ESLint 10
- Correct eslint retrospective scope
- Refresh eslint retrospective for the 10 upgrade
- Bump @biomejs/biome to 2.5.0 in cli
- Bump nanoid to 5.1.15
- Bump lint-staged to 17.0.8
- Bump @cloudflare/workers-types to 4.20260620.1
- Bump @types/node to 26.0.0 in root and cli
- Bump worker wrangler to 4.103.0 and @cloudflare/workers-types
- Bump nanoid to 5.1.14
- Bump lucide-react to 1.21.0
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1073.0
- Pin base-ci to v2026.5 SHA (aec4adc)
- Bump @babel/core, js-yaml, ws to OSV-fixed versions (#161)
- Bump worker @cloudflare/workers-types and wrangler
- Bump test tooling
- Bump @aws-sdk/{client-s3,s3-request-presigner} and lucide-react
- Bump @radix-ui/* (15 packages, patch/minor)

### Fixed
- Block child keyboard events from triggering card onClick
- Add aria-label to keyboard-activatable cards
- Add keyboard handlers to clickable cards
- Bump undici override floor to >=8.5.0 (GHSA-38rv-x7px-6hhq)
- Hydrate persisted setting after mount to avoid SSR mismatch
- Override picomatch to >=4.0.4 in root and worker
- Tighten worker vite override floor to ^7.3.5
- Override vite to ^7.3.5 in cli
- Override esbuild to >=0.28.1 in cli and worker
- Override ws to >=8.21.0 in root and worker
- Override js-yaml to >=4.2.0
- Override @babel/core to >=7.29.6
- Normalize x-forwarded-proto and restore http default for Server Actions
- Enforce AUTH_ALLOWED_EMAILS allowlist in NextAuth signIn
- Validate forwarded host against TRUSTED_ORIGINS allowlist

### Removed
- Drop jsx-a11y/alt-text disable in next/image mocks
- Upgrade to eslint 10, drop eslint-config-next

## [v1.19.2] - 2026-06-14

### Changed
- Upgrade base-ci to v2026.4
- Switch L2/L3 to the local Miniflare stack
- Note esbuild security bump in v1.19.1

### Fixed
- Seed R2_USER_HASH_SALT for the local stack
- Give uploads.spec.ts 60s + 1 retry on CI

## [v1.19.1] - 2026-06-13

### Added
- Point L3 Playwright at the local stack
- Point L2 API E2E at the local stack
- Add local stack launcher (wrangler dev + migrations + R2 shim)
- Add local R2 HTTP shim for presigned uploads
- Add LOCAL_R2 filesystem backend for hermetic tests

### Changed
- Bump worker wrangler 4.99.0 → 4.100.0
- Bump worker @cloudflare/workers-types 4.20260610.1 → 4.20260611.1
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1067.0
- Bump @types/node 25.9.2 → 25.9.3 (root + cli)
- Bump @aws-sdk/{client-s3,s3-request-presigner} to 3.1066.0
- Bump worker transitive vite to ^7.3.2 (security)
- Bump esbuild override to >=0.28.1 (GHSA-gv7w-rqvm-qjhr, CVSS 8.1)
- Retry transient D1 HTTP errors in seed helper

### Fixed
- Give navigation.spec.ts 60s + 1 retry for turbopack warmup

### Removed
- Drop legacy remote test config + update docs

## [v1.19.0] - 2026-06-10

### Changed
- Default to direct GitHub HTTPS, fall back to Clash proxy only on failure
- Bump vite + @vitejs/plugin-react majors
- Bump worker + cli vitest to 4.1.8
- Bump typescript 5.9.3 → 6.0.3 (root + worker)
- Restore caret range for @nocoo/cli-base
- Bump cli @nocoo/cli-base 0.2.3 → 0.2.4
- Bump worker @cloudflare/workers-types + wrangler
- Bump 3 @radix-ui/* packages to latest minor
- Bump next + eslint-config-next 16.2.7 → 16.2.9
- Bump misc dev/runtime patches
- Bump @aws-sdk/client-s3 + s3-request-presigner to 3.1065.0
- Bump 12 @radix-ui/* packages to latest patch
- Add L3 preflight + post-push redeploy + retro
- Align Playwright specs with the v1.18.3 redirect + toast changes

## [v1.18.3] - 2026-06-08

### Added
- Turn Cmd+K into a page + action launcher
- Toast on API Key create/revoke success and failure
- Add toast for link refresh success/failure
- Unify mutation feedback through sonner toast
- Add subtle hover/focus feedback to the card container
- Use primary tint for active route highlight
- Regroup nav as 工具/集成/设置 and tag Webhook as Legacy

### Changed
- Shrink chart scale to 12 hues and widen ClickTrend trio
- Introduce --motion-fast/base/slow/stagger tokens
- Collapse hardcoded radii onto named tokens
- Pull L0/L1/L2 surfaces apart with real tonal contrast
- Extract EmptyState, PageHeader, CardListSkeleton/CardGridSkeleton
- Add frontend design review with prioritized findings
- Add retrospective notes for v1.18.2 release blockers

### Fixed
- Raise dark-mode muted-foreground contrast above WCAG AA
- Declare lang=zh-CN, add CJK font fallback, loosen line-height
- Make hover-only card actions reachable without hover
- Default authenticated users to /dashboard/overview

## [v1.18.2] - 2026-06-05

### Changed
- Upgrade @types/node to 25.x
- Upgrade typescript to 6.0
- Upgrade lint-staged to 17.x
- Upgrade lucide-react to 1.x, inline GitHub brand icon
- Upgrade safe minor/patch dependencies
- Sync cli version to 1.18.1 to match root package.json
- Upgrade next to 16.2.7

### Fixed
- Sync cli/package.json version on release
- Update dependencies to resolve 6 CVEs
- Drop brace-expansion override to unbreak ESLint in CI

## [v1.18.1] - 2026-05-19

### Changed
- Clear 3 lint warnings from recent refactors
- Split LinkCard 499-line render + final trims → 0 violations
- Split into toolbar + content + dialogs sub-modules
- Extract subcomponents from xray test-section and cli list command
- Extract subcomponents from inbox-triage / sidebar-folder-item / xray config-section
- Split webhook-usage-docs sections + app/page.tsx into badge parts
- Split webhook OpenAPI builder + backy pull route into helpers
- Split into shortcuts hook + toolbar + split + states
- Split into fields module + LabelledInput helper
- Split into DeprecationWarning + controls + ConfiguredView
- Extract validators from /v1/links + /link/create/[token] POST handlers
- Batch-trim 3 fn violations (cli update, upload-list, worker handleFetch)
- Split 296-line LinksList into filters + toolbar + content
- Split into banner/form/row sub-components
- Split provider into core + ideas sub-hooks
- Split D1Adapter into per-table sub-modules
- Split into 5 part files; decompose R2Section
- Split idea.ts into per-subcommand modules
- Split utils.ts into format + resolve sub-modules
- Split links.ts into metadata + screenshot sub-modules
- Split into charts/sections sub-modules
- Decompose useIdeaEditorViewModel with useIdeaFetch sub-hook
- Extract DeleteUploadDialog subcomponent
- Extract mount-load sub-hooks from webhook + overview viewmodels
- Document remaining complexity violations
- Extract WebhookUsageDocs to a separate file
- Extract useStoragePage hook + SummaryGrid
- Split 610-line index.ts into 4 focused modules
- Split search-command-dialog into result items + handlers
- Split 447 LOC / 381-line fn into Push/Pull sections
- Split into parts, decompose TweetCard into sub-rows
- Decompose useXrayViewModel + useBackyViewModel into sub-hooks
- Extract runUploadFlow + persisted-setting hooks from useUploadsViewModel
- Decompose 274-line useIdeasViewModel into 4 sub-hooks
- Split 568-line file into collapsed/expanded sub-views
- Split useLinksViewModel.ts into 4 files; decompose 2 large hooks
- Split 311-line PATCH /v1/links/[id] into validators + builder
- Split scoped.ts (1435 LOC) into per-domain modules
- Setup complexity refactor bench
- Cap local Playwright workers at 4
- Scope folder menu button to its row
- Allow turbopack first-compile for /dashboard/uploads
- Pass --ignore-scripts to bun install (Shai-Hulud defense)

### Fixed
- Defer window.location.origin to effect to fix hydration mismatch
- Drop type re-exports from links.ts 'use server' file
- Drop non-function re-exports from links.ts 'use server' file

### Removed
- Drop unused imports leftover from index.ts split
- Split performKVSync into fetch + delete-orphans helpers

## [v1.18.0] - 2026-05-15

### Added
- Expose tags on Link type and render in detail output
- Add batched getTagsForLinks helper for link tag fetching
- Add resolveTagRef helper with ambiguous/not_found discrimination
- Add zhe tag create/update/delete commands
- Add tag CRUD methods to API client
- Show tags in get detail and list table (#39)
- Include tagIds in link API responses (#39)
- Add zhe folder create/update/delete commands
- Add folder CRUD methods to API client

### Changed
- Align cli version with root 1.17.3 before release
- Cover tags field in link GET and list responses
- Apply Biome formatting to folder.ts
- Add overrides for fast-xml-builder (GHSA-5wm8-gmm8-39j9)
- Upgrade next to 16.2.6
- Explicitly enable security scanning in base-ci

### Fixed
- Lowercase UUID in resolveTagRef fast path
- Use embedded link.tags in list, skip listTags() when sufficient
- Skip listTags() in resolveTagRef for UUID input
- Dedupe Tags line in formatLinkDetail
- Harden formatTags against missing tagIds and add regression tests
- Include tags in link GET/list/PATCH JSON responses
- Resolve UUID to canonical name and split ambiguous from not-found in tag delete/update

### Removed
- Remove unused getLinkTagMap
- Add unit tests for tag create/update/delete API methods
- Add unit tests for folder create/update/delete API methods

## [v1.17.3] - 2026-05-06

### Added
- Push pagination to DB layer for links and ideas API (#9)

### Changed
- Add ideas tag name regression test in search-command-dialog
- Add clipboard failure regression tests for WebhookPage and ApiKeysPage
- Replace O(n) folder lookup with O(1) Map
- Extract API serializers to shared lib/api/serializers.ts (#10.3)
- Add coverage-tmp to gitignore

### Fixed
- Clear stale snapshot on ideaId switch + add regression tests
- Reset state on ideaId change to prevent stale data
- Prevent hydration mismatch for pullWebhookUrl
- Handle clipboard failures with toast feedback (#10.2)
- Pass tag.name to getTagStyles for consistent colors (#10.1)
- Namespace API keys in shared sliding window map
- Rate-limit retry-after calculation and iOS browser detection (#8)

### Removed
- Remove trailing blank lines at EOF in API routes
- Remove unused CopyUrlButton component (#10.4)

## [v1.17.1] - 2026-05-03

### Changed
- Add move link to folder via edit mode test
- Add edit link slug test
- Add create link test with folder, note, and tags
- Warm up Turbopack routes in auth setup to fix intermittent failures
- Align coverage config with pew best practices
- Unify HTML title to "zhe - 短链接服务"

### Fixed
- Remove --no-lint flag removed in Next.js 16

## [v1.17.0] - 2026-04-28

### Changed
- Scope aria-current assertion to Breadcrumb nav
- Upgrade next 15.5.15 → 16.2.4
- Rename middleware.ts to proxy.ts for next.js 16
- Record session learnings (#113-#145)
- Bench enforces full suite ran (98 files / 2411 tests)
- Lazy-load jest-dom matchers only in DOM env
- Strengthen cancelled-guard assertion via Proxy sentinel
- Sync L1 setup description with current vitest config
- Cover useApiKeysViewModel failure & cancel branches
- Assert true parallel dispatch in getDashboardData
- Enforce slug UNIQUE constraint in D1 mock UPDATE links
- Ignore GHSA-gh4j-gqv2-49f6 (fast-xml-parser transitive dep)
- Upgrade base-ci to v2026.1

### Fixed
- Cap Next.js worker count and node heap to prevent Railway OOM
- Override postcss to >=8.5.10 (GHSA-qx2v-qp2m-jg93)
- Anchor collapsed sidebar logo to prevent jitter

### Removed
- Remove interactive confirmation from release script

## [v1.16.8] - 2026-04-21

### Changed
- Log session #111-#112 (vmThreads pool win)
- 'vmThreads' instead of 'threads'
- Log session #103-#110 (happy-dom switch wins)
- Switch jsdom -> happy-dom (47 files) + clipboard polyfill
- Esbuild target=esnext + legalComments=none in vitest config
- Document session #98-#102 wins and ideas backlog
- Replace user.click/clear with fireEvent in 5 component test files (~60 sites)
- Replace remaining user.type calls with fireEvent.change
- Log experiment 99
- Replace userEvent.type with fireEvent.change in search-command-dialog tests
- Add { interval: 5 } to all waitFor calls (52 sites, 6 files)
- Split inbox-triage.test.tsx into 2 files (28 + 15 tests)
- D1-client retry tests use vi.useFakeTimers (no more real backoff sleeps)
- Split search-command-dialog test into 2 files
- Coverage.skipFull=true (less reporter rendering)
- Use threads pool for vitest
- Default vitest env to node, mark 44 DOM-using tests jsdom
- Mark 49 pure-Node unit test files with @vitest-environment node
- L1 unit test wall-clock with coverage

### Fixed
- Reduce Playwright workers to 4 in CI
- Use jsdom environment for utils.test.ts (needs navigator)
- Add saveAndCloseEdit helper with retry for CI flaky saves
- Add retry with exponential backoff for transient D1 proxy errors
- Wait for TagPicker popover to close before clicking save
- Dismiss TagPicker popover before clicking save in E2E tests
- Increase timeouts and remove flaky assertions for CI
- Increase timeout for idempotency tests
- Use force click and increase timeouts for CI flaky tests
- Use dispatchEvent for save buttons and increase timeouts
- Increase timeouts for CI flaky tests (batch 2)
- Increase timeouts for CI flaky tests
- Use dispatchEvent for back button clicks in ideas.spec.ts
- Use force click and increase timeouts for CI stability
- Increase timeouts and wait for back button in ideas.spec.ts
- Add timeout to back navigation assertions in ideas.spec.ts
- Increase timeouts in ideas.spec.ts for CI stability

### Removed
- Remove unused jsdom devDep

## [v1.16.7] - 2026-04-21

### Changed
- Log session #111-#112 (vmThreads pool win)
- 'vmThreads' instead of 'threads'
- Log session #103-#110 (happy-dom switch wins)
- Switch jsdom -> happy-dom (47 files) + clipboard polyfill
- Esbuild target=esnext + legalComments=none in vitest config
- Document session #98-#102 wins and ideas backlog
- Replace user.click/clear with fireEvent in 5 component test files (~60 sites)
- Replace remaining user.type calls with fireEvent.change
- Log experiment 99
- Replace userEvent.type with fireEvent.change in search-command-dialog tests
- Add { interval: 5 } to all waitFor calls (52 sites, 6 files)
- Split inbox-triage.test.tsx into 2 files (28 + 15 tests)
- D1-client retry tests use vi.useFakeTimers (no more real backoff sleeps)
- Split search-command-dialog test into 2 files
- Coverage.skipFull=true (less reporter rendering)
- Use threads pool for vitest
- Default vitest env to node, mark 44 DOM-using tests jsdom
- Mark 49 pure-Node unit test files with @vitest-environment node
- L1 unit test wall-clock with coverage

### Fixed
- Reduce Playwright workers to 4 in CI
- Use jsdom environment for utils.test.ts (needs navigator)
- Add saveAndCloseEdit helper with retry for CI flaky saves
- Add retry with exponential backoff for transient D1 proxy errors
- Wait for TagPicker popover to close before clicking save
- Dismiss TagPicker popover before clicking save in E2E tests
- Increase timeouts and remove flaky assertions for CI
- Increase timeout for idempotency tests
- Use force click and increase timeouts for CI flaky tests
- Use dispatchEvent for save buttons and increase timeouts
- Increase timeouts for CI flaky tests (batch 2)
- Increase timeouts for CI flaky tests
- Use dispatchEvent for back button clicks in ideas.spec.ts
- Use force click and increase timeouts for CI stability
- Increase timeouts and wait for back button in ideas.spec.ts
- Add timeout to back navigation assertions in ideas.spec.ts
- Increase timeouts in ideas.spec.ts for CI stability

### Removed
- Remove unused jsdom devDep

## [v1.16.6] - 2026-04-21

### Changed
- Log session #111-#112 (vmThreads pool win)
- 'vmThreads' instead of 'threads'
- Log session #103-#110 (happy-dom switch wins)
- Switch jsdom -> happy-dom (47 files) + clipboard polyfill
- Esbuild target=esnext + legalComments=none in vitest config
- Document session #98-#102 wins and ideas backlog
- Replace user.click/clear with fireEvent in 5 component test files (~60 sites)
- Replace remaining user.type calls with fireEvent.change
- Log experiment 99
- Replace userEvent.type with fireEvent.change in search-command-dialog tests
- Add { interval: 5 } to all waitFor calls (52 sites, 6 files)
- Split inbox-triage.test.tsx into 2 files (28 + 15 tests)
- D1-client retry tests use vi.useFakeTimers (no more real backoff sleeps)
- Split search-command-dialog test into 2 files
- Coverage.skipFull=true (less reporter rendering)
- Use threads pool for vitest
- Default vitest env to node, mark 44 DOM-using tests jsdom
- Mark 49 pure-Node unit test files with @vitest-environment node
- L1 unit test wall-clock with coverage

### Fixed
- Reduce Playwright workers to 4 in CI
- Use jsdom environment for utils.test.ts (needs navigator)
- Add saveAndCloseEdit helper with retry for CI flaky saves
- Add retry with exponential backoff for transient D1 proxy errors
- Wait for TagPicker popover to close before clicking save
- Dismiss TagPicker popover before clicking save in E2E tests
- Increase timeouts and remove flaky assertions for CI
- Increase timeout for idempotency tests
- Use force click and increase timeouts for CI flaky tests
- Use dispatchEvent for save buttons and increase timeouts
- Increase timeouts for CI flaky tests (batch 2)
- Increase timeouts for CI flaky tests
- Use dispatchEvent for back button clicks in ideas.spec.ts
- Use force click and increase timeouts for CI stability
- Increase timeouts and wait for back button in ideas.spec.ts
- Add timeout to back navigation assertions in ideas.spec.ts
- Increase timeouts in ideas.spec.ts for CI stability

### Removed
- Remove unused jsdom devDep

## [v1.16.5] - 2026-04-20

### Added
- Add deleted field to CronHistoryEntry
- Upgrade /api/live to surety health check standard
- Add /api/live health check endpoint (#24)

### Changed
- Update testing doc with 100% L3 page coverage
- Add ideas.spec.ts Playwright E2E tests
- Add api-keys.spec.ts Playwright E2E tests
- Add lint-staged incremental lint details to G1 section
- Add --no-verify prohibition section to testing doc
- Split webhook.test.ts into GET + POST for L2 parallelism
- Migrate root L2 files to resetAndSeedUser (1 round trip)
- Split links.test.ts into links + links-post (L2)
- Split folders.test.ts into folders + folders-by-id (L2)
- L2 health-poll 1000ms→100ms
- Link-crud view-and-interact group describe.parallel
- Split tags-create.spec — 'assign existing' to its own file
- Cleanup unused seedTestUser imports + fix vitest 4 config shape
- Combine cleanup+seedUser into 1 D1 round trip
- Vitest L2 isolate=false
- Confirm baseline after revert (workers=8)
- Playwright workers=6→8
- Playwright workers=5→6
- Playwright workers=4→5
- Playwright workers=3→4
- Confirm workers=3 stability (no code change)
- Playwright workers=2→3
- Fix uploads.spec strict-mode flake (3 sites use .first())
- Worker + L2 + L3 sequential
- Parallelize L2/L3/Worker jobs, add Worker test coverage
- Record L3 experiment log
- Split tags.spec into create + filter (file-level parallel rebalance)
- Baseline confirm at workers=2 (post-prewarm-revert)
- Rewrite testing doc as quality system reference
- Bump Playwright workers from 1 to 2 (-41% wall time)
- Update L2 test gate from soft to hard in documentation
- 113 L3 tests serial, workers=1, dev mode (turbopack)
- Raise vitest coverage thresholds by ~5pp
- Add token invalidation + 429 rate-limit tests
- Add 429 trigger test that exhausts the per-key rate limit
- Add PATCH idempotency tests across links/tags/folders/ideas
- Log run #19: ideas-by-id PATCH split result
- Split ideas-by-id PATCH into separate file
- Split links-by-id PATCH into separate file
- Promise.all for seedApiKey calls in v1 test beforeAll
- Split links.test.ts into links + links-by-id (parallel files)
- Split ideas.test.ts into ideas + ideas-by-id (parallel files)
- Multi-statement SQL for cleanupTestData (1 round trip, was 9)
- Revert maxWorkers:16; keep default (more stable, slightly faster)
- Bump maxWorkers to 16 for L2 (all files in flight)
- Use RETURNING id in seed helpers (one D1 round trip per seed)
- Per-file user IDs in 5 root L2 test files; enable fileParallelism (4x)
- Baseline with real hook bench
- Fix live endpoint test to match current response shape
- Add URL validation and folderId null tests
- Extract URL protocol validation to shared utility
- Use shared validation utilities in routes
- Extract shared validation utilities
- Add unit tests for kvListKeys and kvBulkDeleteLinks
- Update autoresearch files with final results
- Use shared fixtures in ideas-viewmodel.test.ts
- Add makeUpload fixture, use shared fixtures in upload tests
- Use shared fixtures in more component tests
- Use shared fixtures in component tests
- Use shared fixtures in more test files
- Extract shared fixtures (makeLink, makeFolder, makeTag)
- Add targeted tests to push near-95% files over threshold
- Improve coverage for components/viewmodels to ≥95%
- Add tests for useInlineLinkEditViewModel and uncovered branches
- Add tests for fetchAndSaveScreenshot, KV sync, tagIds, and edge cases
- Add tests for uncovered methods and branches
- Add tests for uncovered functions
- Add tests for executeD1Batch and missing branches
- Add L3 browser E2E (Playwright) to CI pipeline (#18)
- Extract openInBrowser to shared utils
- Reuse shared resolveTagName from utils.ts

### Fixed
- Use D1_TEST_PROXY_* for proper test isolation
- Use D1_PROXY_URL secret for L2 API E2E
- Increase proxy timeout to 10s for cross-region reliability
- Replace last_insert_rowid() in createIdea with explicit ID
- Short-circuit folder UUID before fetching folders
- Strict positive-integer validation for idea IDs
- Wire folderId=null through web edit flow to clear folder
- Use strict regex for pagination params
- Return false from saveEdit when main update fails
- Only update state on successful API responses
- Allow explicit null for folder_id to clear folder
- Add URL protocol whitelist to updateLink
- Use strict integer parsing for pagination params
- Add missing createdAt to Tag fixtures
- Gate orphan deletion on successful write phase
- Return error flag from kvListKeys to signal failures
- Add compensating transaction for tag binding failures
- Avoid last_insert_rowid() in D1 batch for tag binding
- Retain dirty flag when orphan deletion fails
- Delete orphaned slugs during sync
- Simplify current page label to match basalt convention
- Apply basalt design compliance to IdeaCard and IdeaRow
- Migrate L3 controls from border-input/bg-input to basalt tokens (#21)
- Deduplicate failure message in openInBrowser
- Restore failure feedback for openInBrowser
- Unify input validation and JSON error handling (#5)
- Cache folder list to avoid duplicate fetches
- Validate idea IDs as positive integers
- Keep timeout active until response body is fully parsed
- Prevent command injection in browser open

### Removed
- Uploads.spec cleanup: DB-level delete to avoid race with overview.spec parallel seed
- Fix uploads.spec flakes: .first() on text assertions + wait for delete-button enabled
- Remove autoresearch artifacts
- Remove unnecessary setTimeout in beforeEach

## [v1.16.4] - 2026-04-20

### Added
- Add deleted field to CronHistoryEntry
- Upgrade /api/live to surety health check standard
- Add /api/live health check endpoint (#24)

### Changed
- Update testing doc with 100% L3 page coverage
- Add ideas.spec.ts Playwright E2E tests
- Add api-keys.spec.ts Playwright E2E tests
- Add lint-staged incremental lint details to G1 section
- Add --no-verify prohibition section to testing doc
- Split webhook.test.ts into GET + POST for L2 parallelism
- Migrate root L2 files to resetAndSeedUser (1 round trip)
- Split links.test.ts into links + links-post (L2)
- Split folders.test.ts into folders + folders-by-id (L2)
- L2 health-poll 1000ms→100ms
- Link-crud view-and-interact group describe.parallel
- Split tags-create.spec — 'assign existing' to its own file
- Cleanup unused seedTestUser imports + fix vitest 4 config shape
- Combine cleanup+seedUser into 1 D1 round trip
- Vitest L2 isolate=false
- Confirm baseline after revert (workers=8)
- Playwright workers=6→8
- Playwright workers=5→6
- Playwright workers=4→5
- Playwright workers=3→4
- Confirm workers=3 stability (no code change)
- Playwright workers=2→3
- Fix uploads.spec strict-mode flake (3 sites use .first())
- Worker + L2 + L3 sequential
- Parallelize L2/L3/Worker jobs, add Worker test coverage
- Record L3 experiment log
- Split tags.spec into create + filter (file-level parallel rebalance)
- Baseline confirm at workers=2 (post-prewarm-revert)
- Rewrite testing doc as quality system reference
- Bump Playwright workers from 1 to 2 (-41% wall time)
- Update L2 test gate from soft to hard in documentation
- 113 L3 tests serial, workers=1, dev mode (turbopack)
- Raise vitest coverage thresholds by ~5pp
- Add token invalidation + 429 rate-limit tests
- Add 429 trigger test that exhausts the per-key rate limit
- Add PATCH idempotency tests across links/tags/folders/ideas
- Log run #19: ideas-by-id PATCH split result
- Split ideas-by-id PATCH into separate file
- Split links-by-id PATCH into separate file
- Promise.all for seedApiKey calls in v1 test beforeAll
- Split links.test.ts into links + links-by-id (parallel files)
- Split ideas.test.ts into ideas + ideas-by-id (parallel files)
- Multi-statement SQL for cleanupTestData (1 round trip, was 9)
- Revert maxWorkers:16; keep default (more stable, slightly faster)
- Bump maxWorkers to 16 for L2 (all files in flight)
- Use RETURNING id in seed helpers (one D1 round trip per seed)
- Per-file user IDs in 5 root L2 test files; enable fileParallelism (4x)
- Baseline with real hook bench
- Fix live endpoint test to match current response shape
- Add URL validation and folderId null tests
- Extract URL protocol validation to shared utility
- Use shared validation utilities in routes
- Extract shared validation utilities
- Add unit tests for kvListKeys and kvBulkDeleteLinks
- Update autoresearch files with final results
- Use shared fixtures in ideas-viewmodel.test.ts
- Add makeUpload fixture, use shared fixtures in upload tests
- Use shared fixtures in more component tests
- Use shared fixtures in component tests
- Use shared fixtures in more test files
- Extract shared fixtures (makeLink, makeFolder, makeTag)
- Add targeted tests to push near-95% files over threshold
- Improve coverage for components/viewmodels to ≥95%
- Add tests for useInlineLinkEditViewModel and uncovered branches
- Add tests for fetchAndSaveScreenshot, KV sync, tagIds, and edge cases
- Add tests for uncovered methods and branches
- Add tests for uncovered functions
- Add tests for executeD1Batch and missing branches
- Add L3 browser E2E (Playwright) to CI pipeline (#18)
- Extract openInBrowser to shared utils
- Reuse shared resolveTagName from utils.ts

### Fixed
- Use D1_TEST_PROXY_* for proper test isolation
- Use D1_PROXY_URL secret for L2 API E2E
- Increase proxy timeout to 10s for cross-region reliability
- Replace last_insert_rowid() in createIdea with explicit ID
- Short-circuit folder UUID before fetching folders
- Strict positive-integer validation for idea IDs
- Wire folderId=null through web edit flow to clear folder
- Use strict regex for pagination params
- Return false from saveEdit when main update fails
- Only update state on successful API responses
- Allow explicit null for folder_id to clear folder
- Add URL protocol whitelist to updateLink
- Use strict integer parsing for pagination params
- Add missing createdAt to Tag fixtures
- Gate orphan deletion on successful write phase
- Return error flag from kvListKeys to signal failures
- Add compensating transaction for tag binding failures
- Avoid last_insert_rowid() in D1 batch for tag binding
- Retain dirty flag when orphan deletion fails
- Delete orphaned slugs during sync
- Simplify current page label to match basalt convention
- Apply basalt design compliance to IdeaCard and IdeaRow
- Migrate L3 controls from border-input/bg-input to basalt tokens (#21)
- Deduplicate failure message in openInBrowser
- Restore failure feedback for openInBrowser
- Unify input validation and JSON error handling (#5)
- Cache folder list to avoid duplicate fetches
- Validate idea IDs as positive integers
- Keep timeout active until response body is fully parsed
- Prevent command injection in browser open

### Removed
- Uploads.spec cleanup: DB-level delete to avoid race with overview.spec parallel seed
- Fix uploads.spec flakes: .first() on text assertions + wait for delete-button enabled
- Remove autoresearch artifacts
- Remove unnecessary setTimeout in beforeEach

## [v1.16.3] - 2026-04-13

### Added
- Add breadcrumb support for idea editor route
- Add /dashboard/ideas/[id] route
- Add IdeaEditorPage component
- Add useIdeaEditorViewModel hook
- Add MarkdownPreview component
- Add markdown rendering deps and shadcn scroll-area

### Changed
- Replace edit modal with dedicated editor page navigation
- Sync version to 1.16.1 for npm release

### Fixed
- Use icon-only buttons and proper skeletons for ideas pages
- Align ideas page layout with links-list pattern
- Resolve tag names for idea display instead of crashing on undefined

## [v1.16.2] - 2026-04-13

### Added
- Add breadcrumb support for idea editor route
- Add /dashboard/ideas/[id] route
- Add IdeaEditorPage component
- Add useIdeaEditorViewModel hook
- Add MarkdownPreview component
- Add markdown rendering deps and shadcn scroll-area

### Changed
- Replace edit modal with dedicated editor page navigation
- Sync version to 1.16.1 for npm release

### Fixed
- Use icon-only buttons and proper skeletons for ideas pages
- Align ideas page layout with links-list pattern
- Resolve tag names for idea display instead of crashing on undefined

## [v1.16.1] - 2026-04-13

### Added
- Add --yes flag to skip interactive confirmation
- Add D1 migration parity check to release preflight

### Changed
- Sync version to 1.16.0 to match root package.json
- Update ideas design doc to match actual createIdea implementation
- Add retrospective on D1 batch last_insert_rowid() pitfall

### Fixed
- Avoid last_insert_rowid() across multiple INSERTs in D1 batch

## [v1.16.0] - 2026-04-13

### Added
- Translate Ideas feature to Chinese "想法"
- Add --sort and --order options to list command

### Changed
- Add pre-release migration check to CLAUDE.md
- Sync version to 1.15.0 for npm release

### Fixed
- Add API Keys breadcrumb label and fix timestamp display

## [v1.15.0] - 2026-04-13

### Added
- Show link count in folders list
- Add link count to folders endpoint
- Add folder name column to list output
- Add --count flag to list for quick count
- Add --wide flag to list for full URL display
- Add folder/tag name resolution for all commands

### Fixed
- Add total count to links response for accurate --count
- Remove non-null assertion in search dialog test

## [v1.14.0] - 2026-04-13

### Added
- Show link count in folders list
- Add link count to folders endpoint
- Add folder name column to list output
- Add --count flag to list for quick count
- Add --wide flag to list for full URL display
- Add folder/tag name resolution for all commands

### Fixed
- Add total count to links response for accurate --count
- Remove non-null assertion in search dialog test

## [v1.13.2] - 2026-04-13

### Added
- Add zhe idea command with tag name resolution
- Add idea API client methods
- Add idea API types
- Add ideas to global search command dialog
- Add filterIdeas model utility with L1 tests
- Add /dashboard/ideas page
- Add IdeaCard and IdeaRow components
- Add useIdeasViewModel with tests
- Add ideas to DashboardServiceProvider
- Add Ideas to sidebar navigation
- Add /api/v1/ideas REST endpoints
- Add ideas:read and ideas:write API scopes
- Add idea CRUD server actions
- Add ScopedDB methods for ideas with atomic tag binding
- Add stripMarkdown utility
- Add ideas and idea_tags tables

### Changed
- Add ideas actions tests, exclude page components from coverage
- Mark ideas feature implementation complete
- Add tests for idea API client methods
- Update ideas feature status (steps 1-13 complete)
- Add L1 component tests for IdeaCard and IdeaRow
- Update component tests for ideas DashboardService
- Add L2 E2E tests for /api/v1/ideas endpoint
- Sync version to 1.13.0 for npm release

### Fixed
- Conditional prefetch and duplicate tag detection
- Remove root-level quick-add, fix single tag, restore delete confirm
- Display folder name instead of folder ID

## [v1.13.1] - 2026-04-13

### Added
- Add zhe idea command with tag name resolution
- Add idea API client methods
- Add idea API types
- Add ideas to global search command dialog
- Add filterIdeas model utility with L1 tests
- Add /dashboard/ideas page
- Add IdeaCard and IdeaRow components
- Add useIdeasViewModel with tests
- Add ideas to DashboardServiceProvider
- Add Ideas to sidebar navigation
- Add /api/v1/ideas REST endpoints
- Add ideas:read and ideas:write API scopes
- Add idea CRUD server actions
- Add ScopedDB methods for ideas with atomic tag binding
- Add stripMarkdown utility
- Add ideas and idea_tags tables

### Changed
- Add ideas actions tests, exclude page components from coverage
- Mark ideas feature implementation complete
- Add tests for idea API client methods
- Update ideas feature status (steps 1-13 complete)
- Add L1 component tests for IdeaCard and IdeaRow
- Update component tests for ideas DashboardService
- Add L2 E2E tests for /api/v1/ideas endpoint
- Sync version to 1.13.0 for npm release

### Fixed
- Conditional prefetch and duplicate tag detection
- Remove root-level quick-add, fix single tag, restore delete confirm
- Display folder name instead of folder ID

## [v1.13.0] - 2026-04-12

### Added
- Make PATCH /api/v1/links/:id transactional with D1 batch
- Add filters, inbox, folders, tags commands and enhanced update
- Add query/inbox/tag filters to GET /api/v1/links

### Changed
- Add regression tests for PATCH tag validation
- Skip flaky config test that reads real user config
- Sync version to 1.11.3

### Fixed
- Store expiresAt as milliseconds in PATCH batch
- Validate removeTags in PATCH /api/v1/links/:id
- Add mutual exclusion check for --inbox and --folder
- Read version from package.json instead of hardcoding
- Ensure atomic validation in PATCH /api/v1/links/:id
- Validate tag operations and screenshotUrl in PATCH endpoint
- Exclude cli/ from Next.js tsconfig

## [v1.12.0] - 2026-04-12

### Added
- Make PATCH /api/v1/links/:id transactional with D1 batch
- Add filters, inbox, folders, tags commands and enhanced update
- Add query/inbox/tag filters to GET /api/v1/links

### Changed
- Add regression tests for PATCH tag validation
- Skip flaky config test that reads real user config
- Sync version to 1.11.3

### Fixed
- Store expiresAt as milliseconds in PATCH batch
- Validate removeTags in PATCH /api/v1/links/:id
- Add mutual exclusion check for --inbox and --folder
- Read version from package.json instead of hardcoding
- Ensure atomic validation in PATCH /api/v1/links/:id
- Validate tag operations and screenshotUrl in PATCH endpoint
- Exclude cli/ from Next.js tsconfig

## [v1.11.3] - 2026-04-12

### Changed
- Document CLI version sync requirement in CLAUDE.md
- Bump version to 1.11.0 for npm release
- Refine CLI design login semantics and command naming
- Revise CLI design to align with API v1 and security model
- Add CLI design document (18-cli-design.md)

### Fixed
- Resolve exactOptionalPropertyTypes TypeScript errors
- 指定 l2-command 为 test:api，修复 L2 E2E 找不到脚本
- Fix localStorage mock for Node.js 25+

## [v1.11.2] - 2026-04-12

### Changed
- Document CLI version sync requirement in CLAUDE.md
- Bump version to 1.11.0 for npm release
- Refine CLI design login semantics and command naming
- Revise CLI design to align with API v1 and security model
- Add CLI design document (18-cli-design.md)

### Fixed
- Resolve exactOptionalPropertyTypes TypeScript errors
- 指定 l2-command 为 test:api，修复 L2 E2E 找不到脚本
- Fix localStorage mock for Node.js 25+

## [v1.11.1] - 2026-04-12

### Changed
- Document CLI version sync requirement in CLAUDE.md
- Bump version to 1.11.0 for npm release
- Refine CLI design login semantics and command naming
- Revise CLI design to align with API v1 and security model
- Add CLI design document (18-cli-design.md)

### Fixed
- Resolve exactOptionalPropertyTypes TypeScript errors
- 指定 l2-command 为 test:api，修复 L2 E2E 找不到脚本
- Fix localStorage mock for Node.js 25+

## [v1.11.0] - 2026-04-12

### Added
- Add webhook-to-apikey migration
- Add /api/v1/tags endpoints
- Add /api/v1/uploads endpoints
- Add /api/v1/folders endpoints
- Add /api/v1/links/[id] endpoint
- Add /api/v1/links endpoint
- Add API audit logging
- Add per-key rate limiting
- Add api-key auth middleware
- Add API keys management UI
- Add api-keys server actions
- Add api_keys CRUD to ScopedDB
- Add api_keys table migration
- Add api-key model with hash/verify

### Changed
- Fix API rate limit default to 100 req/min
- Fix API documentation to match implementation
- Mark Phase 5 as completed
- Update API documentation for v1 endpoints
- Update Phase 4 and 5 progress
- Mark webhook token endpoint as deprecated
- Update Phase 3 progress (all completed)
- Update Phase 3 progress (3.1, 3.2 completed)
- Separate api-keys db module for Edge Runtime compatibility
- Mark Phase 2 as completed
- Mark Phase 1 as completed
- Fix security vulnerabilities
- Add D1 Worker proxy migration documentation
- Exclude page/layout components from coverage calculation
- Migrate to nocoo/base-ci@v2026

### Fixed
- Clear env vars in beforeEach to avoid .env.local pollution
- Add index on api_keys.key_hash for auth performance
- Clarify webhook migration is two-step process
- Connect rate limiting to all v1 routes
- Replace non-null assertions with optional chaining

### Removed
- Remove unsupported enable-l3 input

## [v1.10.0] - 2026-04-04

### Added
- Add Worker D1 proxy client path
- Add /api/d1-query endpoint for D1 proxy
- Add test Worker config (wrangler.test.toml)

### Changed
- Add Folder CRUD E2E test
- Mark D1 proxy commits 1-8 complete, add deployment instructions
- Add D1 proxy endpoint L2 E2E test
- Add HARD GATE for D1 proxy in L2/L3 test harnesses
- Add proxy path unit tests
- Add D1 proxy handler tests
- Normalize UNIQUE errors, always return HTTP 200
- Narrow error preservation to UNIQUE only
- Hard gate tests, fix Playwright wiring, scope error sanitization
- Fix test wiring, error contract, and path
- Address security and isolation concerns
- Add Worker D1 Proxy design document

### Fixed
- Use word boundaries to avoid version false positives
- Fix hydration mismatch for viewMode
- Reduce proxy timeout to 3s (not 10s)
- Use timing-safe comparison for D1 proxy auth

### Removed
- Remove HTTP API fallback, use Worker proxy only

## [v1.9.4] - 2026-04-03

### Added
- Add missing Badge variants per B-4 spec
- Add Skeleton loading component

### Changed
- Add dev server to superset run config
- Extract Barcode to standalone component
- Extract GoogleIcon to standalone component
- Migrate ports 7005/17005/27005 → 7006/17006/27006

### Fixed
- Correct dark mode --input token per B-5 spec
- Add Tooltip for logout button in expanded view
- Correct osv-scanner config path to match actual filename

## [v1.9.3] - 2026-03-30

### Added
- Add fade-up entry animation with staggered delays

### Changed
- Standardize logo assets per basalt B-3 spec
- Upgrade dashboard to gen 2 context architecture (B-2 spec)
- Add mock INSERT fidelity rule to retrospective

### Fixed
- Update L3 Playwright selectors for current page structure
- Resolve button-in-button hydration error in CollapsibleNavGroup
- Add tabular-nums and font-display to stat card numbers
- Add aria-sort to storage-page sort controls
- Badge transparent border, font-medium, semantic tinted variants
- Remove card border/shadow anti-pattern, use bg-secondary base

## [v1.8.6] - 2026-03-29

### Changed
- Add .claude/ to gitignore
- Add createLink screenshotUrl and note coverage
- Restore R2 preview image URL in README

### Fixed
- Read note and screenshot_url from INSERT params in mock
- Add screenshot_url to public createLink INSERT SQL
- Add screenshot_url to ScopedDB.createLink INSERT SQL
- Update osv-scanner config path for v2
- Update transitive deps and migrate osv-scanner config to v2 format
- Use local image instead of R2 URL for README preview
- Replace real Cloudflare D1/KV UUIDs in audit doc with placeholders

## [v1.8.5] - 2026-03-27

### Added
- Add CI workflow using reusable bun quality gate
- Add unwrap() test utility for null-safe assertions

### Changed
- Record completed security fixes in remediation plan
- Re-enable no-non-null-assertion eslint rule
- Replace non-null assertions with unwrap() in all test files

### Fixed
- Stabilize flaky uploads and webhook Playwright tests
- Move GitHub preview image to public/ directory
- Replace real Cloudflare D1/KV IDs with placeholders in docs
- Require R2_PUBLIC_DOMAIN env var in tmp upload endpoint
- Reject non-http/https URLs in link creation and webhook API
- Use timing-safe compare and remove query-secret fallback in cron routes
- Make WORKER_SECRET mandatory and use timing-safe compare in record-click
- Update storage summary card label '状态' → '临时文件'
- Increase timeouts for CI environment
- Reference nocoo/ci for reusable workflow
- Use string values for boolean workflow inputs
- Remove non-null assertions from source code

## [v1.8.4] - 2026-03-24

### Added
- Add automated release script

### Changed
- Make release script portable across projects

### Fixed
- Remove non-null assertions in release script
- Only classify as Removed when commit type is ambiguous
- Remove hardcoded version in release script comment and exclude self from stale check
- Sync bun.lock with package.json

## [v1.8.3] - 2026-03-24

### Changed
- Enable `noUncheckedIndexedAccess` in tsconfig for stricter type safety
- Enable `exactOptionalPropertyTypes` in tsconfig
- Enable `noUnusedLocals` and `noUnusedParameters` in tsconfig
- Enable `noFallthroughCasesInSwitch` in tsconfig
- Upgrade G2 security gate from soft (advisory) to hard (blocking)

## [v1.8.2] - 2026-03-23

### Added
- Add `.gitleaks.toml` with allowlists for build artifacts, test mock keys, and doc placeholders
- Add `.osv-scanner.toml` ignoring GHSA-5f7q-jpqc-wp7h (Next.js PPR DoS, PPR not enabled)
- Add `apiPostWorker` HTTP helper for WORKER_SECRET Bearer auth in L2 tests
- Add `apiGetAuth` / `apiPostAuth` session auth helpers with CSRF cookie forwarding
- Add L2 test for `/api/auth/[...nextauth]` (CSRF, providers, session)
- Add D1 seed helpers for webhooks, folders, backy pull/push config

### Changed
- Upgrade L2 from 4/11 to 11/11 API endpoint coverage (55 tests, 9 files, real HTTP)
- Eliminate Phase 1/Phase 2 split — all L2 tests now run as real HTTP against dev server
- Upgrade G2 hooks from advisory to hard gate (block commit/push when tool is present)
- Serialize L2 test files (`fileParallelism: false`) to prevent cross-file seed race conditions
- Update pre-push hook to osv-scanner v2 syntax (`scan --config=`)
- Lowercase `testSlug()` output to match API `sanitizeSlug()` behavior

### Fixed
- Fix CSRF cookie not forwarded in session auth helper (MissingCSRF error)
- Fix WORKER_SECRET Bearer auth missing from record-click L2 tests (403)
- Fix webhook stats test FK constraint (create user before webhook)
- Fix auth session test to accept both `null` and `{}` from NextAuth

## [v1.8.1] - 2026-03-22

### Added
- Add dedicated Cloudflare test resources (D1 `zhe-db-test`, R2 `zhe-test`, KV `zhe-test`) for E2E isolation
- Add four-layer safety system for test environment isolation (env override → inequality check → defensive guard → `_test_marker` table)
- Add `.env.example` with all production and test environment variables
- Add `_test_marker` table as last-line-of-defense for D1 test database verification
- Add `ensure-tools.sh` for graceful tool availability check (gitleaks, osv-scanner)

### Changed
- Upgrade ESLint to strict TypeScript rules
- Upgrade quality system to L1+L2+L3+G1+G2 (typecheck, strict lint, gitleaks, osv-scanner)
- Split API E2E into two-phase architecture (Phase 1 in-process always runs, Phase 2 real HTTP soft gate)
- Move route handler tests from L1 to L2 for proper HTTP-level testing
- Move server action tests to `tests/integration/` directory

### Fixed
- Fix test environment isolation: L2/L3 E2E tests now use dedicated test resources instead of production
- Fix inline comment parsing in all 4 custom `.env` parsers (comments were treated as values)
- Fix Playwright globalTeardown safety check for same-process env override
- Fix D1 safety guard to prevent API E2E against production database
- Fix stale `.next/types` detection by comparing route file structure
- Fix `AdapterAccount` and `ExportedLink` type mismatches in tests

## [v1.8.0] - 2026-03-17

### Added
- Add KV native expiration on write — expired keys auto-deleted by Cloudflare KV
- Add Worker edge lookup via lightweight `/api/lookup` API on KV miss (replaces full origin forward)
- Add negative cache (Cache API tombstone, 60s TTL) for confirmed slug misses at the edge
- Add KV backfill with native expiration on lookup API hit
- Add `expiresAt` field to `/api/lookup` response for KV backfill completeness
- Add dirty flag delta sync for D1 → KV (skip sync when no mutations since last run)
- Add KV sync to Worker cron schedule (parallel with cleanup, every 30 min)
- Batch KV writes in link import (N HTTP calls → 1)
- Add sparkline charts to overview stat cards
- Add slide animation to mobile sidebar via Sheet component
- Apply DM Sans font-display to stat cards and page headings
- Collapse filter bar to popover on mobile

### Changed
- Replace hardcoded colors with semantic design tokens (Basalt design system)
- Consolidate radius values to 3 Basalt tokens
- Migrate native select to shadcn Select component
- Extract shared FeatureCard component from card pattern
- Use `--highlight` token for search match highlighting

### Fixed
- Move `markKVDirty()` to D1 mutation sites (not KV client success path) — prevents KV permanently stale on write failure
- Place negative cache check after KV lookup — freshly-created slugs no longer masked by stale tombstone
- Forward expired KV hits and lookup misses to origin for real 404 page (not plain text)
- Include native expiration in Worker KV backfill path
- Restore label-control association for Radix Select triggers
- Align alert-dialog animation duration with dialog (200→150ms)
- Use unique id for sparkline gradient to avoid DOM id collision
- Speed up animations and replace hardcoded dark mode backgrounds
- Remove extraneous double spaces in sheet.tsx class strings

## [v1.7.2] - 2026-03-15

### Added
- Adopt Next.js file-based metadata convention with OG image and favicon.ico

### Changed
- Upgrade React and React DOM to 19.2.4
- Upgrade Next.js and eslint-config-next to 15.5.12
- Upgrade vitest 3→4, @vitest/coverage-v8 4, @vitejs/plugin-react 5
- Upgrade @aws-sdk/client-s3 and s3-request-presigner to 3.1003.0
- Upgrade lucide-react to 0.577.0, tailwind-merge to 3.5.0, url-metadata to 5.4.3
- Upgrade devDependencies (eslintrc, types, autoprefixer, drizzle-kit, eslint, lint-staged, postcss)
- Extract duplicate `rowToXxx` mappers to shared `lib/db/mappers.ts` module
- Rewrite and fix all project documentation (architecture, features, database, testing, deployment, contributing)

### Fixed
- Fix stale comment in `kv/sync.ts`
- Flush fire-and-forget microtasks in xray E2E test beforeEach (vitest 4 compat)

### Removed
- Remove dead `getLinksByUserId`, `deleteLinkById`, `updateLink` from `lib/db/index.ts`
- Remove dead `getAnalyticsByLinkId`, `getAnalyticsStats` from `lib/db/index.ts`
- Remove dead `getTweetCacheByIds` from `lib/db/index.ts`
- Remove dead `buildRecordClickUrl` from `lib/analytics.ts`
- Remove dead `kvGetLink` from `lib/kv/client.ts`
- Remove unused type exports from schema and constants
- Remove sensitive resource IDs from tracked files

## [v1.7.1] - 2026-03-05

### Added
- Add note, screenshot URL, and tags fields to create link dialog — parity with the inline edit mode on link cards

## [v1.7.0] - 2026-03-05

### Added
- Temporary file upload endpoint `POST /api/tmp/upload/[token]` — upload files to R2 `tmp/` prefix via webhook token auth, 10 MB max, returns download URL
- Cleanup cron route `POST /api/cron/cleanup` — delete tmp files older than 30 min (based on filename timestamp), triggered every 30 minutes by Worker cron
- Worker `scheduled` handler — cron trigger calls origin `/api/cron/cleanup` with Bearer auth for periodic tmp file cleanup
- Tmp upload URL display with copy button on webhook dashboard page
- Tmp upload curl example in webhook usage docs
- AI agent prompt includes tmp upload endpoint documentation when token is configured
- Tmp storage card on storage management page showing file count and total size
- `tmp-storage` model with `extractTimestampFromKey()`, `findExpiredTmpKeys()`, `computeTmpStats()` pure functions

### Changed
- Rename `/api/webhook/[token]` to `/api/link/create/[token]` for clarity
- Replace "状态" summary card with "临时文件" card on storage page

### Removed
- Remove unused `executeD1Batch` from d1-client

## [v1.6.3] - 2026-03-03

### Fixed
- Fix click analytics silently failing since v1.6.1: D1 REST API `/query` endpoint does not support parameterized multi-statement batches, so `recordClick` INSERT+UPDATE must be two separate queries
- Fix click source tagging (`worker` vs `origin`) never being persisted — all clicks showed as origin in Dashboard trend chart

## [v1.6.2] - 2026-03-03

### Added
- Unit tests for health, lookup, and record-click route handlers (L1 gap fill)
- BDD E2E specs for data management, storage, backy, and xray pages (L4 gap fill)
- API E2E tests for live, worker-status, and sync-kv endpoints (L3 gap fill)
- Coverage threshold enforcement in pre-commit hook

### Changed
- Rename `tests/e2e` to `tests/api` for accurate naming
- Migrate Playwright E2E port from 17005 to 27005
- Align pre-push hook with four-layer test architecture (L3 only; L4 now on-demand)
- Align all docs to reflect four-layer test architecture

### Fixed
- Preserve UNIQUE constraint error in D1 HTTP error path for duplicate detection
- Resolve strict mode and locator issues in E2E specs (webhook, uploads)
- Clean up leftover uploads in E2E to prevent cross-spec data pollution

## [v1.6.1] - 2026-03-02

### Added
- Webhook `note` parameter: optional bookmark note (max 500 chars) passed through to `createLink`
- OpenAPI 3.1 specification replaces custom documentation format in GET `/api/link/create/[token]` response
- AI Agent Prompt block on webhook settings page with copyable prompt for AI agents to discover and use the webhook API via GET schema discovery
- Backy pull webhook for remote backup trigger via `POST /api/backy/pull`
- Delta sync for KV cron: skip D1 query and KV write when nothing changed since last sync
- Stale-while-revalidate caching for overview page
- Cron history pagination (4 entries per page)
- Playwright E2E tests: webhook management UI (10), upload UI (10), overview page (8), tag UI (9), data import/export (24), Cmd+K search (9), folder CRUD (29), webhook API (17), 404 page and link expiration (9), Backy backup (30), Xray Twitter (37) — 192 new E2E scenarios total

### Changed
- Simplify pull webhook to key-only authentication (remove secret from DB schema, viewmodel, and UI)
- Simplify dashboard KV cache section and remove cron history UI
- Remove cron sync dirty flag, simplify KV architecture
- Add `data-testid` attributes to webhook, upload, overview, and tag UI components for E2E testing

### Fixed
- Use `X-Real-Host` header to prevent Railway overwriting public hostname in reverse proxy
- Click trend chart fills full card height via flex layout
- Count legacy `NULL`-source analytics rows as origin in click trend
- Use fixed pixel height for click trend chart to prevent Recharts -1 sizing
- Kill leftover process on Playwright E2E port before Playwright E2E in pre-push hook
- Fix `createLink` INSERT SQL missing `note` column in both unscoped and scoped DB functions

## [v1.6.0] - 2026-03-01

### Added
- Click source tagging: analytics records now include `source` field (`'origin'` for middleware, `'worker'` for Cloudflare Worker edge KV)
- 3-line click trend chart on Overview dashboard showing total clicks, worker (edge) clicks, and origin (middleware) clicks with gradient fills

### Changed
- `ClickTrendPoint` model extended with `origin` and `worker` breakdown fields
- Click trend chart fills full card height with responsive `min-h-[200px]`
- Worker sends `source: 'worker'` in `/api/record-click` payload; middleware passes `source: 'origin'` to `recordClick()`

## [v1.5.1] - 2026-03-01

### Fixed
- Worker health section showing empty data in production due to `instrumentation.ts` not being included in Next.js standalone output (turbopack omits instrumentation chunks)

### Changed
- Replace `instrumentation.ts` startup hook with on-demand KV sync in `getWorkerHealth` server action — when cron history is empty (first dashboard visit after deploy), triggers `performKVSync()` inline and returns fresh data
- Remove `instrumentation.ts` and its test file entirely; revert Dockerfile to clean state

## [v1.5.0] - 2026-03-01

### Added
- Cloudflare KV HTTP client for edge redirect caching (`lib/kv/client.ts`)
- KV sync wired into link create, update, delete, import, and webhook paths (fire-and-forget)
- Cron endpoint (`/api/cron/sync-kv`) for full D1-to-KV sync every 15 minutes
- Manual D1-to-KV sync CLI script (`scripts/sync-kv.ts`)
- Cloudflare Worker (`zhe-edge`) as transparent proxy with KV edge redirects, geo header mapping, and cron trigger
- Worker health section on Overview dashboard: last sync time, KV key count, sync success rate, and cron history table
- `/api/worker-status` auth-protected route returning derived worker health
- In-memory circular buffer (`lib/cron-history.ts`) for cron invocation history (max 50 entries)
- `WorkerHealthStatus` model with `deriveWorkerHealth()` and `formatRelativeTime()` pure functions

### Changed
- Unify `CRON_SECRET` and `INTERNAL_API_SECRET` into single `WORKER_SECRET` for all Worker-to-origin authentication
- `/api/record-click` now uses `Authorization: Bearer` header pattern (was `x-internal-secret`)
- DNS architecture: `zhe.to` → Cloudflare Worker Route, `origin.zhe.to` → Railway origin

### Fixed
- 5s timeout on D1 HTTP fetch to prevent Cloudflare 524 gateway timeouts
- Server Actions CSRF: use browser origin domain (`zhe.to`) in `allowedOrigins`, not `x-forwarded-host`
- D1 REST API batch format: semicolon-joined SQL with nested params array
- Worker sets `X-Forwarded-Host` to prevent Railway host override

## [v1.4.4] - 2026-02-28

### Added
- Folder/tag filter bar on "全部链接" page with folder single-select, tag multi-select (AND intersection logic), active tag badges, and clear button
- 11 filter bar tests covering folder dropdown, tag multi-select, intersection, clear, and combined filtering
- Basalt 24-color palette for tag badges with FNV-1a hash-based color assignment

### Changed
- Shrink header buttons (refresh, create link) to icon-only `h-7 w-7`, matching view-toggle size
- Merge header into single row: title, link count, filter dropdowns, view toggle, and action buttons all inline
- `LinkFilterBar` renders as Fragment instead of wrapper div for flexible parent layout

## [v1.4.3] - 2026-02-27

### Added
- `executeD1Batch()` function in D1 client for batching multiple SQL statements into a single HTTP request
- Shared `getD1Headers()` and `getD1Credentials()` helpers in D1 client
- HTTP keep-alive headers (`Connection: keep-alive`) for D1 client requests
- In-memory LRU cache for slug lookups in middleware (1000 entries, 60s TTL) to reduce D1 round-trips

### Changed
- Replace in-memory aggregation in `getOverviewStats()` with 9 parallel SQL-level queries using `COUNT(*)`, `SUM()`, `GROUP BY`, and `ORDER BY`
- Batch `recordClick()` INSERT + UPDATE into a single `executeD1Batch()` call instead of two sequential HTTP requests
- Pre-group `linkTags` by `linkId` in `LinksList` and `InboxTriage` parent components, eliminating O(N×M) per-card `.filter()` on every render

### Fixed
- Resolve public origin from `x-forwarded-*` headers in webhook route

## [v1.4.2] - 2026-02-26

### Changed
- Simplify `/api/live` to pure liveness probe — remove D1 database query for faster, dependency-free health checks

## [v1.4.1] - 2026-02-26

### Fixed
- Return `deletedKeys` from `cleanupOrphanFiles` to prevent UI desync when some keys are skipped
- Allow retry on batch metadata refresh failure and add `.catch()` to prevent unhandled promise rejection in `useAutoRefreshMetadata`
- Add 500-item upper bound to `batchRefreshLinkMetadata` to prevent unbounded input
- Add 5s AbortController timeout to `pushBackup` inline history fetch to prevent hanging requests

## [v1.4.0] - 2026-02-26

### Added
- Enhanced search dialog with rich UI, favicon, keyword highlights, and empty state
- `highlightMatches` utility with empty query guard for search filtering
- Unit tests for storage actions, dashboard actions, xray actions (including `fetchTweet`), R2 client (`listR2Objects`, `deleteR2Objects`), xray viewmodel, xray page, storage page, and storage route — all from 0% to covered
- Retrospective lessons for HighlightText DOM splitting and eslint-disable placement

### Changed
- Switch auth session strategy from `database` to `jwt` to eliminate per-request D1 HTTP calls for session validation, addressing p99 response time spikes
- Simplify search card layout with slug-only display, clickable folder, and merged meta row
- Replace EditLinkDialog with inline edit mode in inbox-triage and links-list
- Reduce meta row icon sizes to 9px for visual consistency
- Update search dialog tests for HighlightText DOM splitting

### Removed
- Unused draft state from `useInboxViewModel`
- Dead code: `edit-link-dialog.tsx` and its test (replaced by inline edit)
- Unused D1 debug script, PWA icons, `package-lock.json`, `vercel.json`
- Unused exports: `D1Response` type, chart palette exports, `BackyPushResult` interface, type exports from `models/types.ts`

### Fixed
- Use href selector for create-link E2E test (title may be enriched)
- Use input selector for note field in E2E edit test
- Update E2E tests for inline edit mode (no more dialog)
- Resolve lint warning and test collision in link-card after inline edit refactor

## [v1.3.1] - 2026-02-26

### Added
- Dashboard performance optimization (8 phases): unified auth helpers with `cache()` wrap, merged provider actions into single `getDashboardData()` call, SSR prefetch for 6 dashboard routes, batch metadata refresh, loading skeleton for page transitions
- Discord bot integration: model, actions, viewmodel, config page, webhook route, gateway route with cron-based WebSocket listener
- LinkCard children slot for extensibility
- Dockerfile and standalone output for Railway deployment

### Changed
- Reduce unnecessary dashboard context subscriptions (webhook, folders, sidebar, search dialog)
- Inline backy history on push success, skip refresh on failure
- Avoid full re-scan after storage cleanup (local state update with `computeSummary`)
- Simplify overview stats assignment (direct `setStats` instead of field-by-field copy)
- Replace InboxItem with LinkCard in inbox triage
- Centralize version via `APP_VERSION`, eliminate hardcoded fallbacks
- Remove Chat SDK integration and Bot page (replaced by webhook-based approach)
- Remove 4 unused radix-ui dependencies and dead context-menu component
- Remove debug logging from bot and webhook route

### Fixed
- Batch metadata refresh to eliminate N+1 per-card auto-fetch (50 links = 1 auth + 1 batch query instead of 50 auth + 150 queries)
- Await gateway listener promise directly instead of using `after()`
- Externalize zlib-sync for Vercel serverless compatibility
- Change gateway cron to daily (Vercel Hobby plan limitation)

## [v1.3.0] - 2026-02-25

### Added
- Xray bookmarks page with masonry layout and one-click link creation
- Sidebar reorganization into "系统集成" group with Backy, Xray, and file upload pages

### Changed
- Refactor xray actions: extract `xrayFetch()`, `buildCachePayload()`, `updateLinkFromTweet()` helpers to eliminate 4x duplicated fetch calls, 2x duplicated cache payloads, and 3x duplicated metadata/screenshot blocks
- Use masonry layout for bookmarks with inline add button
- Use white background for tweet cards instead of theme-dependent grey

### Fixed
- Auto-refresh backy history on mount and after push
- Restore correct `@radix-ui/react-scroll-area` version (1.2.10)
- Remove dead code: `clearResult`, `clearTestResult`, `clearPushResult`, `tweetToLinkMetadata`, unused `tweetId` return field
- Fix save button showing double icons during loading
- Fix redundant history conditional check
- Simplify MediaGrid ternary, merge UrlMode import, fix template literal

## [v1.2.2] - 2026-02-25

### Added
- Xray API page for tweet content fetching with media, quoted tweets, and preset URL selection
- Tweet cache system with D1 schema, migration, CRUD operations, and auto-integration into link creation and metadata refresh
- Auto-upload tweet images to R2 as link preview screenshots
- Backy remote backup feature: config, connection test, push, and history UI on data management page
- Backy server actions, viewmodel, and model with types, validation, masking, and tag builder
- Backy settings columns migration on user_settings table
- Webhook HEAD handler and enhanced GET with multi-method documentation
- Webhook stats types for richer endpoint responses
- Shared link UI components: DeleteLinkDialog, TagBadge, TagPicker, CopyUrlButton
- Shared `useLinkMutations` hook for unified tag query and mutation operations
- Link enrichment strategy pattern decoupling Twitter-specific logic from core CRUD
- Deterministic `tagColorFromName()` hash for name-based tag coloring
- Enhanced backup format with schema version, full link fields, and link-tag associations
- BackyPushDetail type with timing and request metadata

### Changed
- Refactor inbox-triage, link-card, and edit-link-dialog to use shared components (-334 lines)
- Refactor all tag UI to name-based coloring, fix search-command-dialog, inline list-mode tags
- Refactor tweet card: inline original tweet link, constrain max-width, preserve full image aspect ratio
- Split settings page into separate data-management and webhook pages
- Rename storage title and remove card width constraints
- Align backy UI with surety design system
- Rewrite README to reflect current project state

### Fixed
- Simplify tweet metaTitle to '@username posted on x.com'

## [v1.2.1] - 2026-02-23

### Changed
- Refine versioning workflow in CLAUDE.md: add version references checklist, default patch bump, display format convention (`v`-prefixed), and step-by-step release instructions

## [v1.2.0] - 2026-02-23

### Added
- Storage management page (`/dashboard/storage`) with R2 and D1 usage overview
- Orphan file detection — identify R2 objects not referenced by any D1 record
- Batch orphan cleanup with server-side double-validation before deletion
- Multi-select checkboxes with "select all orphans" capability
- R2 file list with CDN open button (`https://s.zhe.to/{key}`)
- Sort controls for R2 files by upload time and file size
- Summary cards showing total storage, database status, orphan count, and health
- D1 table stats with row counts
- `listR2Objects` and `deleteR2Objects` operations in R2 client
- `warning` and `success` badge variants
- Checkbox UI component (shadcn)

## [1.1.0] - 2026-02-23

### Added
- Fixed preview image for GitHub repository pages — all `github.com/{owner}/{repo}` URLs use a unified screenshot instead of per-link fetching
- On-demand preview fetch via toast-driven UI (replaced auto-screenshot)
- Refresh button in inbox header
- Playwright E2E test infrastructure with D1 global setup/teardown
- Playwright specs for landing, auth guard, navigation, and link CRUD
- Three-layer test coverage: page route tests, component interaction tests, and model unit tests

### Changed
- Unify link card display logic across list and grid modes (favicon, title, note, description, thumbnail)
- Replace raw URL display with clickable title and copy button
- Move screenshot fetch to server action to avoid CORS blocking
- Grid mode meta row now shows slug, click count, and date consistently

### Fixed
- Restore slug display in grid mode meta row
- Return final redirect URL from screenshot.domains for reliable server-side download
- Isolate E2E tests on dedicated port to avoid dev server conflicts
- Use platform-aware modifier key for Cmd+K test
- Harden E2E credentials provider with email pin and production guard
- Use else-if in session callback to prevent id overwrite

## [1.0.0] - 2026-02-20

### Added
- Short link creation with auto-generated and custom slugs
- Click analytics tracking with device, browser, and referrer breakdowns
- Dashboard with overview stats, click trends, and top links
- Folder system for organizing links with sidebar navigation
- Tag system with color-coded badges and link-tag associations
- Inbox triage view for uncategorized links with inline editing
- File upload with drag-and-drop, R2 storage, and presigned URLs
- PNG-to-JPG auto-conversion with configurable quality
- Link editing dialog with slug, tags, notes, and screenshot URL
- Search command dialog (Cmd+K) with meta, note, and tag search
- Preview style setting (screenshot vs favicon) per user
- Auto-fetch metadata (title, description, favicon) for new links
- Screenshot proxy through R2 for permanent URLs
- Webhook support for external integrations
- Health check (`/api/health`) and liveness probe (`/api/live`) endpoints
- Auth.js authentication with D1 adapter
- Row-level security via ScopedDB
- MVVM architecture with models, viewmodels, and hooks
- Three-layer test suite: unit, component (RTL), and E2E
- Git hooks via husky: pre-commit (UT + lint-staged), pre-push (full test + lint)
- Basalt design system with dark/light theme toggle
- Badge-style login page with themed logo
- Responsive sidebar with collapsed/expanded modes and mobile overlay

### Security
- SSRF defense on screenshot save with protocol whitelist, timeout, and size limit
- R2 key ownership validation to prevent cross-user deletion
- D1 error message sanitization to prevent internal detail leakage
- TOCTOU race elimination in link import via UNIQUE constraint handling

### Performance
- SQL-based analytics aggregation (replaced JS loops)
- Singleton EditLinkDialog (eliminated per-card instances)
- React.memo on LinkCard to skip unnecessary re-renders
- Dual-context split for DashboardService (state vs actions)
- COUNT(1) query for slug existence check
- Composite indexes for analytics aggregation and upload listing
