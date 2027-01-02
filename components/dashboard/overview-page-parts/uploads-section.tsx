"use client";

import { LayerCard } from "@nocoo/basalt";
import { SectionRule } from "@nocoo/basalt/components/section-rule";
import { FileType, HardDrive, ImageIcon, Upload } from "@nocoo/basalt/icons";
import type { OverviewStats } from "@/models/overview";
import { formatClickCount, formatStorageSize } from "@/models/overview";
import { BreakdownDonut, StatCard, UploadTrendChart } from "./charts";

export function UploadsSection({ stats }: { stats: OverviewStats }) {
  return (
    <SectionRule title="图床统计" data-testid="section-uploads">
      <div className="space-y-4 md:space-y-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
          <StatCard
            label="总上传数"
            value={formatClickCount(stats.totalUploads)}
            icon={ImageIcon}
            sparkline={stats.uploadTrend.map((p) => p.uploads)}
            index={0}
          />
          <StatCard
            label="存储用量"
            value={formatStorageSize(stats.totalStorageBytes)}
            icon={HardDrive}
            index={1}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
          <LayerCard className="min-w-0 lg:col-span-2">
            <LayerCard.Header>
              <div className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
                <h3 className="text-sm font-medium">上传趋势</h3>
              </div>
            </LayerCard.Header>
            <LayerCard.Body>
              <UploadTrendChart data={stats.uploadTrend} />
            </LayerCard.Body>
          </LayerCard>

          <LayerCard className="min-w-0">
            <LayerCard.Header>
              <div className="flex items-center gap-2">
                <FileType className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
                <h3 className="text-sm font-medium">文件类型</h3>
              </div>
            </LayerCard.Header>
            <LayerCard.Body>
              <BreakdownDonut data={stats.fileTypeBreakdown} />
            </LayerCard.Body>
          </LayerCard>
        </div>
      </div>
    </SectionRule>
  );
}
