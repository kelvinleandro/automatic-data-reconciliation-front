"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assignDivergence,
  confirmDivergenceSuggestion,
  createManualMatch,
  getDivergence,
  listDivergences,
  rejectDivergenceSuggestion,
  updateDivergenceStatus,
  type ListDivergencesParams,
} from "@/features/divergences/api";
import { reconciliationKeys } from "@/features/reconciliation/hooks";
import { transactionKeys } from "@/features/transactions/hooks";
import type { DivergenceStatus, ManualMatchDto } from "@/types/api";

export const divergenceKeys = {
  all: ["divergences"] as const,
  list: (params: ListDivergencesParams) =>
    [...divergenceKeys.all, "list", params] as const,
  detail: (id: string) => [...divergenceKeys.all, "detail", id] as const,
};

export function useDivergences(params: ListDivergencesParams = {}) {
  return useQuery({
    queryKey: divergenceKeys.list(params),
    queryFn: () => listDivergences(params),
  });
}

export function useDivergence(id: string) {
  return useQuery({
    queryKey: divergenceKeys.detail(id),
    queryFn: () => getDivergence(id),
    enabled: Boolean(id),
  });
}

export function useAssignDivergence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, assignedTo }: { id: string; assignedTo: string }) =>
      assignDivergence(id, assignedTo),
    onSuccess: (updated) => {
      queryClient.setQueryData(divergenceKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: divergenceKeys.all });
    },
  });
}

export function useUpdateDivergenceStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      justification,
    }: {
      id: string;
      status: DivergenceStatus;
      justification?: string;
    }) => updateDivergenceStatus(id, { status, justification }),
    onSuccess: (updated) => {
      queryClient.setQueryData(divergenceKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: divergenceKeys.all });
    },
  });
}

export function useConfirmSuggestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      justification,
    }: {
      id: string;
      justification: string;
    }) => confirmDivergenceSuggestion(id, justification),
    onSuccess: (updated) => {
      queryClient.setQueryData(divergenceKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: divergenceKeys.all });
      void queryClient.invalidateQueries({ queryKey: reconciliationKeys.all });
    },
  });
}

export function useRejectSuggestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      justification,
    }: {
      id: string;
      justification: string;
    }) => rejectDivergenceSuggestion(id, justification),
    onSuccess: (updated) => {
      queryClient.setQueryData(divergenceKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: divergenceKeys.all });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}

export function useCreateManualMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ManualMatchDto) => createManualMatch(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: divergenceKeys.all });
      void queryClient.invalidateQueries({ queryKey: reconciliationKeys.all });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}
