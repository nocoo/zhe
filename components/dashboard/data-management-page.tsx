"use client";

import { LayerCard } from "@nocoo/basalt";
import { Button } from "@nocoo/basalt/components/button";
import { FileDropzone } from "@nocoo/basalt/components/file-dropzone";
import { CheckCircle, Database, Download, Upload } from "@nocoo/basalt/icons";
import { useSettingsViewModel } from "@/viewmodels/useSettingsViewModel";
import { DashboardPageHeader } from "./page-header";

export function DataManagementPage() {
  const { isExporting, isImporting, importResult, handleExport, handleImport, clearImportResult } =
    useSettingsViewModel();

  return (
    <div className="space-y-basalt-layout">
      <DashboardPageHeader icon={Database} title="数据管理" description="导入、导出链接数据" />
      {/* ── 数据导出 ──────────────────────────────────────────────── */}
      <LayerCard>
        <LayerCard.Header>
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <Download className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
            数据导出
          </h3>
        </LayerCard.Header>
        <LayerCard.Body>
          <p className="mb-4 text-sm text-basalt-muted-foreground">
            将所有链接数据导出为 JSON 文件，可用于备份或迁移。
          </p>
          <Button onClick={handleExport} disabled={isExporting} variant="outline" size="md">
            {isExporting ? "导出中..." : "导出链接"}
          </Button>
        </LayerCard.Body>
      </LayerCard>

      {/* ── 数据导入 ──────────────────────────────────────────────── */}
      <LayerCard>
        <LayerCard.Header>
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <Upload className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
            数据导入
          </h3>
        </LayerCard.Header>
        <LayerCard.Body>
          <p className="mb-4 text-sm text-basalt-muted-foreground">
            从 JSON 文件导入链接数据。已存在的短链接将被自动跳过。
          </p>

          {isImporting ? (
            <p className="text-sm text-basalt-muted-foreground">导入中...</p>
          ) : importResult ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <CheckCircle className="h-4 w-4 text-basalt-success" />
                <span>
                  导入完成：成功 <strong>{importResult.created}</strong> 条，跳过{" "}
                  <strong>{importResult.skipped}</strong> 条
                </span>
              </div>
              <Button onClick={clearImportResult} variant="outline" size="md">
                确定
              </Button>
            </div>
          ) : (
            <div data-testid="import-file-input">
              <FileDropzone
                label="选择 JSON 文件导入链接数据"
                description="仅支持 .json 备份文件，已存在的短链接将被自动跳过。"
                accept=".json"
                multiple={false}
                browseLabel="选择 JSON 文件"
                dropLabel="释放 JSON 文件以导入"
                onFilesAccepted={(files) => {
                  const file = files[0];
                  if (file) handleImport(file);
                }}
              />
            </div>
          )}
        </LayerCard.Body>
      </LayerCard>
    </div>
  );
}
