"use client";

import { Sidebar as BasaltSidebar } from "@nocoo/basalt";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useOpenSearch } from "@/components/search-provider";
import { useSidebar } from "@/components/sidebar-context";
import { useDashboardState } from "@/contexts/dashboard-service";
import { buildLinkCounts } from "@/models/links";
import { useFoldersViewModel } from "@/viewmodels/useFoldersViewModel";
import { SidebarExpanded } from "./sidebar-parts/sidebar-expanded";
import { SidebarMarkHeader } from "./sidebar-parts/sidebar-mark-header";

export interface SidebarProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  signOutAction: () => Promise<void>;
  mode?: "desktop" | "drawer";
}

export function Sidebar({ user, signOutAction, mode = "desktop" }: SidebarProps) {
  const { toggle, closeMobileSidebar } = useSidebar();
  const isDrawer = mode === "drawer";
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentFolder =
    pathname === "/dashboard" ? (searchParams.get("folder") ?? null) : "__other__";

  const foldersVm = useFoldersViewModel();
  const { links } = useDashboardState();
  const linkCounts = useMemo(() => buildLinkCounts(links), [links]);

  const openSearch = useOpenSearch();

  // Collapsible group state — all default open
  const [groupOpen, setGroupOpen] = useState<Record<string, boolean>>({
    概览: true,
    特殊来源: true,
    链接管理: true,
    工具: true,
    集成: true,
    设置: true,
  });
  const toggleGroup = useCallback(
    (label: string) => setGroupOpen((prev) => ({ ...prev, [label]: !prev[label] })),
    [],
  );

  return (
    <BasaltSidebar resizable={!isDrawer}>
      <SidebarMarkHeader onToggle={isDrawer ? closeMobileSidebar : toggle} isMobile={isDrawer} />
      <SidebarExpanded
        pathname={pathname}
        currentFolder={currentFolder}
        user={user}
        signOutAction={signOutAction}
        folders={foldersVm.folders}
        foldersVm={foldersVm}
        linkCounts={linkCounts}
        groupOpen={groupOpen}
        toggleGroup={toggleGroup}
        openSearch={openSearch}
        onExpandForCreate={() => {
          foldersVm.setIsCreating(true);
          toggle();
        }}
      />
    </BasaltSidebar>
  );
}
