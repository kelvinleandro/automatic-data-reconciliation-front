"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getReconciliationRun,
  listReconciliationRuns,
  listRunMatches,
  triggerReconciliationRun,
  type ListRunMatchesParams,
  type ListRunsParams,
} from "@/features/reconciliation/api";
import type {
  CreateReconciliationRunDto,
  ReconciliationRunStatus,
} from "@/types/api";

export function isRunActive(
  status: ReconciliationRunStatus | undefined,
): boolean {
  return status === "QUEUED" || status === "PROCESSING";
}

export const reconciliationKeys = {
  all: ["reconciliation"] as const,
  runs: (params: ListRunsParams) =>
    [...reconciliationKeys.all, "runs", params] as const,
  run: (id: string) => [...reconciliationKeys.all, "run", id] as const,
  matches: (runId: string, params: ListRunMatchesParams) =>
    [...reconciliationKeys.all, "matches", runId, params] as const,
};

export function useReconciliationRuns(params: ListRunsParams = {}) {
  return useQuery({
    queryKey: reconciliationKeys.runs(params),
    queryFn: () => listReconciliationRuns(params),
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      return items.some((run) => isRunActive(run.status)) ? 3000 : false;
    },
  });
}

export function useReconciliationRun(id: string, pollIntervalMs = 3000) {
  return useQuery({
    queryKey: reconciliationKeys.run(id),
    queryFn: () => getReconciliationRun(id),
    enabled: Boolean(id),
    refetchInterval: (query) =>
      isRunActive(query.state.data?.status) ? pollIntervalMs : false,
  });
}

export function useRunMatches(
  runId: string,
  params: ListRunMatchesParams = {},
) {
  return useQuery({
    queryKey: reconciliationKeys.matches(runId, params),
    queryFn: () => listRunMatches(runId, params),
    enabled: Boolean(runId),
  });
}

export function useTriggerReconciliationRun() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateReconciliationRunDto) =>
      triggerReconciliationRun(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reconciliationKeys.all });
    },
  });
}
