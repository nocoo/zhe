"use client";

import { useCallback, useRef, useState } from "react";
import { getTodos } from "@/actions/todos";
import type { TodoTreeNode } from "@/lib/db/scoped";

/**
 * Owns the todos slice of the dashboard context. Todos are lazy-loaded
 * (first pulled when the global search dialog opens or the Todos page
 * mounts) so the initial page-load stays lean for users who don't touch
 * the feature. Mirrors `useIdeasSlice` in shape and semantics — the same
 * loaded/loading gate keeps repeated `ensureTodosLoaded()` calls cheap.
 */
export function useTodosSlice() {
  const [todos, setTodos] = useState<TodoTreeNode[]>([]);
  const [todosLoading, setTodosLoading] = useState(false);
  const loadedRef = useRef(false);
  const loadingRef = useRef(false);

  const ensureTodosLoaded = useCallback(async () => {
    if (loadedRef.current || loadingRef.current) return;
    loadingRef.current = true;
    setTodosLoading(true);
    try {
      const result = await getTodos();
      if (result.success && result.data) {
        setTodos(result.data);
        loadedRef.current = true;
      }
    } catch (error) {
      console.error("Failed to load todos:", error);
    } finally {
      loadingRef.current = false;
      setTodosLoading(false);
    }
  }, []);

  const refreshTodos = useCallback(async () => {
    loadingRef.current = true;
    setTodosLoading(true);
    try {
      const result = await getTodos();
      if (result.success && result.data) setTodos(result.data);
      loadedRef.current = true;
    } catch (error) {
      console.error("Failed to refresh todos:", error);
    } finally {
      loadingRef.current = false;
      setTodosLoading(false);
    }
  }, []);

  const handleTodoCreated = useCallback((todo: TodoTreeNode) => {
    setTodos((prev) => [todo, ...prev]);
  }, []);

  const handleTodoDeleted = useCallback((id: number) => {
    setTodos((prev) => {
      const doomed = new Set<number>([id]);
      let grew = true;
      while (grew) {
        grew = false;
        for (const n of prev) {
          if (n.parentId !== null && doomed.has(n.parentId) && !doomed.has(n.id)) {
            doomed.add(n.id);
            grew = true;
          }
        }
      }
      return prev.filter((n) => !doomed.has(n.id));
    });
  }, []);

  const handleTodoUpdated = useCallback((updated: TodoTreeNode) => {
    setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }, []);

  return {
    todos,
    todosLoading,
    ensureTodosLoaded,
    refreshTodos,
    handleTodoCreated,
    handleTodoDeleted,
    handleTodoUpdated,
  };
}
