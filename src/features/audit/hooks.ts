"use client";

import { useQuery } from "@tanstack/react-query";
import {
  listAuditLogs,
  type ListAuditLogsParams,
} from "@/features/audit/api";

export const auditKeys = {
  all: ["audit-logs"] as const,
  list: (params: ListAuditLogsParams) =>
    [...auditKeys.all, "list", params] as const,
};

export function useAuditLogs(params: ListAuditLogsParams = {}) {
  return useQuery({
    queryKey: auditKeys.list(params),
    queryFn: () => listAuditLogs(params),
  });
}
