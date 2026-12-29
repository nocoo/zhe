# Zhe

Short links, bookmarks, ideas, tasks, and personal integrations across a Next.js web app, Cloudflare edge Worker (`worker/`), and Node/Python CLI (`cli/`, `@nocoo/zhe`).
Docs: [README](README.md) · [Docs Index](docs/README.md) · [Architecture](docs/01-architecture.md) · [Testing](docs/05-testing.md) · [Design Tokens](docs/22-design-tokens.md) · [Operations](docs/29-maintainer-operations.md) · [Local Envs](docs/33-local-environments.md) · [jp4 Topology](docs/34-jp4-migration.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Install all three lockfiles separately: root, `worker/`, and `cli/` (`git config core.hooksPath .githooks` activates native hooks).
- Local dev: `bun run dev` serves `https://zhe.dev.hexly.ai` (`127.0.0.1:7006`, Demo default via Worker); `bun run demo:reset` resets stopped Demo only.
- Tooling: Bun 1.5.0 native (`bun check --no-script`, `bun lint --no-script --max-warnings=0`, `bun fmt --check --no-script`, `bun test`); root retains `typescript` solely for `next build`, `cli/` retains `typescript` solely for per-file Node ESM + `.d.ts` `build` (`eagle-worker.js` / `opencli.js` fork by module URL), and `Dockerfile` is pinned to `oven/bun:1.5.0`.
- Coverage & tests: `bun run test:unit:coverage` uses `--isolate` + lazy `@testing-library/react/pure` `cleanup` in `tests/setup.ts`; `tests/api` runs unpreloaded real HTTP via `cf dev --mode test` D1/KV/R2, migrations, and cleanup.
- Worker (`worker/`): uses Cloudflare CLI (`cf@1.0.0`) + `worker/cloudflare.config.ts` + `@cloudflare/vite-plugin@2.0.0`; run `cf dev`, `cf workers types` (`.cloudflare/types/index.d.ts`), `cf build` (Build Output v1 in `worker/.cloudflare/output`), `cf deploy --prebuilt --dry-run`, and `cf d1 query <DATABASE_UUID>` for remote D1 queries.
- Stale `.next-test/types` after route deletions breaks `bun run typecheck`; delete `.next-test/types` and re-run.

## Invariants

- Auth & tenancy: enforce auth, tenant ownership, and server-only creds across Next.js, Worker, and CLI; never allow client-controlled ownership.
- Edge Worker (`zhe-edge`): resolves short-link redirects, 404s, click analytics, and KV writes at edge; sync `RESERVED_PATHS` (`lib/constants.ts`, `worker/`).
- Data & migrations: set cache invalidation/dirty flags at D1 mutation sites; apply schema migrations before dependent releases and mirror fixups in tests.
- UI & Basalt 3: keep routes thin (`viewmodels/`/`models/` own logic); reuse Basalt 3 primitives and contract tests ([design tokens](docs/22-design-tokens.md)).
- Versioning: bare SemVer lives in root `package.json` only (`APP_VERSION`, `v` UI prefix); sync `cli/package.json` only on `@nocoo/zhe` releases.
- Releases: `bun run release` (approval); CD deploys to jp4 via [pipeline.yml](.github/workflows/pipeline.yml) ([ops](docs/29-maintainer-operations.md)).
- Liveness: For `/api/live` and monitoring setup, use `system1-live` (`D` class Docker origin with 2,000 ms D1 proxy deadline; `zhe-edge` Worker is manual deploy).
- jp4 host: preserve `origin.zhe.to`; never alter DNS, TLS, or shared Caddy without approval; validate and hot-reload Caddy, never restart.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml), `base-ci v2026.29` `bun-check` / `bun-lint-fmt` / `bun-test`, invoked by [pipeline.yml](.github/workflows/pipeline.yml), `quality / Z1: Gate` required on `main`).

- `L1`: `lcov_gate.ts` enforces aggregate `>=90%` lines/functions + `source-globs` unimported check (web logic excl. views/shells/editor VM + type-only `models/ai-github-analysis.ts`; CLI excl. `src/index.ts`, `src/commands/**`; Worker excl. `local-resources.ts`).
- `Bun LCOV / lint gaps`: `bun test --coverage` emits no `BRF`/`BRH` branch records (branches `N/A`), ignores `/* v8 ignore */`, and omits unimported files (caught by `source-globs`); `bun lint` omits Biome's `css/*`, `html/*`, `performance/noDelete`, and `security/noSecrets` (covered by G1 `gitleaks`).
- `L2 Runtime`: `N/A` in CI (covered by `L3: Integration`); `P1`: Linux container smoke (`@nocoo/zhe` consumer smoke `planned`).
- `planned`: `L2` endpoint inventory, `L4` CLI workflows, `G2` CLI/Worker lockfiles; `manual`: docs/migration review ([testing](docs/05-testing.md)).
- Local hooks: `.githooks/pre-commit` runs web/cli/worker `fmt`/`lint`/`check`/`L1` in an index snapshot + staged `gitleaks`; `.githooks/pre-push` runs `bun run test:api` + root `osv-scanner`.

## Skills

- `zhe-cli` ([SKILL.md](cli/skills/zhe-cli/SKILL.md)): shipped CLI skill (`zhe --skill`); keep synchronized when CLI commands, flags, or REST APIs change.

## Resources & Isolation

| Lane  | Endpoint / State                                                                                 | Boundary                                                                                |
| ----- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| Dev   | `https://zhe.dev.hexly.ai` -> `127.0.0.1:7006`, `.next-local`, `.demo-storage`                   | Daily local UI (Demo default); keep running server; never run tests here                |
| Tests | L2 `:17006`, L4 `:27006` (`ZHE_TEST_APP_PORT`), `.next-test/<uuid>`, `.test-storage/runs/<uuid>` | Isolated local `cf dev --mode test` D1/KV/R2 + prod migrations; never target Production |
| Prod  | `https://zhe.to` -> `zhe-edge` -> `origin.zhe.to` -> Caddy -> `zhe-app` (jp4)                    | Read-only checks unless deploy is authorized; secrets in `/data/zhe/.env.runtime`       |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
