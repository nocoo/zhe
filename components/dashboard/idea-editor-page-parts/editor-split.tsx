"use client";

import { LayerCard } from "@nocoo/basalt";
import { Button } from "@nocoo/basalt/components/button";
import { Textarea } from "@nocoo/basalt/components/textarea";
import { X } from "@nocoo/basalt/icons";
import { MarkdownPreview } from "@/components/markdown-preview";

export function EditorSplit({
  content,
  setContent,
}: {
  content: string;
  setContent: (v: string) => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
      <LayerCard
        padding="none"
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
        role="region"
        aria-label="编辑"
      >
        <div className="px-4 py-2">
          <span className="text-xs font-medium text-basalt-muted-foreground">编辑</span>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="在这里写下您的想法... (支持 Markdown)"
            className="h-full min-h-80 w-full resize-none border-0 bg-transparent px-4 py-3 font-mono text-sm leading-relaxed shadow-none focus-visible:ring-0"
            spellCheck
          />
        </div>
      </LayerCard>

      <LayerCard
        padding="none"
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
        role="region"
        aria-label="预览"
      >
        <div className="px-4 py-2">
          <span className="text-xs font-medium text-basalt-muted-foreground">预览</span>
        </div>
        <div className="min-h-0 flex-1 overflow-auto px-4 py-3">
          <MarkdownPreview content={content} />
        </div>
      </LayerCard>
    </div>
  );
}

export function ErrorToast({ error, onClear }: { error: string; onClear: () => void }) {
  return (
    <div className="fixed bottom-[calc(var(--basalt-space-4)+var(--basalt-safe-bottom))] right-[calc(var(--basalt-space-4)+var(--basalt-safe-right))] z-50 flex items-center gap-2 rounded-basalt-widget bg-basalt-danger-solid px-4 py-2 text-basalt-danger-solid-foreground shadow-basalt-floating">
      <span className="text-sm">{error}</span>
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
