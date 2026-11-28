"use client";

import { useCallback, useRef, useState } from "react";
import { getIdeas } from "@/actions/ideas";
import type { IdeaListItem } from "@/lib/db/scoped";

/**
 * Owns the ideas slice of the dashboard. Ideas are lazy-loaded (fetched the
 * first time the global search dialog opens) to keep initial page-load
 * lean for users who never touch the Ideas feature.
 */
export function useIdeasSlice() {
  const [ideas, setIdeas] = useState<IdeaListItem[]>([]);
  const [ideasLoading, setIdeasLoading] = useState(false);
  const loadedRef = useRef(false);
  const loadingRef = useRef(false);

  const ensureIdeasLoaded = useCallback(async () => {
    if (loadedRef.current || loadingRef.current) return;
    loadingRef.current = true;
    setIdeasLoading(true);
    try {
      const result = await getIdeas();
      if (result.success && result.data) {
        setIdeas(result.data);
        loadedRef.current = true;
      }
    } catch (error) {
      console.error("Failed to load ideas:", error);
    } finally {
      loadingRef.current = false;
      setIdeasLoading(false);
    }
  }, []);

  const refreshIdeas = useCallback(async () => {
    loadingRef.current = true;
    setIdeasLoading(true);
    try {
      const result = await getIdeas();
      if (result.success && result.data) setIdeas(result.data);
      loadedRef.current = true;
    } catch (error) {
      console.error("Failed to refresh ideas:", error);
    } finally {
      loadingRef.current = false;
      setIdeasLoading(false);
    }
  }, []);

  const handleIdeaCreated = useCallback((idea: IdeaListItem) => {
    setIdeas((prev) => [idea, ...prev]);
  }, []);
  const handleIdeaDeleted = useCallback((id: number) => {
    setIdeas((prev) => prev.filter((i) => i.id !== id));
  }, []);
  const handleIdeaUpdated = useCallback((updatedIdea: IdeaListItem) => {
    setIdeas((prev) => prev.map((i) => (i.id === updatedIdea.id ? updatedIdea : i)));
  }, []);

  return {
    ideas,
    ideasLoading,
    ensureIdeasLoaded,
    refreshIdeas,
    handleIdeaCreated,
    handleIdeaDeleted,
    handleIdeaUpdated,
  };
}
