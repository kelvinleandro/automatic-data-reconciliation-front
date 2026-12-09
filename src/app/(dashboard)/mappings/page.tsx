"use client";

import { Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/features/auth/context";
import { MappingFormDialog } from "@/features/mappings/components/mapping-form-dialog";
import { MappingsTable } from "@/features/mappings/components/mappings-table";
import {
  useColumnMappings,
  useDeleteColumnMapping,
} from "@/features/mappings/hooks";
import { canWriteOperations } from "@/lib/rbac";
import type { ColumnMappingResponse, ImportSourceType } from "@/types/api";

export default function ColumnMappingsPage() {
  const { user } = useAuth();
  const canWrite = canWriteOperations(user?.role);

  const [sourceFilter, setSourceFilter] = useState<ImportSourceType | "">("");
  const [formOpen, setFormOpen] = useState(false);
  const [editingMapping, setEditingMapping] =
    useState<ColumnMappingResponse | null>(null);
  const [deletingMapping, setDeletingMapping] =
    useState<ColumnMappingResponse | null>(null);

  const { data, isLoading, error } = useColumnMappings(
    sourceFilter || undefined,
  );
  const deleteMutation = useDeleteColumnMapping();

  function handleOpenCreate() {
    setEditingMapping(null);
    setFormOpen(true);
  }

  function handleOpenEdit(mapping: ColumnMappingResponse) {
    setEditingMapping(mapping);
    setFormOpen(true);
  }

  async function handleConfirmDelete() {
    if (!deletingMapping) return;
    try {
      await deleteMutation.mutateAsync(deletingMapping.id);
      setDeletingMapping(null);
    } catch {
      // Error surfaced via deleteMutation.error in modal
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Column Mappings
          </h1>
          <p className="text-sm text-muted-foreground">
            Reusable templates that map raw CSV/XLSX headers to normalized
            transaction fields.
          </p>
        </div>

        {canWrite && (
          <Button type="button" onClick={handleOpenCreate}>
            <Plus className="size-4" />
            New Mapping
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor="source-type-filter"
          className="text-xs font-medium text-muted-foreground"
        >
          Source Type
        </label>
        <select
          id="source-type-filter"
          value={sourceFilter}
          onChange={(e) =>
            setSourceFilter(e.target.value as ImportSourceType | "")
          }
          className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">All Sources</option>
          <option value="BANK_STATEMENT">Bank Statement</option>
          <option value="FINANCIAL_REPORT">Financial Report</option>
        </select>

        {sourceFilter && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSourceFilter("")}
          >
            Clear filter
          </Button>
        )}
      </div>

      {error ? <ErrorBanner error={error} /> : null}

      {isLoading ? (
        <div className="bg-card border border-border rounded-lg p-6 space-y-3">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="h-10 rounded bg-muted animate-pulse"
              aria-hidden="true"
            />
          ))}
        </div>
      ) : (
        <MappingsTable
          mappings={data ?? []}
          canWrite={canWrite}
          onEdit={handleOpenEdit}
          onDelete={(mapping) => {
            deleteMutation.reset();
            setDeletingMapping(mapping);
          }}
        />
      )}

      <MappingFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingMapping={editingMapping}
      />

      <Modal
        open={deletingMapping !== null}
        onClose={() => setDeletingMapping(null)}
        title="Delete Column Mapping"
        description="This action cannot be undone."
        size="sm"
      >
        <div className="space-y-4">
          {deleteMutation.error ? (
            <ErrorBanner error={deleteMutation.error} />
          ) : null}
          <p className="text-sm text-foreground">
            Are you sure you want to delete{" "}
            <span className="font-semibold">{deletingMapping?.name}</span>?
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingMapping(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => void handleConfirmDelete()}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
