import { apiRequest } from "@/lib/api-client";
import type {
  ColumnMappingResponse,
  CreateColumnMappingDto,
  ImportSourceType,
  UpdateColumnMappingDto,
} from "@/types/api";

export function listColumnMappings(
  sourceType?: ImportSourceType,
): Promise<ColumnMappingResponse[]> {
  return apiRequest<ColumnMappingResponse[]>("/column-mappings", {
    method: "GET",
    query: { sourceType },
  });
}

export function getColumnMapping(id: string): Promise<ColumnMappingResponse> {
  return apiRequest<ColumnMappingResponse>(`/column-mappings/${id}`, {
    method: "GET",
  });
}

export function createColumnMapping(
  dto: CreateColumnMappingDto,
): Promise<ColumnMappingResponse> {
  return apiRequest<ColumnMappingResponse>("/column-mappings", {
    method: "POST",
    body: dto,
  });
}

export function updateColumnMapping(
  id: string,
  dto: UpdateColumnMappingDto,
): Promise<ColumnMappingResponse> {
  return apiRequest<ColumnMappingResponse>(`/column-mappings/${id}`, {
    method: "PATCH",
    body: dto,
  });
}

export function deleteColumnMapping(id: string): Promise<void> {
  return apiRequest<void>(`/column-mappings/${id}`, {
    method: "DELETE",
  });
}
