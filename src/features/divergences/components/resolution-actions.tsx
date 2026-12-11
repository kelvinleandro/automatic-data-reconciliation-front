"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  Link2,
  Loader2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/context";
import { ManualMatchDialog } from "@/features/divergences/components/manual-match-dialog";
import {
  useAssignDivergence,
  useConfirmSuggestion,
  useRejectSuggestion,
  useUpdateDivergenceStatus,
} from "@/features/divergences/hooks";
import {
  justificationSchema,
  requiresStatusJustification,
} from "@/features/divergences/schemas";
import { apiRequest } from "@/lib/api-client";
import {
  canAssignToAnyUser,
  canSelfAssignDivergence,
  canWriteOperations,
} from "@/lib/rbac";
import {
  DIVERGENCE_STATUSES,
  type DivergenceResponse,
  type DivergenceStatus,
  type UserResponse,
} from "@/types/api";

interface ResolutionActionsProps {
  divergence: DivergenceResponse;
}

const INPUT_CLASS =
  "flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ResolutionActions({ divergence }: ResolutionActionsProps) {
  const { user } = useAuth();
  const canWrite = canWriteOperations(user?.role);
  const adminCanAssignAny = canAssignToAnyUser(user?.role);
  const canSelfAssign = canSelfAssignDivergence(user?.role);

  const [selectedAssignee, setSelectedAssignee] = useState(
    divergence.assignedTo ?? "",
  );
  const [nextStatus, setNextStatus] = useState<DivergenceStatus>(
    divergence.status,
  );
  const [statusJustification, setStatusJustification] = useState("");
  const [statusError, setStatusError] = useState<string | null>(null);

  const [suggestionJustification, setSuggestionJustification] = useState("");
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [manualMatchOpen, setManualMatchOpen] = useState(false);

  // Only ADMIN is permitted to call GET /users (ANALYST receives 403)
  const { data: users = [] } = useQuery({
    queryKey: ["users", "assignable"],
    queryFn: () => apiRequest<UserResponse[]>("/users", { method: "GET" }),
    enabled: adminCanAssignAny,
  });

  const assignMutation = useAssignDivergence();
  const statusMutation = useUpdateDivergenceStatus();
  const confirmMutation = useConfirmSuggestion();
  const rejectMutation = useRejectSuggestion();

  if (!canWrite) {
    return (
      <div className="bg-card border border-border rounded-lg shadow-xs p-5 text-sm text-muted-foreground">
        Read-only access. Resolution actions require an ANALYST or ADMIN role.
      </div>
    );
  }

  const canActOnSuggestion =
    Boolean(divergence.matchId) &&
    (divergence.status === "OPEN" || divergence.status === "IN_REVIEW");

  const needsJustification = requiresStatusJustification(
    divergence.status,
    nextStatus,
  );

  async function handleStatusSubmit() {
    setStatusError(null);
    if (needsJustification) {
      const parsed = justificationSchema.safeParse(statusJustification);
      if (!parsed.success) {
        setStatusError(
          parsed.error.issues[0]?.message ?? "Justification is required",
        );
        return;
      }
    }

    await statusMutation.mutateAsync({
      id: divergence.id,
      status: nextStatus,
      justification: statusJustification.trim() || undefined,
    });
    setStatusJustification("");
  }

  async function handleSuggestionAction(action: "confirm" | "reject") {
    setSuggestionError(null);
    const parsed = justificationSchema.safeParse(suggestionJustification);
    if (!parsed.success) {
      setSuggestionError(
        parsed.error.issues[0]?.message ?? "Justification is required",
      );
      return;
    }

    if (action === "confirm") {
      await confirmMutation.mutateAsync({
        id: divergence.id,
        justification: parsed.data,
      });
    } else {
      await rejectMutation.mutateAsync({
        id: divergence.id,
        justification: parsed.data,
      });
    }
    setSuggestionJustification("");
  }

  return (
    <div className="space-y-5">
      {/* Assignment Card */}
      <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Assignment</h2>
        {assignMutation.error ? (
          <ErrorBanner error={assignMutation.error} />
        ) : null}

        {adminCanAssignAny ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Assign divergence to user"
              value={selectedAssignee}
              onChange={(e) => setSelectedAssignee(e.target.value)}
              className={`${INPUT_CLASS} max-w-xs`}
            >
              <option value="">Select a user...</option>
              {users
                .filter((u) => u.isActive)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
            </select>
            <Button
              type="button"
              size="sm"
              disabled={!selectedAssignee || assignMutation.isPending}
              onClick={() =>
                assignMutation.mutate({
                  id: divergence.id,
                  assignedTo: selectedAssignee,
                })
              }
            >
              {assignMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <UserCheck className="size-4" />
              )}
              Assign
            </Button>
          </div>
        ) : canSelfAssign && user ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={
              assignMutation.isPending || divergence.assignedTo === user.id
            }
            onClick={() =>
              assignMutation.mutate({
                id: divergence.id,
                assignedTo: user.id,
              })
            }
          >
            {assignMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <UserCheck className="size-4" />
            )}
            {divergence.assignedTo === user.id
              ? "Assigned to you"
              : "Assign to me"}
          </Button>
        ) : null}
      </div>

      {/* Suggestion Actions Card */}
      {canActOnSuggestion && (
        <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-3">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Suggested Match Decision
            </h2>
            <p className="text-xs text-muted-foreground">
              Confirming promotes the suggested match to Manual Matched and
              resolves this divergence. Rejecting frees its transactions for
              manual matching.
            </p>
          </div>

          {confirmMutation.error ? (
            <ErrorBanner error={confirmMutation.error} />
          ) : null}
          {rejectMutation.error ? (
            <ErrorBanner error={rejectMutation.error} />
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="suggestion-justification"
              className="text-xs font-medium text-foreground"
            >
              Decision Justification (3–2000 characters) *
            </label>
            <textarea
              id="suggestion-justification"
              rows={2}
              value={suggestionJustification}
              onChange={(e) => {
                setSuggestionJustification(e.target.value);
                setSuggestionError(null);
              }}
              placeholder="Document why you are confirming or rejecting this suggestion..."
              className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {suggestionError && (
              <p role="alert" className="text-xs text-destructive">
                {suggestionError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={confirmMutation.isPending || rejectMutation.isPending}
              onClick={() => void handleSuggestionAction("confirm")}
            >
              <CheckCircle2 className="size-4" />
              Confirm Suggestion
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={confirmMutation.isPending || rejectMutation.isPending}
              onClick={() => void handleSuggestionAction("reject")}
            >
              <XCircle className="size-4" />
              Reject Suggestion
            </Button>
          </div>
        </div>
      )}

      {/* Status Transition Card */}
      <div className="bg-card border border-border rounded-lg shadow-xs p-5 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Update Status</h2>
        {statusMutation.error ? (
          <ErrorBanner error={statusMutation.error} />
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="div-next-status" className="text-xs font-medium">
              Target Status
            </label>
            <select
              id="div-next-status"
              value={nextStatus}
              onChange={(e) => {
                setNextStatus(e.target.value as DivergenceStatus);
                setStatusError(null);
              }}
              className={INPUT_CLASS}
            >
              {DIVERGENCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="status-justification"
            className="text-xs font-medium text-foreground"
          >
            Justification {needsJustification ? "(required, 3–2000 chars) *" : "(optional)"}
          </label>
          <textarea
            id="status-justification"
            rows={2}
            value={statusJustification}
            onChange={(e) => {
              setStatusJustification(e.target.value);
              setStatusError(null);
            }}
            placeholder="e.g. Bank fee confirmed with treasury"
            className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          {statusError && (
            <p role="alert" className="text-xs text-destructive">
              {statusError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            size="sm"
            disabled={
              statusMutation.isPending || nextStatus === divergence.status
            }
            onClick={() => void handleStatusSubmit()}
          >
            {statusMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            Update Status
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setManualMatchOpen(true)}
          >
            <Link2 className="size-4" />
            Create Manual Match
          </Button>
        </div>
      </div>

      <ManualMatchDialog
        open={manualMatchOpen}
        onClose={() => setManualMatchOpen(false)}
        defaultRunId={divergence.runId}
      />
    </div>
  );
}
