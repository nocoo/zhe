"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadGitHubBookmarks } from "@/actions/github-connector";
import { canonicalGitHubRepo } from "@/cli/src/connector/github-core";
import type { GitHubBookmark } from "@/lib/connector/github-jobs";
import type { Link } from "@/models/types";

const TERMINAL_STATES = new Set<GitHubBookmark["state"]>(["complete", "failed", "unavailable"]);

function syncMetadata(
  items: Map<number, GitHubBookmark>,
  links: Link[],
  onUpdate: (link: Link) => void,
) {
  for (const [id, item] of items) {
    const link = links.find((link) => link.id === id && link.originalUrl === item.sourceUrl);
    const repo = item.repository;
    if (
      link &&
      repo &&
      (link.metaTitle !== repo.fullName || link.metaDescription !== repo.description)
    )
      onUpdate({
        ...link,
        metaTitle: repo.fullName,
        metaDescription: repo.description,
      });
  }
}

export function useGitHubBookmarks(links: Link[], onUpdate: (link: Link) => void) {
  const [bookmarks, setBookmarks] = useState(new Map<number, GitHubBookmark>());
  const pollRef = useRef(() => {});
  const allTerminalRef = useRef(false);
  const latest = useRef(links);
  latest.current = links;
  const targetsKey = JSON.stringify(
    links
      .filter((link) => canonicalGitHubRepo(link.originalUrl))
      .map((link) => [link.id, link.originalUrl]),
  );
  const refresh = useCallback(() => pollRef.current(), []);
  useEffect(() => {
    const targets = new Map<number, string>(JSON.parse(targetsKey));
    const ids = [...targets.keys()];
    let cancelled = false;
    let running = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    allTerminalRef.current = false;
    if (!ids.length) {
      setBookmarks(new Map());
      return;
    }
    const poll = async () => {
      if (cancelled || running || document.hidden) return;
      running = true;
      let pollSucceeded = false;
      let allTerminal = false;
      try {
        const next = new Map<number, GitHubBookmark>();
        for (let offset = 0; offset < ids.length; offset += 80) {
          const result = await loadGitHubBookmarks(ids.slice(offset, offset + 80));
          if (!result.success || cancelled) return;
          for (const item of result.data ?? []) {
            if (item.sourceUrl === targets.get(item.linkId)) next.set(item.linkId, item);
          }
        }
        if (cancelled) return;
        pollSucceeded = true;
        allTerminal = ids.every((id) => {
          const item = next.get(id);
          return item !== undefined && TERMINAL_STATES.has(item.state);
        });
        allTerminalRef.current = allTerminal;
        setBookmarks(next);
        syncMetadata(next, latest.current, onUpdate);
      } catch {
        /* Preserve the last successful snapshot until the next poll. */
      } finally {
        running = false;
        if (!cancelled && (!pollSucceeded || !allTerminal)) {
          timer = setTimeout(poll, 15_000);
        }
      }
    };
    const triggerNow = () => {
      clearTimeout(timer);
      allTerminalRef.current = false;
      void poll();
    };
    const visible = () => {
      if (!document.hidden && !allTerminalRef.current) {
        clearTimeout(timer);
        void poll();
      }
    };
    pollRef.current = triggerNow;
    void poll();
    document.addEventListener("visibilitychange", visible);
    return () => {
      cancelled = true;
      pollRef.current = () => {};
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [targetsKey, onUpdate]);
  return { bookmarks, refresh };
}
