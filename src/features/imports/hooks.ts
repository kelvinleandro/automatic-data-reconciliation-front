"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getImportJob,
  listImports,
  reprocessImport,
  type ListImportsParams,
} from "@/features/imports/api";
import type { ImportJobStatus } from "@/types/api";

const ACTIVE_IMPORT_STATUSES: ReadonlySet<ImportJobStatus> = new Set([
  "PENDING",
  "QUEUED",
  "PROCESSING",
  "RECONCILING",
]);

export function isImportJobActive(status: ImportJobStatus | undefined): boolean {
  return status ? ACTIVE_IMPORT_STATUSES.has(status) : false;
}

export const importKeys = {
  all: ["imports"] as const,
  list: (params: ListImportsParams) => [...importKeys.all, "list", params] as const,
  detail: (id: string) => [...importKeys.all, "detail", id] as const,
};

export function useImports(params: ListImportsParams = {}) {
  return useQuery({
    queryKey: importKeys.list(params),
    queryFn: () => listImports(params),
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      return items.some((job) => isImportJobActive(job.status)) ? 3000 : false;
    },
  });
}

export function useImportJob(id: string, pollIntervalMs = 3000) {
  return useQuery({
    queryKey: importKeys.detail(id),
    queryFn: () => getImportJob(id),
    enabled: Boolean(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return isImportJobActive(status) ? pollIntervalMs : false;
    },
  });
}

export function useReprocessImport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => reprocessImport(id),
    onSuccess: (updatedJob) => {
      queryClient.setQueryData(importKeys.detail(updatedJob.id), updatedJob);
      void queryClient.invalidateQueries({ queryKey: importKeys.all });
    },
  });
}
