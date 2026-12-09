"use client";

import { Pencil, Plus, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { useAuth } from "@/features/auth/context";
import { useReconciliationConfigs } from "@/features/reconciliation-configs/api";
import { ConfigFormDialog } from "@/features/reconciliation-configs/components/config-form-dialog";
import { formatDateTime } from "@/lib/dates";
import { canManageReconciliationConfigs } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type { ReconciliationConfigResponse } from "@/types/api";

export default function ReconciliationConfigsPage() {
  const { user } = useAuth();
  const canManage = canManageReconciliationConfigs(user?.role);

  const { data, isLoading, error } = useReconciliationConfigs();
  const [formOpen, setFormOpen] = useState(false);
  const [editingConfig, setEditingConfig] =
    useState<ReconciliationConfigResponse | null>(null);

  function handleOpenCreate() {
    setEditingConfig(null);
    setFormOpen(true);
  }

  function handleOpenEdit(config: ReconciliationConfigResponse) {
    setEditingConfig(config);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Reconciliation Configs
          </h1>
          <p className="text-sm text-muted-foreground">
            Confidence thresholds, variance tolerances, and scoring weights used
            by the matching engine.
          </p>
        </div>

        {canManage && (
          <Button type="button" onClick={handleOpenCreate}>
            <Plus className="size-4" />
            New Configuration
          </Button>
        )}
      </div>

      {error ? <ErrorBanner error={error} /> : null}

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="h-52 rounded-lg border border-border bg-card p-5 animate-pulse"
            />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <div className="bg-card border border-border rounded-lg shadow-xs p-12 text-center space-y-2">
          <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <SlidersHorizontal className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            No reconciliation configurations found
          </h3>
          <p className="text-xs text-muted-foreground">
            Create a configuration profile to define matching rules and
            thresholds.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data.map((config) => (
            <div
              key={config.id}
              className={cn(
                "bg-card border rounded-lg shadow-xs p-5 space-y-4",
                config.isActive
                  ? "border-emerald-300 ring-1 ring-emerald-200/70"
                  : "border-border",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground">
                      {config.name}
                    </h2>
                    <StatusBadge
                      value={config.isActive ? "ACTIVE" : "INACTIVE"}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Updated {formatDateTime(config.updatedAt)}
                  </p>
                </div>

                {canManage && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEdit(config)}
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border">
                <div>
                  <p className="text-xs text-muted-foreground">Auto-Match</p>
                  <p className="text-sm font-semibold tabular-nums">
                    ≥ {config.autoMatchThreshold}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Suggestion</p>
                  <p className="text-sm font-semibold tabular-nums">
                    ≥ {config.suggestionThreshold}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Amount Tol.
                  </p>
                  <p className="text-sm font-semibold tabular-nums">
                    ±{config.amountTolerancePercent}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Date Window</p>
                  <p className="text-sm font-semibold tabular-nums">
                    ±{config.dateWindowDays}d
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border">
                <span>
                  1:N / N:1:{" "}
                  <strong className="text-foreground">
                    {config.enableOneToMany
                      ? `Enabled (max ${config.maxAggregateGroupSize})`
                      : "Disabled"}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Object.entries(config.rulesWeights).map(([rule, weight]) => (
                  <span
                    key={rule}
                    className="inline-flex items-center rounded bg-muted px-2 py-0.5 text-[11px] font-mono text-foreground"
                  >
                    {rule}: {weight}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {canManage && (
        <ConfigFormDialog
          open={formOpen}
          onClose={() => setFormOpen(false)}
          editingConfig={editingConfig}
        />
      )}
    </div>
  );
}
