import { apiRequest } from "@/lib/api-client";
import type { AuditLogResponse, PaginatedResponse } from "@/types/api";

export interface ListAuditLogsParams {
  actorUserId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export function listAuditLogs(
  params: ListAuditLogsParams = {},
): Promise<PaginatedResponse<AuditLogResponse>> {
  return apiRequest<PaginatedResponse<AuditLogResponse>>("/audit-logs", {
    method: "GET",
    query: {
      actorUserId: params.actorUserId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      from: params.from,
      to: params.to,
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });
}
