"use client";

import { LayerCard } from "@nocoo/basalt";
import { Badge } from "@nocoo/basalt/components/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@nocoo/basalt/components/table";
import { Database } from "@nocoo/basalt/icons";
import type { StorageScanResult } from "@/models/storage";

export function D1Section({ data }: { data: StorageScanResult["d1"] }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Database className="h-4 w-4 text-basalt-muted-foreground" strokeWidth={1.5} />
        <h3 className="text-sm font-medium">Cloudflare D1</h3>
        {data.connected ? (
          <Badge tone="success">connected</Badge>
        ) : (
          <Badge tone="danger">disconnected</Badge>
        )}
      </div>

      {data.connected && (
        <LayerCard padding="none" className="overflow-hidden">
          <Table density="compact">
            <TableHeader>
              <TableRow>
                <TableHead>Table</TableHead>
                <TableHead textAlign="end">Rows</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.tables.map((table) => (
                <TableRow key={table.name}>
                  <TableCell className="font-mono text-basalt-foreground">{table.name}</TableCell>
                  <TableCell textAlign="end" className="text-basalt-muted-foreground">
                    {table.rows.toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </LayerCard>
      )}
    </div>
  );
}
