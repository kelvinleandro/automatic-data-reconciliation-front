import { apiRequest } from "@/lib/api-client";
import type {
  DivergenceResponse,
  DivergenceStatus,
  DivergenceType,
  ManualMatchDto,
  ManualMatchResponse,
  PaginatedResponse,
} from "@/types/api";

export interface ListDivergencesParams {
  runId?: string;
  type?: DivergenceType;
  status?: DivergenceStatus;
  assignedTo?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export function listDivergences(
  params: ListDivergencesParams = {},
): Promise<PaginatedResponse<DivergenceResponse>> {
  return apiRequest<PaginatedResponse<DivergenceResponse>>("/divergences", {
    method: "GET",
    query: {
      runId: params.runId,
      type: params.type,
      status: params.status,
      assignedTo: params.assignedTo,
      from: params.from,
      to: params.to,
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });
}

export function getDivergence(id: string): Promise<DivergenceResponse> {
  return apiRequest<DivergenceResponse>(`/divergences/${id}`, {
    method: "GET",
  });
}

export function assignDivergence(
  id: string,
  assignedTo: string,
): Promise<DivergenceResponse> {
  return apiRequest<DivergenceResponse>(`/divergences/${id}/assign`, {
    method: "PATCH",
    body: { assignedTo },
  });
}

export function updateDivergenceStatus(
  id: string,
  payload: { status: DivergenceStatus; justification?: string },
): Promise<DivergenceResponse> {
  return apiRequest<DivergenceResponse>(`/divergences/${id}/status`, {
    method: "PATCH",
    body: payload,
  });
}

export function confirmDivergenceSuggestion(
  id: string,
  justification: string,
): Promise<DivergenceResponse> {
  return apiRequest<DivergenceResponse>(
    `/divergences/${id}/confirm-suggestion`,
    {
      method: "POST",
      body: { justification },
    },
  );
}

export function rejectDivergenceSuggestion(
  id: string,
  justification: string,
): Promise<DivergenceResponse> {
  return apiRequest<DivergenceResponse>(
    `/divergences/${id}/reject-suggestion`,
    {
      method: "POST",
      body: { justification },
    },
  );
}

export function createManualMatch(
  dto: ManualMatchDto,
): Promise<ManualMatchResponse> {
  return apiRequest<ManualMatchResponse>("/divergences/manual-match", {
    method: "POST",
    body: dto,
  });
}
