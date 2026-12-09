"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  fetchTransactionsByIds,
  listTransactions,
  type ListTransactionsParams,
} from "@/features/transactions/api";

export const transactionKeys = {
  all: ["transactions"] as const,
  list: (params: ListTransactionsParams) =>
    [...transactionKeys.all, "list", params] as const,
  batch: (sortedIds: string[]) =>
    [...transactionKeys.all, "batch", sortedIds] as const,
};

export function useTransactions(
  params: ListTransactionsParams = {},
  enabled = true,
) {
  return useQuery({
    queryKey: transactionKeys.list(params),
    queryFn: () => listTransactions(params),
    enabled,
  });
}

/**
 * Reusable batch hydration hook for Matches and Divergences screens.
 * Deduplicates and sorts IDs for stable cache keys, fetching chunks of <=100 UUIDs.
 */
export function useTransactionsByIds(
  ids: readonly (string | null | undefined)[],
) {
  const sortedUniqueIds = useMemo(
    () =>
      Array.from(
        new Set(ids.filter((id): id is string => Boolean(id && id.trim()))),
      ).sort(),
    [ids],
  );

  return useQuery({
    queryKey: transactionKeys.batch(sortedUniqueIds),
    queryFn: () => fetchTransactionsByIds(sortedUniqueIds),
    enabled: sortedUniqueIds.length > 0,
    staleTime: 60_000,
  });
}
