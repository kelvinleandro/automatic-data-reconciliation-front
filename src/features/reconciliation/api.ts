import { apiRequest } from "@/lib/api-client";
import type {
  CreateReconciliationRunDto,
  MatchCardinality,
  MatchStatus,
  MatchType,
  PaginatedResponse,
  ReconciliationMatchResponse,
  ReconciliationRunResponse,
  ReconciliationRunStatus,
} from "@/types/api";

export interface ListRunsParams {
  status?: ReconciliationRunStatus;
  page?: number;
  limit?: number;
}

export interface ListRunMatchesParams {
  status?: MatchStatus;
  matchType?: MatchType;
  cardinality?: MatchCardinality;
  page?: number;
  limit?: number;
}

export function triggerReconciliationRun(
  dto: CreateReconciliationRunDto,
): Promise<ReconciliationRunResponse> {
  return apiRequest<ReconciliationRunResponse>("/reconciliation/runs", {
    method: "POST",
    body: dto,
  });
}

export function listReconciliationRuns(
  params: ListRunsParams = {},
): Promise<PaginatedResponse<ReconciliationRunResponse>> {
  return apiRequest<PaginatedResponse<ReconciliationRunResponse>>(
    "/reconciliation/runs",
    {
      method: "GET",
      query: {
        status: params.status,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
    },
  );
}

export function getReconciliationRun(
  id: string,
): Promise<ReconciliationRunResponse> {
  return apiRequest<ReconciliationRunResponse>(`/reconciliation/runs/${id}`, {
    method: "GET",
  });
}

export function listRunMatches(
  runId: string,
  params: ListRunMatchesParams = {},
): Promise<PaginatedResponse<ReconciliationMatchResponse>> {
  return apiRequest<PaginatedResponse<ReconciliationMatchResponse>>(
    `/reconciliation/runs/${runId}/matches`,
    {
      method: "GET",
      query: {
        status: params.status,
        matchType: params.matchType,
        cardinality: params.cardinality,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
    },
  );
}
