# syntax=docker/dockerfile:1

FROM oven/bun:1.5.0@sha256:01967713f1169462f5d7a800801b3371a1061262bb44b9425a9049cee5d8eed8 AS bun
FROM node:26.15.1-bookworm-slim@sha256:7aca44a7e957ff8170d0ea1fcfdc4c5828cd31927abd829007d4e5b668ad207e AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
COPY package.json bun.lock ./
COPY patches ./patches
RUN bun install --frozen-lockfile

FROM base AS builder
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Bun can segfault during Next build teardown; keep the build on Node.
# Limit static-generation memory on constrained builders.
ENV NEXT_WORKER_COUNT=2
ENV NODE_OPTIONS=--max-old-space-size=2048
RUN node node_modules/next/dist/bin/next build \
    && cp -a .next/static .next/standalone/.next/static \
    && cp -a public .next/standalone/public \
    && cp scripts/container-main.ts .next/standalone/container-main.ts \
    && cd .next/standalone \
    && bun build --compile --aot --trim \
        --external sharp \
        --no-compile-autoload-dotenv \
        --no-compile-autoload-bunfig \
        ./container-main.ts ./server.js $(find .next/server -name '*.js' | sort) \
        --asset .next \
        --asset public \
        --asset package.json \
        --outfile /app/zhe

FROM gcr.io/distroless/cc-debian13:nonroot@sha256:147226966a55b5d45e282d5c504872f2b0abcc2ef2a3a7eba44f8e175f872bdd AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=7006 \
    HOSTNAME=0.0.0.0

COPY --from=builder --chown=1000:1000 /app/zhe /app/zhe
USER 1000:1000

EXPOSE 7006
HEALTHCHECK --interval=30s --timeout=15s --start-period=90s --retries=3 \
    CMD ["/app/zhe", "--healthcheck"]
ENTRYPOINT ["/app/zhe"]
