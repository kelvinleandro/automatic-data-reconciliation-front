import { apiRequest } from "@/lib/api-client";
import type {
  ImportJobResponse,
  ImportJobStatus,
  ImportPreviewResponse,
  ImportSourceType,
  MovementType,
  PaginatedResponse,
} from "@/types/api";

export interface ListImportsParams {
  sourceType?: ImportSourceType;
  status?: ImportJobStatus;
  page?: number;
  limit?: number;
}

export interface PreviewImportParams {
  file: File;
  columnMappingId?: string;
  limit?: number;
}

export interface UploadImportParams {
  file: File;
  sourceType: ImportSourceType;
  movementType: MovementType;
  columnMappingId: string;
  allowDuplicate?: boolean;
}

export function listImports(
  params: ListImportsParams = {},
): Promise<PaginatedResponse<ImportJobResponse>> {
  return apiRequest<PaginatedResponse<ImportJobResponse>>("/imports", {
    method: "GET",
    query: {
      sourceType: params.sourceType,
      status: params.status,
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });
}

export function getImportJob(id: string): Promise<ImportJobResponse> {
  return apiRequest<ImportJobResponse>(`/imports/${id}`, {
    method: "GET",
  });
}

export function previewImport(
  params: PreviewImportParams,
): Promise<ImportPreviewResponse> {
  const form = new FormData();
  form.append("file", params.file);
  if (params.columnMappingId) {
    form.append("columnMappingId", params.columnMappingId);
  }
  if (params.limit !== undefined) {
    form.append("limit", String(params.limit));
  }

  return apiRequest<ImportPreviewResponse>("/imports/preview", {
    method: "POST",
    body: form,
  });
}

export function uploadImport(
  params: UploadImportParams,
): Promise<ImportJobResponse> {
  const form = new FormData();
  form.append("file", params.file);
  form.append("sourceType", params.sourceType);
  form.append("movementType", params.movementType);
  form.append("columnMappingId", params.columnMappingId);
  if (params.allowDuplicate) {
    form.append("allowDuplicate", "true");
  }

  return apiRequest<ImportJobResponse>("/imports", {
    method: "POST",
    body: form,
  });
}

export function reprocessImport(id: string): Promise<ImportJobResponse> {
  return apiRequest<ImportJobResponse>(`/imports/${id}/reprocess`, {
    method: "POST",
  });
}
