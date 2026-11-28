"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo } from "react";
import type { IdeaListItem, TodoTreeNode } from "@/lib/db/scoped";
import type { Folder, Link, LinkTag, Tag } from "@/models/types";
import { useScreenshotPreviews } from "@/viewmodels/useScreenshotPreviews";
import { useXBookmarks } from "@/viewmodels/useXBookmarks";
import { useDashboardCore } from "./dashboard-service-parts/useDashboardCore";
import { useIdeasSlice } from "./dashboard-service-parts/useIdeasSlice";
import { useTodosSlice } from "./dashboard-service-parts/useTodosSlice";
import { XBookmarksContext, XBookmarksUpdateContext } from "./x-bookmarks";

// ── State interface (changes on every data mutation) ──

export interface DashboardState {
  /** All links for the current user (full in-memory set) */
  links: Link[];
  /** All folders for the current user */
  folders: Folder[];
  /** All tags for the current user */
  tags: Tag[];
  /** All link-tag associations for the current user */
  linkTags: LinkTag[];
  /** All ideas for the current user (list shape, no full content) */
  ideas: IdeaListItem[];
  /** All todos for the current user (flat tree shape, lazy-loaded) */
  todos: TodoTreeNode[];
  /** True while the initial links fetch is in progress */
  loading: boolean;
  /** True while ideas are being fetched (lazy-loaded) */
  ideasLoading: boolean;
  /** True while todos are being fetched (lazy-loaded) */
  todosLoading: boolean;
  /** Site origin for building short URLs */
  siteUrl: string;
}

// ── Actions interface (stable callback refs) ──

export interface DashboardActions {
  // Links — call after server action succeeds to sync memory
  handleLinkCreated: (link: Link) => void;
  handleLinkDeleted: (id: number) => void;
  handleLinkUpdated: (link: Link) => void;
  /** Re-fetch all links from the server. Resolves to a result so callers
   *  can show success/failure feedback (e.g. a toast). */
  refreshLinks: () => Promise<{ success: boolean; error?: string }>;
  /** Refresh captured X content immediately, without waiting for the next poll. */
  refreshXBookmarks: () => void;

  // Folders — call after server action succeeds to sync memory
  handleFolderCreated: (folder: Folder) => void;
  handleFolderDeleted: (id: string) => void;
  handleFolderUpdated: (folder: Folder) => void;

  // Tags — call after server action succeeds to sync memory
  handleTagCreated: (tag: Tag) => void;
  handleTagDeleted: (id: string) => void;
  handleTagUpdated: (tag: Tag) => void;

  // Link-Tags — call after server action succeeds to sync memory
  handleLinkTagAdded: (linkTag: LinkTag) => void;
  handleLinkTagRemoved: (linkId: number, tagId: string) => void;

  // Ideas — lazy-loaded and memory sync
  /** Lazy-load ideas on first access (for global search, etc.) */
  ensureIdeasLoaded: () => Promise<void>;
  /** Re-fetch all ideas from the server */
  refreshIdeas: () => Promise<void>;
  handleIdeaCreated: (idea: IdeaListItem) => void;
  handleIdeaDeleted: (id: number) => void;
  handleIdeaUpdated: (idea: IdeaListItem) => void;

  // Todos — lazy-loaded and memory sync
  /** Lazy-load todos on first access (for global search, etc.) */
  ensureTodosLoaded: () => Promise<void>;
  /** Re-fetch all todos from the server */
  refreshTodos: () => Promise<void>;
  handleTodoCreated: (todo: TodoTreeNode) => void;
  handleTodoDeleted: (id: number) => void;
  handleTodoUpdated: (todo: TodoTreeNode) => void;
}

// ── Combined interface (backward-compatible) ──

export type DashboardService = DashboardState & DashboardActions;

// ── Contexts ──

const DashboardStateContext = createContext<DashboardState | null>(null);
const DashboardActionsContext = createContext<DashboardActions | null>(null);

// ── Provider ──

export interface DashboardServiceProviderProps {
  /** SSR-preloaded folders from layout */
  initialFolders: Folder[];
  children: React.ReactNode;
}

export function DashboardServiceProvider({
  initialFolders,
  children,
}: DashboardServiceProviderProps) {
  const pathname = usePathname() ?? "/dashboard";
  const pollXBookmarks = pathname === "/dashboard" || pathname === "/dashboard/x";
  const pollScreenshots = pathname === "/dashboard";

  const core = useDashboardCore(initialFolders);
  const {
    handleLinkCreated,
    handleLinkDeleted,
    handleLinkUpdated,
    refreshLinks,
    handleFolderCreated,
    handleFolderDeleted,
    handleFolderUpdated,
    handleTagCreated,
    handleTagDeleted,
    handleTagUpdated,
    handleLinkTagAdded,
    handleLinkTagRemoved,
  } = core;

  const [xBookmarks, setXBookmarks, refreshXBookmarks] = useXBookmarks(
    core.links,
    handleLinkUpdated,
    pollXBookmarks,
  );
  useScreenshotPreviews(core.links, handleLinkUpdated, pollScreenshots);
  const ideasSlice = useIdeasSlice();
  const {
    ensureIdeasLoaded,
    refreshIdeas,
    handleIdeaCreated,
    handleIdeaDeleted,
    handleIdeaUpdated,
  } = ideasSlice;
  const todosSlice = useTodosSlice();
  const {
    ensureTodosLoaded,
    refreshTodos,
    handleTodoCreated,
    handleTodoDeleted,
    handleTodoUpdated,
  } = todosSlice;
  const siteUrl = typeof window !== "undefined" ? window.location.origin : "";

  // ── Stable state value (changes when data changes) ──
  const stateValue = useMemo<DashboardState>(
    () => ({
      links: core.links,
      folders: core.folders,
      tags: core.tags,
      linkTags: core.linkTags,
      ideas: ideasSlice.ideas,
      todos: todosSlice.todos,
      loading: core.loading,
      ideasLoading: ideasSlice.ideasLoading,
      todosLoading: todosSlice.todosLoading,
      siteUrl,
    }),
    [
      core.links,
      core.folders,
      core.tags,
      core.linkTags,
      core.loading,
      ideasSlice.ideas,
      ideasSlice.ideasLoading,
      todosSlice.todos,
      todosSlice.todosLoading,
      siteUrl,
    ],
  );

  // ── Stable actions value (never changes — all callbacks have [] deps) ──
  const actionsValue = useMemo<DashboardActions>(
    () => ({
      handleLinkCreated,
      handleLinkDeleted,
      handleLinkUpdated,
      refreshLinks,
      refreshXBookmarks,
      handleFolderCreated,
      handleFolderDeleted,
      handleFolderUpdated,
      handleTagCreated,
      handleTagDeleted,
      handleTagUpdated,
      handleLinkTagAdded,
      handleLinkTagRemoved,
      ensureIdeasLoaded,
      refreshIdeas,
      handleIdeaCreated,
      handleIdeaDeleted,
      handleIdeaUpdated,
      ensureTodosLoaded,
      refreshTodos,
      handleTodoCreated,
      handleTodoDeleted,
      handleTodoUpdated,
    }),
    [
      handleLinkCreated,
      handleLinkDeleted,
      handleLinkUpdated,
      refreshLinks,
      refreshXBookmarks,
      handleFolderCreated,
      handleFolderDeleted,
      handleFolderUpdated,
      handleTagCreated,
      handleTagDeleted,
      handleTagUpdated,
      handleLinkTagAdded,
      handleLinkTagRemoved,
      ensureIdeasLoaded,
      refreshIdeas,
      handleIdeaCreated,
      handleIdeaDeleted,
      handleIdeaUpdated,
      ensureTodosLoaded,
      refreshTodos,
      handleTodoCreated,
      handleTodoDeleted,
      handleTodoUpdated,
    ],
  );

  return (
    <XBookmarksContext.Provider value={xBookmarks}>
      <XBookmarksUpdateContext.Provider value={setXBookmarks}>
        <DashboardActionsContext.Provider value={actionsValue}>
          <DashboardStateContext.Provider value={stateValue}>
            {children}
          </DashboardStateContext.Provider>
        </DashboardActionsContext.Provider>
      </XBookmarksUpdateContext.Provider>
    </XBookmarksContext.Provider>
  );
}

// ── Hooks ──

/** Subscribe to state only — does NOT re-render on action ref changes */
export function useDashboardState(): DashboardState {
  const ctx = useContext(DashboardStateContext);
  if (!ctx) {
    throw new Error("useDashboardState must be used within a DashboardServiceProvider");
  }
  return ctx;
}

/** Subscribe to actions only — never causes re-renders (refs are stable) */
export function useDashboardActions(): DashboardActions {
  const ctx = useContext(DashboardActionsContext);
  if (!ctx) {
    throw new Error("useDashboardActions must be used within a DashboardServiceProvider");
  }
  return ctx;
}

/** Combined hook (backward-compatible) — subscribes to BOTH contexts */
export function useDashboardService(): DashboardService {
  const state = useDashboardState();
  const actions = useDashboardActions();
  return useMemo(() => ({ ...state, ...actions }), [state, actions]);
}
