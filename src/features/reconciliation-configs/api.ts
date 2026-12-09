"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api-client";
import type {
  CreateReconciliationConfigDto,
  ReconciliationConfigResponse,
  UpdateReconciliationConfigDto,
} from "@/types/api";

export function listReconciliationConfigs(): Promise<
  ReconciliationConfigResponse[]
> {
  return apiRequest<ReconciliationConfigResponse[]>("/reconciliation/configs", {
    method: "GET",
  });
}

export function createReconciliationConfig(
  dto: CreateReconciliationConfigDto,
): Promise<ReconciliationConfigResponse> {
  return apiRequest<ReconciliationConfigResponse>("/reconciliation/configs", {
    method: "POST",
    body: dto,
  });
}

export function updateReconciliationConfig(
  id: string,
  dto: UpdateReconciliationConfigDto,
): Promise<ReconciliationConfigResponse> {
  return apiRequest<ReconciliationConfigResponse>(
    `/reconciliation/configs/${id}`,
    {
      method: "PATCH",
      body: dto,
    },
  );
}

export const reconciliationConfigKeys = {
  all: ["reconciliation-configs"] as const,
};

export function useReconciliationConfigs() {
  return useQuery({
    queryKey: reconciliationConfigKeys.all,
    queryFn: listReconciliationConfigs,
  });
}

export function useCreateReconciliationConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateReconciliationConfigDto) =>
      createReconciliationConfig(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reconciliationConfigKeys.all,
      });
    },
  });
}

export function useUpdateReconciliationConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      dto,
    }: {
      id: string;
      dto: UpdateReconciliationConfigDto;
    }) => updateReconciliationConfig(id, dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: reconciliationConfigKeys.all,
      });
    },
  });
}
