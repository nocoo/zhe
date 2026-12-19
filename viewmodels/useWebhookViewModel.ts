"use client";

import { toast } from "@nocoo/basalt/components/toast";
import { useCallback, useEffect, useMemo, useState } from "react";
import { migrateFromWebhookAction } from "@/actions/api-keys";
import {
  createWebhookToken,
  getWebhookToken,
  revokeWebhookToken,
  updateWebhookRateLimit as updateRateLimitAction,
} from "@/actions/webhook";
import { RATE_LIMIT_DEFAULT_MAX } from "@/models/webhook";

/** Initial data from SSR prefetch */
export interface WebhookInitialData {
  token: string;
  createdAt: string;
  rateLimit?: number;
}

/** Return type of useWebhookViewModel — can be used as a prop type */
export type WebhookViewModel = ReturnType<typeof useWebhookViewModel>;

/**
 * Webhook viewmodel — manages webhook token state and lifecycle actions.
 * When `initialData` is provided (SSR prefetch), skips the client-side fetch.
 */
/** Load the webhook config from the server on mount (unless SSR data was provided). */
function useWebhookMountLoad(
  initialData: WebhookInitialData | undefined,
  setters: {
    setToken: (v: string | null) => void;
    setCreatedAt: (v: string | null) => void;
    setRateLimit: (v: number) => void;
  },
) {
  const [isLoading, setIsLoading] = useState(!initialData);
  const { setToken, setRateLimit, setCreatedAt } = setters;
  useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    (async () => {
      const result = await getWebhookToken();
      if (cancelled) return;
      if (result.success && result.data) {
        setToken(result.data.token);
        setCreatedAt(String(result.data.createdAt));
        setRateLimit(result.data.rateLimit ?? RATE_LIMIT_DEFAULT_MAX);
      }
      setIsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [initialData, setToken, setRateLimit, setCreatedAt]);
  return isLoading;
}

export function useWebhookViewModel(initialData?: WebhookInitialData) {
  const [siteUrl, setSiteUrl] = useState("");
  useEffect(() => {
    setSiteUrl(window.location.origin);
  }, []);

  const [token, setToken] = useState<string | null>(initialData?.token ?? null);
  const [createdAt, setCreatedAt] = useState<string | null>(
    initialData ? String(initialData.createdAt) : null,
  );
  const [rateLimit, setRateLimit] = useState<number>(
    initialData?.rateLimit ?? RATE_LIMIT_DEFAULT_MAX,
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migratedApiKey, setMigratedApiKey] = useState<string | null>(null);

  const isLoading = useWebhookMountLoad(initialData, { setToken, setCreatedAt, setRateLimit });

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    try {
      const result = await createWebhookToken();
      if (result.success && result.data) {
        setToken(result.data.token);
        setCreatedAt(String(result.data.createdAt));
        setRateLimit(result.data.rateLimit ?? RATE_LIMIT_DEFAULT_MAX);
        toast.success("已生成 Webhook 令牌");
      } else {
        toast.danger(result.error || "生成失败");
      }
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const handleRevoke = useCallback(async () => {
    setIsRevoking(true);
    try {
      const result = await revokeWebhookToken();
      if (result.success) {
        setToken(null);
        setCreatedAt(null);
        setRateLimit(RATE_LIMIT_DEFAULT_MAX);
        toast.success("已撤销 Webhook 令牌");
      } else {
        toast.danger(result.error || "撤销失败");
      }
    } finally {
      setIsRevoking(false);
    }
  }, []);

  const handleRateLimitChange = useCallback(async (value: number) => {
    // Optimistic update
    setRateLimit(value);
    const result = await updateRateLimitAction(value);
    if (result.success && result.data) {
      setRateLimit(result.data.rateLimit);
    } else if (!result.success) {
      toast.danger(result.error || "更新速率限制失败");
    }
  }, []);

  const handleMigrate = useCallback(async () => {
    setIsMigrating(true);
    try {
      const result = await migrateFromWebhookAction();
      if (result.success && result.data) {
        setMigratedApiKey(result.data.fullKey);
        toast.success("已迁移到 API Key");
      } else if (!result.success) {
        toast.danger(result.error || "迁移失败");
      }
    } finally {
      setIsMigrating(false);
    }
  }, []);

  const webhookUrl = useMemo(
    () => (token ? `${siteUrl}/api/link/create/${token}` : null),
    [siteUrl, token],
  );

  const tmpUploadUrl = useMemo(
    () => (token ? `${siteUrl}/api/tmp/upload/${token}` : null),
    [siteUrl, token],
  );

  return {
    token,
    createdAt,
    rateLimit,
    setRateLimit,
    isLoading,
    isGenerating,
    isRevoking,
    isMigrating,
    migratedApiKey,
    webhookUrl,
    tmpUploadUrl,
    handleGenerate,
    handleRevoke,
    handleRateLimitChange,
    handleMigrate,
  };
}
