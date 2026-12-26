"use client";

import { Button } from "@nocoo/basalt/components/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@nocoo/basalt/components/table";
import { Copy } from "@nocoo/basalt/icons";
import type { OpenApiSpec } from "@/models/webhook";

// ---- Method / param / response tables --------------------------------------

export function MethodsTable({ spec }: { spec: OpenApiSpec }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-basalt-muted-foreground">支持的方法</p>
      <Table density="compact" className="text-xs">
        <TableHeader>
          <TableRow>
            <TableHead>方法</TableHead>
            <TableHead>说明</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {(["head", "get", "post"] as const).map((method) => {
            const op = spec.paths["/"][method];
            return (
              <TableRow key={method}>
                <TableCell className="font-mono">{method.toUpperCase()}</TableCell>
                <TableCell className="text-basalt-muted-foreground">{op.summary}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

type PostProperty = {
  type: string;
  description?: string;
  maxLength?: number;
  minLength?: number;
  pattern?: string;
  format?: string;
};

export function PostParamsTable({
  properties,
  required,
}: {
  properties: Record<string, PostProperty>;
  required: string[];
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-basalt-muted-foreground">POST 请求参数</p>
      <Table density="compact" className="text-xs">
        <TableHeader>
          <TableRow>
            <TableHead>参数</TableHead>
            <TableHead>类型</TableHead>
            <TableHead>必填</TableHead>
            <TableHead>说明</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Object.entries(properties).map(([name, prop]) => (
            <TableRow key={name}>
              <TableCell className="font-mono">{name}</TableCell>
              <TableCell className="text-basalt-muted-foreground">{prop.type}</TableCell>
              <TableCell>{required.includes(name) ? "是" : "否"}</TableCell>
              <TableCell className="text-basalt-muted-foreground">{prop.description}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function ErrorCodesTable({
  responses,
}: {
  responses: Record<string, { description: string }>;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-basalt-muted-foreground">错误码</p>
      <Table density="compact" className="text-xs">
        <TableHeader>
          <TableRow>
            <TableHead>状态码</TableHead>
            <TableHead>说明</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Object.entries(responses)
            .filter(([code]) => Number(code) >= 400)
            .map(([code, resp]) => (
              <TableRow key={code}>
                <TableCell className="font-mono">{code}</TableCell>
                <TableCell className="text-basalt-muted-foreground">{resp.description}</TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ---- Curl + JSON examples --------------------------------------------------

export function CurlExamples({
  webhookUrl,
  tmpUploadUrl,
}: {
  webhookUrl: string;
  tmpUploadUrl: string | null;
}) {
  return (
    <>
      <div className="space-y-2">
        <p className="text-xs text-basalt-muted-foreground">请求示例</p>
        <pre className="overflow-x-auto rounded-basalt-widget bg-basalt-accent px-3 py-2 text-xs leading-relaxed">
          {`# HEAD\ncurl -I ${webhookUrl}\n\n# GET\ncurl ${webhookUrl}\n\n# POST\ncurl -X POST ${webhookUrl} \\\n  -H "Content-Type: application/json" \\\n  -d '{"url": "https://example.com/page", "note": "Interesting article"}'`}
        </pre>
      </div>

      {tmpUploadUrl && (
        <div className="space-y-2" data-testid="tmp-upload-docs">
          <p className="text-xs text-basalt-muted-foreground">临时文件上传</p>
          <p className="text-xs text-basalt-muted-foreground">
            使用相同令牌上传临时文件到 R2 存储，文件在{" "}
            <strong className="text-basalt-foreground">1 小时</strong>后自动清理。最大文件大小 10
            MB。
          </p>
          <pre className="overflow-x-auto rounded-basalt-widget bg-basalt-accent px-3 py-2 text-xs leading-relaxed">
            {`# Upload a file\ncurl -X POST ${tmpUploadUrl} \\\n  -F "file=@myfile.zip"`}
          </pre>
        </div>
      )}
    </>
  );
}

export function PostResponseFormat() {
  return (
    <div className="space-y-2">
      <p className="text-xs text-basalt-muted-foreground">POST 响应格式</p>
      <pre className="overflow-x-auto rounded-basalt-widget bg-basalt-accent px-3 py-2 text-xs leading-relaxed">
        {JSON.stringify(
          {
            slug: "(string) The generated or custom slug",
            shortUrl: "(string) The full short URL",
            originalUrl: "(string) The original URL",
          },
          null,
          2,
        )}
      </pre>
    </div>
  );
}

// ---- Static informational blocks -------------------------------------------

export function RateLimitNote({ rateLimit }: { rateLimit: number }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-basalt-muted-foreground">速率限制</p>
      <p className="text-xs text-basalt-muted-foreground">
        每个令牌最多 <strong className="text-basalt-foreground">{rateLimit}</strong> 次请求 /
        分钟（仅限 POST）
      </p>
    </div>
  );
}

export function BehaviorNotes() {
  return (
    <div className="space-y-2">
      <p className="text-xs text-basalt-muted-foreground">行为说明</p>
      <ul className="list-disc space-y-1 pl-4 text-xs text-basalt-muted-foreground">
        <li>
          幂等：如果同一 URL 已被缩短，返回已有链接（200）而非创建新链接（201）。此时
          customSlug、folder、note 参数被忽略。
        </li>
      </ul>
    </div>
  );
}

export function AgentPromptSection({
  agentPrompt,
  copyToClipboard,
}: {
  agentPrompt: string;
  copyToClipboard: (text: string) => void | Promise<void>;
}) {
  return (
    <div
      className="space-y-2 border-t border-basalt-border/50 pt-4"
      data-testid="webhook-agent-prompt"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-basalt-foreground">AI Agent Prompt</p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => copyToClipboard(agentPrompt)}
          aria-label="复制 Prompt"
          data-testid="copy-agent-prompt-btn"
        >
          <Copy className="h-3 w-3" />
          复制
        </Button>
      </div>
      <p className="text-xs text-basalt-muted-foreground">
        将以下 Prompt 复制给 AI Agent，它将自动了解如何调用此 Webhook，并可通过 GET 请求发现完整的
        OpenAPI 3.1 Schema。
      </p>
      <pre
        className="max-h-64 overflow-auto whitespace-pre-wrap rounded-basalt-widget bg-basalt-accent px-3 py-2 text-xs leading-relaxed"
        data-testid="agent-prompt-content"
      >
        {agentPrompt}
      </pre>
    </div>
  );
}
