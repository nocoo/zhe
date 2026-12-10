import { bindings, defineConfig, triggers } from "cf/config";

export const COMPATIBILITY_DATE = "2025-01-01";
export const LOCAL_D1_DATABASE_ID = "00000000-0000-0000-0000-000000000000";
export const LOCAL_KV_NAMESPACE_ID = "0000000000000000000000000000000a";

export default defineConfig((ctx) => {
  if (ctx.mode === "test") {
    return {
      worker: {
        name: "zhe-edge-local",
        compatibilityDate: COMPATIBILITY_DATE,
        entrypoint: "src/local-resources.ts",
        workersDev: false,
        previewUrls: false,
        env: {
          DB: bindings.d1({
            name: "zhe-db-local",
            id: LOCAL_D1_DATABASE_ID,
          }),
          LINKS_KV: bindings.kv({
            id: LOCAL_KV_NAMESPACE_ID,
          }),
          LOCAL_BUCKET: bindings.r2({
            name: "zhe-local",
          }),
          ORIGIN_URL: bindings.text(process.env.ZHE_LOCAL_ORIGIN_URL ?? "http://127.0.0.1:17006"),
          WORKER_SECRET: bindings.text("local-worker-secret"),
          D1_PROXY_SECRET: bindings.text("local-d1-proxy-secret"),
        },
      },
    };
  }

  return {
    ...(process.env.CLOUDFLARE_ACCOUNT_ID ? { accountId: process.env.CLOUDFLARE_ACCOUNT_ID } : {}),
    worker: {
      name: "zhe-edge",
      compatibilityDate: COMPATIBILITY_DATE,
      entrypoint: "src/index.ts",
      workersDev: false,
      previewUrls: false,
      domains: ["zhe-edge.worker.hexly.ai"],
      triggers: [
        triggers.fetch({
          pattern: "zhe.to/*",
          zone: "zhe.to",
        }),
        triggers.scheduled({
          schedule: "*/30 * * * *",
        }),
      ],
      env: {
        DB: bindings.d1({
          name: "zhe-db",
          id: process.env.CLOUDFLARE_D1_DATABASE_ID ?? LOCAL_D1_DATABASE_ID,
        }),
        LINKS_KV: bindings.kv({
          id: process.env.CLOUDFLARE_KV_NAMESPACE_ID ?? LOCAL_KV_NAMESPACE_ID,
        }),
        ORIGIN_URL: bindings.secret(),
        WORKER_SECRET: bindings.secret(),
        D1_PROXY_SECRET: bindings.secret(),
      },
    },
  };
});
