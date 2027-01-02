"use client";

import { Badge } from "@nocoo/basalt/components/badge";
import { Button } from "@nocoo/basalt/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@nocoo/basalt/components/dialog";
import { Input } from "@nocoo/basalt/components/input";
import { Label } from "@nocoo/basalt/components/label";
import { Textarea } from "@nocoo/basalt/components/textarea";
import { Loader2, X } from "@nocoo/basalt/icons";
import { useDialogReturnFocus } from "@/hooks/use-dialog-return-focus";
import { getTagStyles } from "@/models/tags";
import type { IdeasViewModel } from "@/viewmodels/useIdeasViewModel";

interface CreateIdeaModalProps {
  vm: IdeasViewModel;
  newTitle: string;
  setNewTitle: (v: string) => void;
  newContent: string;
  setNewContent: (v: string) => void;
  newTagIds: string[];
  toggleTag: (tagId: string) => void;
  onCreate: () => void;
}

export function CreateIdeaModal({
  vm,
  newTitle,
  setNewTitle,
  newContent,
  setNewContent,
  newTagIds,
  toggleTag,
  onCreate,
}: CreateIdeaModalProps) {
  const focusReturn = useDialogReturnFocus();
  return (
    <Dialog open={vm.isCreateModalOpen} onOpenChange={vm.setIsCreateModalOpen}>
      <DialogContent size="xl" className="create-dialog" {...focusReturn}>
        <DialogHeader>
          <DialogTitle>新想法</DialogTitle>
          <DialogDescription>记录新的想法，支持 Markdown 格式。</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="new-title">标题 (可选)</Label>
            <Input
              id="new-title"
              size="lg"
              placeholder="为您的想法添加标题..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="new-content">内容</Label>
            <Textarea
              id="new-content"
              placeholder="在这里写下您的想法... (支持 Markdown)"
              value={newContent}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                setNewContent(e.target.value)
              }
              rows={8}
            />
          </div>
          {vm.tags.length > 0 && (
            <div>
              <Label>标签</Label>
              <div className="flex flex-wrap gap-2 mt-2">
                {vm.tags.map((tag) => {
                  const isSelected = newTagIds.includes(tag.id);
                  const styles = getTagStyles(tag.name, tag.color);
                  return (
                    <Badge
                      key={tag.id}
                      variant={isSelected ? "solid" : "outline"}
                      className="cursor-pointer"
                      style={isSelected ? styles.badge : undefined}
                      onClick={() => toggleTag(tag.id)}
                    >
                      {tag.name}
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" size="lg" onClick={() => vm.setIsCreateModalOpen(false)}>
            取消
          </Button>
          <Button size="lg" onClick={onCreate} disabled={!newContent.trim() || vm.isSaving}>
            {vm.isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            创建
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteIdeaConfirm({ vm }: { vm: IdeasViewModel }) {
  const focusReturn = useDialogReturnFocus();
  return (
    <Dialog open={vm.isDeleteConfirmOpen} onOpenChange={vm.cancelDelete}>
      <DialogContent {...focusReturn}>
        <DialogHeader>
          <DialogTitle>删除想法</DialogTitle>
          <DialogDescription>确定要删除这个想法吗？此操作无法撤销。</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" size="lg" onClick={vm.cancelDelete}>
            取消
          </Button>
          <Button
            variant="destructive"
            size="lg"
            onClick={vm.executeDelete}
            disabled={vm.isDeleting}
          >
            {vm.isDeleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            删除
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ErrorToast({ message, onClear }: { message: string; onClear: () => void }) {
  return (
    <div className="fixed bottom-[calc(var(--basalt-space-4)+var(--basalt-safe-bottom))] right-[calc(var(--basalt-space-4)+var(--basalt-safe-right))] z-50 flex items-center gap-2 rounded-basalt-widget bg-basalt-danger-solid px-4 py-2 text-basalt-danger-solid-foreground shadow-basalt-floating">
      <span>{message}</span>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onClear}
        aria-label="关闭错误提示"
        className="text-inherit hover:bg-transparent hover:text-inherit hover:opacity-80"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
