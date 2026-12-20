"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  LayerCard,
} from "@nocoo/basalt";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@nocoo/basalt/components/alert-dialog";
import { DropdownMenuItem } from "@nocoo/basalt/components/dropdown-menu";
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Video,
  X,
} from "@nocoo/basalt/icons";
import { useState } from "react";
import { useDialogReturnFocus } from "@/hooks/use-dialog-return-focus";
import type { Upload } from "@/lib/db/schema";
import { formatDate } from "@/lib/utils";
import type { UploadingFile } from "@/models/upload";
import {
  formatFileSize,
  isImageType,
  useUploadItemViewModel,
} from "@/viewmodels/useUploadViewModel";
import { CardActions } from "./card-actions";

// ---------------------------------------------------------------------------
// UploadItem — a completed upload in the list
// ---------------------------------------------------------------------------

interface UploadItemProps {
  upload: Upload;
  onDelete: (id: number) => Promise<boolean>;
}

function DeleteUploadDialog({
  isDeleting,
  onDelete,
  archived,
  open,
  onOpenChange,
}: {
  isDeleting: boolean;
  onDelete: () => void;
  archived: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const focusReturn = useDialogReturnFocus();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="flex flex-col gap-4" {...focusReturn}>
        <AlertDialogHeader>
          <AlertDialogTitle>确认删除</AlertDialogTitle>
          <AlertDialogDescription>此操作不可撤销，确定要删除这个文件吗？</AlertDialogDescription>
          {archived && (
            <p className="text-sm text-basalt-muted-foreground">
              书签中的此附件也会移除；删除视频时会一起清理海报。
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction
            data-testid="upload-delete-confirm"
            onClick={onDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "删除中..." : "删除"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function UploadItem({ upload, onDelete }: UploadItemProps) {
  const { copied, isDeleting, handleCopy, handleDelete } = useUploadItemViewModel(upload, onDelete);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [preview, setPreview] = useState(false);
  const previewFocusReturn = useDialogReturnFocus();
  const isImage = isImageType(upload.fileType);
  const isVideo = upload.fileType.startsWith("video/");

  return (
    <LayerCard
      data-testid="upload-item"
      data-card-actions-container
      padding="none"
      className="px-3 py-2"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {/* File type icon */}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-basalt-widget bg-basalt-accent">
            {isVideo ? (
              <Video className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
            ) : isImage ? (
              <ImageIcon className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
            ) : (
              <FileText className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            {/* File name */}
            <p
              data-testid="upload-file-name"
              className="truncate text-sm font-medium leading-5 text-basalt-foreground"
            >
              {upload.fileName}
            </p>

            {/* Public URL */}
            <a
              href={upload.publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate text-[11px] leading-4 text-basalt-muted-foreground hover:text-basalt-foreground"
            >
              {upload.publicUrl}
            </a>

            {/* Meta row */}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] tabular-nums text-basalt-muted-foreground">
              <span>{formatFileSize(upload.fileSize)}</span>
              <span aria-hidden>·</span>
              <span>{upload.fileType}</span>
              <span aria-hidden>·</span>
              <span>{formatDate(upload.createdAt)}</span>
            </div>
          </div>
        </div>

        <CardActions
          primary={
            <Button
              variant="ghost"
              size="sm"
              className="w-8 px-0"
              onClick={(event) => {
                if (isVideo) {
                  event.currentTarget.focus();
                  setPreview(true);
                } else handleCopy();
              }}
              aria-label={isVideo ? "预览视频" : "Copy link"}
              title={isVideo ? "预览视频" : "复制链接"}
            >
              {isVideo ? (
                <Video aria-hidden />
              ) : copied ? (
                <Check className="text-basalt-success" aria-hidden />
              ) : (
                <Copy aria-hidden />
              )}
            </Button>
          }
          secondary={[
            ...(isVideo
              ? [{ label: "Copy link", icon: copied ? Check : Copy, onSelect: handleCopy }]
              : []),
            {
              label: "Delete file",
              icon: Trash2,
              destructive: true,
              disabled: isDeleting,
              onSelect: () => setConfirmDelete(true),
            },
          ]}
          menuItems={
            <DropdownMenuItem asChild>
              <a href={upload.publicUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-4 shrink-0" aria-hidden />
                在新标签页打开
              </a>
            </DropdownMenuItem>
          }
        />
        <DeleteUploadDialog
          isDeleting={isDeleting}
          onDelete={handleDelete}
          archived={upload.key.split("/")[1] === "x"}
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
        />
        {isVideo && (
          <Dialog open={preview} onOpenChange={setPreview}>
            <DialogContent size="xl" className="flex flex-col gap-4" {...previewFocusReturn}>
              <DialogHeader>
                <DialogTitle>{upload.fileName}</DialogTitle>
                <DialogDescription>已保存在您的 Zhe 存储</DialogDescription>
              </DialogHeader>
              <video
                src={upload.publicUrl}
                controls
                playsInline
                preload="metadata"
                aria-label="文件视频预览"
                className="max-h-[70dvh] w-full rounded-basalt-widget bg-black"
              >
                <track kind="captions" />
              </video>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </LayerCard>
  );
}

// ---------------------------------------------------------------------------
// UploadingItem — a file currently being uploaded
// ---------------------------------------------------------------------------

interface UploadingItemProps {
  file: UploadingFile;
  onDismiss: (id: string) => void;
}

export function UploadingItem({ file, onDismiss }: UploadingItemProps) {
  return (
    <LayerCard data-testid="uploading-item" padding="none" className="px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Status icon */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-basalt-widget bg-basalt-accent">
            {file.status === "uploading" || file.status === "pending" ? (
              <Loader2
                className="h-5 w-5 text-basalt-muted-foreground animate-spin"
                strokeWidth={1.5}
              />
            ) : file.status === "success" ? (
              <Check className="h-5 w-5 text-basalt-success" strokeWidth={1.5} />
            ) : (
              <X className="h-5 w-5 text-basalt-danger" strokeWidth={1.5} />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-basalt-foreground truncate">{file.fileName}</p>
            {file.status === "error" && file.error && (
              <p className="text-xs text-basalt-danger mt-0.5">{file.error}</p>
            )}
            {(file.status === "uploading" || file.status === "pending") && (
              <div className="mt-2 h-1 w-full rounded-full bg-basalt-accent overflow-hidden">
                <div
                  className="h-full rounded-full bg-basalt-primary transition-all duration-[var(--motion-base)]"
                  style={{ width: `${file.progress}%` }}
                />
              </div>
            )}
            {file.status === "success" && (
              <p className="text-xs text-basalt-success mt-0.5">上传成功</p>
            )}
          </div>
        </div>

        {/* Dismiss for errors */}
        {file.status === "error" && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDismiss(file.id)}
            aria-label="Dismiss"
            title="关闭"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </Button>
        )}
      </div>
    </LayerCard>
  );
}
