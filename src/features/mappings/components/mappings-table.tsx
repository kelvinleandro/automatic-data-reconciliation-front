"use client";

import { Columns3, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/dates";
import type { ColumnMappingResponse } from "@/types/api";

interface MappingsTableProps {
  mappings: ColumnMappingResponse[];
  canWrite: boolean;
  onEdit: (mapping: ColumnMappingResponse) => void;
  onDelete: (mapping: ColumnMappingResponse) => void;
}

export function MappingsTable({
  mappings,
  canWrite,
  onEdit,
  onDelete,
}: MappingsTableProps) {
  if (mappings.length === 0) {
    return (
      <div className="bg-card border border-border rounded-lg shadow-xs p-12 text-center space-y-2">
        <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Columns3 className="size-5" aria-hidden="true" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">
          No column mappings found
        </h3>
        <p className="text-xs text-muted-foreground">
          Create a column mapping template to standardize CSV/XLSX imports.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-muted/50 border-b border-border text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Movement</th>
              <th className="px-4 py-3">Formats</th>
              <th className="px-4 py-3">Mapped Columns</th>
              <th className="px-4 py-3">Updated</th>
              {canWrite && <th className="px-4 py-3 text-right">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60 text-sm">
            {mappings.map((mapping) => {
              const columnEntries = Object.entries(
                mapping.mappingConfig.columns,
              ).filter(([, value]) => Boolean(value));

              return (
                <tr
                  key={mapping.id}
                  className="hover:bg-muted/40 transition-colors"
                >
                  <td className="px-4 py-3 font-medium text-foreground">
                    {mapping.name}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={mapping.sourceType} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={mapping.movementType} />
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
                    {mapping.mappingConfig.dateFormat} /{" "}
                    {mapping.mappingConfig.numberFormat}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1 max-w-md">
                      {columnEntries.map(([key, header]) => (
                        <span
                          key={key}
                          className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 text-[11px] font-mono text-foreground"
                        >
                          {key}: {header}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {formatDateTime(mapping.updatedAt)}
                  </td>
                  {canWrite && (
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${mapping.name}`}
                          onClick={() => onEdit(mapping)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${mapping.name}`}
                          onClick={() => onDelete(mapping)}
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
