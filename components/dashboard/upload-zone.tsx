"use client";

import { FileDropzone } from "@nocoo/basalt/components/file-dropzone";
import { useCallback, useRef } from "react";
import { usePageCreateAction } from "@/contexts/create-action";

interface UploadZoneProps {
  isDragOver: boolean;
  onDragOver: (over: boolean) => void;
  onFiles: (files: FileList | File[]) => void;
  disabled?: boolean;
}

export function UploadZone({ onFiles, disabled }: UploadZoneProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleClick = useCallback(() => {
    if (!disabled) {
      containerRef.current?.querySelector<HTMLInputElement>('input[type="file"]')?.click();
    }
  }, [disabled]);

  usePageCreateAction({ label: "上传文件", onClick: handleClick, disabled });

  return (
    <div ref={containerRef} data-testid="upload-zone">
      <FileDropzone
        label="拖拽文件到此处，或点击选择"
        description="支持所有文件类型，最大 10MB"
        browseLabel="选择文件"
        dropLabel="释放文件以上传"
        multiple
        {...(disabled !== undefined ? { disabled } : {})}
        onFilesAccepted={(files) => {
          if (files.length > 0) onFiles(files);
        }}
      />
    </div>
  );
}
