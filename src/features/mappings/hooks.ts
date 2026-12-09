"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createColumnMapping,
  deleteColumnMapping,
  listColumnMappings,
  updateColumnMapping,
} from "@/features/mappings/api";
import type {
  CreateColumnMappingDto,
  ImportSourceType,
  UpdateColumnMappingDto,
} from "@/types/api";

export const columnMappingKeys = {
  all: ["column-mappings"] as const,
  list: (sourceType?: ImportSourceType) =>
    [...columnMappingKeys.all, "list", sourceType ?? "ALL"] as const,
};

export function useColumnMappings(sourceType?: ImportSourceType) {
  return useQuery({
    queryKey: columnMappingKeys.list(sourceType),
    queryFn: () => listColumnMappings(sourceType),
  });
}

export function useCreateColumnMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateColumnMappingDto) => createColumnMapping(dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: columnMappingKeys.all });
    },
  });
}

export function useUpdateColumnMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateColumnMappingDto }) =>
      updateColumnMapping(id, dto),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: columnMappingKeys.all });
    },
  });
}

export function useDeleteColumnMapping() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteColumnMapping(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: columnMappingKeys.all });
    },
  });
}
