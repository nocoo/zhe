# 部署与配置

本文档描述 Zhe 的生产部署架构和配置细节。

> 返回 [README](../README.md)

> The [origin migration](34-jp4-migration.md) is complete: `zhe-app` runs on jp4
> behind Caddy and is published only through `origin.zhe.to`. Docker CD, runtime
> variables and acceptance are governed by the pinned shared workflow.

## 部署架构

```
用户请求 (zhe.to/abc)
   │
   ▼
Cloudflare CDN
   │
   ▼
zhe-edge Worker (Cloudflare Workers)
   │
   ├── KV 命中 → 307 重定向 + ctx.waitUntil(原生 D1 分析)
   │
   ├── KV 未命中 → 原生 D1 查询
   │                 ├── 命中 → 回填 KV + 307 重定向 + 分析
   │                 └── 未命中 / 过期 → 边缘渲染 404（不回源）
   │
   ├── 保留路径 / /dashboard → 转发到源站 (origin.zhe.to → Caddy → zhe-app)
   │
   ├── Cloudflare D1 (SQLite) ← 数据持久化（经 Worker D1 代理）
   ├── Cloudflare KV ← 边缘缓存（slug → URL 映射，经 Worker KV 代理同步）
   ├── Cloudflare R2 (S3 兼容) ← 文件存储（预签名 URL 直传）
   │
   └── 定时任务 (*/30 * * * *) → POST /api/cron/cleanup → 清理过期临时文件与 R2 删除队列
```

## 应用容器 (jp4)

Zhe 的 Next.js 应用以单个 Docker 容器运行在 jp4 的 `/data/zhe`，由共享 Caddy 暴露为 `origin.zhe.to`。

### Dockerfile

四阶段构建：Bun 装依赖，Node 执行 Next.js standalone 构建后由 Bun 1.5 AOT 编译成单二进制，最终运行于 `gcr.io/distroless/cc-debian13:nonroot`。

| 阶段      | 基础镜像                             | 内容                                                                                                      |
| --------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `deps`    | `node:26.15.1-bookworm-slim` + `bun` | `bun install --frozen-lockfile` 安装依赖                                                                  |
| `builder` | `node:26.15.1-bookworm-slim` + `bun` | `node …/next build` 生成 standalone，随后 `bun build --compile --aot --trim` 封箱为 `/app/zhe`            |
| `runtime` | `gcr.io/distroless/cc-debian13:nonroot` | 仅包含 `/app/zhe`（UID `1000:1000`），通过 `--healthcheck`/`--version`/`--server-actions` 暴露运维子命令 |

> **为何 `next build` 仍用 Node**：Bun 在 `next build` 收尾阶段存在崩溃风险；先由 Node 完成构建，再用 Bun 1.5 AOT 将 `server.js`、`.next/server/**/*.js` 与静态资源打包为单二进制，两阶段解耦且不依赖运行时 `node`/`sharp`。

运行时环境变量：

| 变量       | 值           |
| ---------- | ------------ |
| `NODE_ENV` | `production` |
| `PORT`     | `7005`       |
| `HOSTNAME` | `0.0.0.0`    |

`deploy/compose.yaml` 把容器端口 7005 发布到 `127.0.0.1:17006`，只监听回环地址；外部流量一律经 Caddy 与 Worker。

### 部署与回滚

- 成功 main CI 触发固定的 `nocoo/base-ci` Docker CD 工作流：构建并推送 `ghcr.io/nocoo/zhe`，再按 digest 拉到 jp4 的 `/data/zhe` 重启容器。
- CD 先做私有源站验收（镜像 digest、OCI source revision、版本、`/api/live` no-store 健康、静态资源、未认证 401），再按 `DEPLOY_URL`、`DEPLOY_ORIGIN_MARKER` 做公共验收。
- 回滚只能恢复已记录的 digest（`.base-ci-releases/<SHA>.json`），不使用 `latest`，也不重新构建。

### Next.js 配置

`next.config.ts`：

| 配置项                                      | 值                     | 说明                                                                                                                  |
| ------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `output`                                    | `standalone`           | Docker 部署所需的独立输出模式                                                                                         |
| `images.unoptimized`                        | `true`                 | 关闭服务端 `/_next/image` 优化，去除运行时 `sharp`/`libvips` 依赖                                                     |
| `cacheMaxMemorySize`                        | `0`                    | 全站动态走 D1/Worker，关闭 50 MB 默认 ISR 内存缓存并支持只读根盘运行                                                  |
| `allowedDevOrigins`                         | `["zhe.dev.hexly.ai"]` | 开发环境允许的来源                                                                                                    |
| `experimental.serverActions.allowedOrigins` | `["zhe.to"]`           | 前面的反向代理把 `x-forwarded-host` 改写成 `origin.zhe.to`，与浏览器 `Origin`（`zhe.to`）不一致，需显式信任浏览器域名 |
| Webpack/Turbopack alias                     | 替换 polyfill 为空模块 | 目标浏览器原生支持所有 polyfill，节省 ~11 KiB                                                                         |

## Cloudflare Worker (zhe-edge)

独立项目，位于 `worker/` 目录，作为 `zhe.to` 的全透明反向代理。

### Worker 配置

`worker/wrangler.toml`：

| 配置项      | 值                           |
| ----------- | ---------------------------- |
| Worker 名称 | `zhe-edge`                   |
| KV 绑定     | `LINKS_KV`                   |
| 定时任务    | `*/30 * * * *`（每 30 分钟） |
| 兼容日期    | `2025-01-01`                 |

### Worker Secrets

通过 `wrangler secret put` 设置：

| Secret            | 用途                                               |
| ----------------- | -------------------------------------------------- |
| `ORIGIN_URL`      | 源站地址 `https://origin.zhe.to`                   |
| `WORKER_SECRET`   | 共享密钥，保护 `/api/cron/cleanup` 端点            |
| `D1_PROXY_SECRET` | 共享密钥，保护 `/api/d1-*` 与 `/api/kv-*` 代理端点 |

### Worker 部署

```bash
cd worker
bun install
bun run deploy    # wrangler deploy
bun run test      # vitest run
bun run dev       # wrangler dev（本地测试）
bun run tail      # wrangler tail（实时日志）
```

### 透明代理行为

- `Host` 由 fetch 目标决定（源站看到 `origin.zhe.to`）；公开主机名经 `X-Real-Host`（Caddy 不改写）与 `X-Forwarded-Host` 传递
- 设置 `X-Forwarded-For`（取 `CF-Connecting-IP`）、`X-Forwarded-Proto`、`X-Forwarded-Host`、`X-Real-Host`
- 使用 `redirect: 'manual'` 透传源站重定向
- 静态资源与保留路径直接转发到源站

## Cloudflare D1

`worker/wrangler.toml`：

| 配置项   | 值         |
| -------- | ---------- |
| 项目名   | `zhe-edge` |
| 数据库名 | `zhe-db`   |
| 绑定名   | `DB`       |

D1 通过 Worker 代理访问（非容器直连）：应用侧 `lib/db/d1-client.ts` 把 SQL POST 到 `D1_PROXY_URL` 的 `/api/d1-query` / `/api/d1-batch`，由 Worker 用原生 `DB` 绑定执行，`D1_PROXY_SECRET` 认证。

## Cloudflare KV

用于边缘短链接缓存。每个条目存储重定向所需的最少数据：

```json
{
  "id": 42,
  "originalUrl": "https://example.com/long-url",
  "expiresAt": 1735689600000
}
```

**同步策略**：源站 CRUD 经 Worker `/api/kv-sync`（原生 `LINKS_KV` 绑定）实时写入，KV miss 时 Worker 从原生 D1 查询并自动回填 `LINKS_KV`。手工全量同步：`bun run sync-kv`。无定时 KV 同步。

## Cloudflare R2

S3 兼容对象存储，用于文件上传和临时文件。通过预签名 URL 实现客户端直传：

- **永久文件**：`{user-hash}/YYYYMMDD/{uuid}.{ext}`
- **临时文件**：`tmp/{uuid}_{timestamp}.{ext}`（1 小时后自动清理）

## 定时任务

| 计划           | 动作                     | 用途                     |
| -------------- | ------------------------ | ------------------------ |
| `*/30 * * * *` | `POST /api/cron/cleanup` | 删除 R2 中过期的临时文件 |

KV 同步不依赖定时任务，而是在每次 mutation 时内联执行。

## 域名

| 域名             | 用途                                                             |
| ---------------- | ---------------------------------------------------------------- |
| `zhe.to`         | 生产域名（Cloudflare → Worker → `origin.zhe.to` → Caddy → 容器） |
| `origin.zhe.to`  | 源站域名，Worker 转发目标；Cloudflare 代理，源站 IP 不入 DNS     |
| `s.zhe.to`       | R2 文件公开访问 CDN 域名（`R2_PUBLIC_DOMAIN`）                   |
| `localhost:7006` | 本地开发                                                         |

### 为什么保留 `origin.zhe.to`

- `zhe.to/*` 绑定在 `zhe-edge` 路由上，Worker 不能再 fetch `zhe.to`，否则自环。
- Workers 的 `fetch()` 需要一个带合法证书的域名作目标，不能直接指向源站 IP；否则要维护 IP SAN 证书，还得把 IP 写进配置。
- 它是公开域名与部署目标之间唯一的解耦点：换机器、换 IP、换容器只改这一条解析和（必要时）`ORIGIN_URL` 一个 secret，`zhe.to`、OAuth 回调、CLI 与短链域名都不变。
- 它经 Cloudflare 代理，源站 IP 不出现在公共 DNS 里，也不作为入口直接暴露。

因此 `origin.zhe.to` 不能“干掉”：任何替代方案仍要一个 Worker 可达的域名（比如换个 `zhe.to` 子域），那只是重命名；直接改成 IP 更差。删 Worker 路由、改回 apex 或删域名都会断掉转发、KV 回源、分析与 cron。

## 保留路径

以下路径不可用作短链接 slug（Worker 和中间件均检查）：

```
login, logout, auth, callback, dashboard, api,
admin, live, _next, static, favicon.ico, robots.txt, sitemap.xml
```

Worker 中的 `RESERVED_PATHS` 集合必须与 `lib/constants.ts` 保持同步。

## 环境变量

### 必填

| 变量                 | 用途                                                 |
| -------------------- | ---------------------------------------------------- |
| `AUTH_SECRET`        | Auth.js 加密密钥                                     |
| `AUTH_GOOGLE_ID`     | Google OAuth 客户端 ID                               |
| `AUTH_GOOGLE_SECRET` | Google OAuth 客户端密钥                              |
| `D1_PROXY_URL`       | Worker 代理根地址（用于 `/api/d1-*` 与 `/api/kv-*`） |
| `D1_PROXY_SECRET`    | Worker D1 / KV 代理认证密钥                          |

### 可选（文件上传）

| 变量                   | 用途                           |
| ---------------------- | ------------------------------ |
| `R2_ACCESS_KEY_ID`     | S3 兼容存储 Access Key         |
| `R2_SECRET_ACCESS_KEY` | S3 兼容存储 Secret Key         |
| `R2_ENDPOINT`          | S3 兼容端点 URL                |
| `R2_BUCKET_NAME`       | R2 存储桶名称                  |
| `R2_PUBLIC_DOMAIN`     | R2 公开访问域名                |
| `R2_USER_HASH_SALT`    | 用户 ID 哈希盐值（文件夹隔离） |

### 可选（安全）

| 变量            | 用途                                            |
| --------------- | ----------------------------------------------- |
| `WORKER_SECRET` | Worker cron 保护 `/api/cron/cleanup` 的共享密钥 |

## 相关文档

- [环境搭建与运行](02-getting-started.md)
- [架构概览](01-architecture.md)
- [数据库设计](04-database.md)
