"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@nocoo/basalt/components/avatar";
import { Badge } from "@nocoo/basalt/components/badge";
import { Button } from "@nocoo/basalt/components/button";
import {
  SidebarFooter,
  SidebarItem,
  SidebarNav,
  SidebarSearch,
  SidebarUser,
} from "@nocoo/basalt/components/sidebar";
import { Plus } from "@nocoo/basalt/icons";
import { SidebarFolderCreate } from "@/components/sidebar-folder-create";
import { SidebarFolderItem } from "@/components/sidebar-folder-item";
import type { buildLinkCounts } from "@/models/links";
import type { Folder } from "@/models/types";
import type { useFoldersViewModel } from "@/viewmodels/useFoldersViewModel";
import { CollapsibleNavGroup } from "./collapsible-nav-group";
import {
  FOLDER_NAV_ITEMS,
  isStaticNavActive,
  type NavGroup,
  OTHER_NAV_GROUPS,
  PRE_LINK_NAV_GROUPS,
} from "./nav-config";
import { NavRowCount } from "./nav-row";

type FoldersVm = ReturnType<typeof useFoldersViewModel>;
type LinkCounts = ReturnType<typeof buildLinkCounts>;

interface SidebarExpandedProps {
  pathname: string;
  currentFolder: string | null | "__other__";
  user?: { name?: string | null; email?: string | null; image?: string | null } | undefined;
  signOutAction: () => Promise<void>;
  folders: Folder[];
  foldersVm: FoldersVm;
  linkCounts: LinkCounts;
  groupOpen: Record<string, boolean>;
  toggleGroup: (label: string) => void;
  openSearch: () => void;
}

function isFolderNavActive(currentFolder: string | null | "__other__", folderParam: string | null) {
  return currentFolder === folderParam;
}

function StaticNavGroupBlock({
  group,
  pathname,
  groupOpen,
  toggleGroup,
}: {
  group: NavGroup;
  pathname: string;
  groupOpen: Record<string, boolean>;
  toggleGroup: (label: string) => void;
}) {
  return (
    <CollapsibleNavGroup
      label={group.label}
      open={groupOpen[group.label] ?? true}
      onOpenChange={() => toggleGroup(group.label)}
    >
      {group.items.map((item) => (
        <SidebarItem
          key={item.href}
          href={item.href}
          active={isStaticNavActive(pathname, item.href)}
        >
          <item.icon className="size-4" strokeWidth={1.5} aria-hidden />
          <span className="min-w-0 flex-1 truncate text-left">{item.title}</span>
          {item.badge && (
            <Badge className="shrink-0 px-basalt-space-md py-basalt-space-xs text-basalt-sm font-medium leading-basalt-tight text-basalt-muted-foreground">
              {item.badge}
            </Badge>
          )}
        </SidebarItem>
      ))}
    </CollapsibleNavGroup>
  );
}

function LinkManagementGroup({
  currentFolder,
  folders,
  foldersVm,
  linkCounts,
  groupOpen,
  toggleGroup,
}: {
  currentFolder: string | null | "__other__";
  folders: Folder[];
  foldersVm: FoldersVm;
  linkCounts: LinkCounts;
  groupOpen: Record<string, boolean>;
  toggleGroup: (label: string) => void;
}) {
  return (
    <CollapsibleNavGroup
      label="链接管理"
      open={groupOpen.链接管理 ?? true}
      onOpenChange={() => toggleGroup("链接管理")}
      trailing={
        <Button
          variant="ghost"
          size={null}
          aria-label="新建文件夹"
          onClick={(event) => {
            event.stopPropagation();
            foldersVm.setIsCreating(true);
          }}
          className="size-5 shrink-0 rounded-basalt-sm text-basalt-muted-foreground hover:text-basalt-foreground"
        >
          <Plus className="size-4" strokeWidth={1.5} aria-hidden />
        </Button>
      }
    >
      {FOLDER_NAV_ITEMS.map((item) => (
        <SidebarItem
          key={item.title}
          href={item.href}
          active={isFolderNavActive(currentFolder, item.folderParam)}
        >
          <item.icon className="size-4" strokeWidth={1.5} aria-hidden />
          <span className="min-w-0 flex-1 truncate text-left">{item.title}</span>
          <NavRowCount>
            {item.folderParam === null ? linkCounts.total : linkCounts.uncategorized}
          </NavRowCount>
        </SidebarItem>
      ))}

      {folders.map((folder) => (
        <SidebarFolderItem
          key={folder.id}
          folder={folder}
          linkCount={linkCounts.byFolder.get(folder.id) ?? 0}
          isSelected={currentFolder === folder.id}
          isEditing={foldersVm.editingFolderId === folder.id}
          onStartEditing={foldersVm.startEditing}
          onUpdate={foldersVm.handleUpdateFolder}
          onDelete={foldersVm.handleDeleteFolder}
          onCancelEditing={foldersVm.cancelEditing}
        />
      ))}

      {foldersVm.isCreating && (
        <SidebarFolderCreate
          onCreate={foldersVm.handleCreateFolder}
          onCancel={() => foldersVm.setIsCreating(false)}
        />
      )}
    </CollapsibleNavGroup>
  );
}

export function SidebarExpanded({
  pathname,
  currentFolder,
  user,
  signOutAction,
  folders,
  foldersVm,
  linkCounts,
  groupOpen,
  toggleGroup,
  openSearch,
}: SidebarExpandedProps) {
  return (
    <>
      <SidebarNav>
        <SidebarSearch shortcut="⌘K" onClick={openSearch}>
          搜索收藏与记录…
        </SidebarSearch>
        {PRE_LINK_NAV_GROUPS.map((group) => (
          <StaticNavGroupBlock
            key={group.label}
            group={group}
            pathname={pathname}
            groupOpen={groupOpen}
            toggleGroup={toggleGroup}
          />
        ))}

        <LinkManagementGroup
          currentFolder={currentFolder}
          folders={folders}
          foldersVm={foldersVm}
          linkCounts={linkCounts}
          groupOpen={groupOpen}
          toggleGroup={toggleGroup}
        />

        {OTHER_NAV_GROUPS.map((group) => (
          <StaticNavGroupBlock
            key={group.label}
            group={group}
            pathname={pathname}
            groupOpen={groupOpen}
            toggleGroup={toggleGroup}
          />
        ))}
      </SidebarNav>

      <SidebarFooter>
        <SidebarUser
          name={user?.name ?? "User"}
          email={user?.email ?? ""}
          avatar={
            <Avatar className="h-9 w-9 shrink-0">
              {user?.image && <AvatarImage src={user.image} alt={user.name || "User"} />}
              <AvatarFallback className="text-basalt-sm">{user?.name?.[0] || "U"}</AvatarFallback>
            </Avatar>
          }
          signOutLabel="退出登录"
          onSignOut={() => {
            void signOutAction();
          }}
        />
      </SidebarFooter>
    </>
  );
}
