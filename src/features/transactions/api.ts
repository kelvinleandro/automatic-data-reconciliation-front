import { apiRequest } from "@/lib/api-client";
import type {
  ImportSourceType,
  NormalizedTransactionResponse,
  PaginatedResponse,
} from "@/types/api";

export interface ListTransactionsParams {
  unmatched?: boolean;
  sourceType?: ImportSourceType;
  importJobId?: string;
  currencyCode?: string;
  periodStart?: string;
  periodEnd?: string;
  search?: string;
  ids?: string[];
  page?: number;
  limit?: number;
}

export function listTransactions(
  params: ListTransactionsParams = {},
): Promise<PaginatedResponse<NormalizedTransactionResponse>> {
  return apiRequest<PaginatedResponse<NormalizedTransactionResponse>>(
    "/transactions",
    {
      method: "GET",
      query: {
        unmatched:
          params.unmatched !== undefined ? String(params.unmatched) : undefined,
        sourceType: params.sourceType,
        importJobId: params.importJobId,
        currencyCode: params.currencyCode?.toUpperCase() || undefined,
        periodStart: params.periodStart,
        periodEnd: params.periodEnd,
        search: params.search,
        ids: params.ids?.length ? params.ids.join(",") : undefined,
        page: params.page ?? 1,
        limit: params.limit ?? 20,
      },
    },
  );
}

export function getTransaction(
  id: string,
): Promise<NormalizedTransactionResponse> {
  return apiRequest<NormalizedTransactionResponse>(`/transactions/${id}`, {
    method: "GET",
  });
}

const MAX_BATCH_IDS = 100;

/**
 * Deduplicates UUIDs, splits into chunks of up to 100 (API limit),
 * fetches in parallel via GET /transactions?ids=..., and returns a Map by id.
 */
export async function fetchTransactionsByIds(
  rawIds: readonly (string | null | undefined)[],
): Promise<Map<string, NormalizedTransactionResponse>> {
  const uniqueIds = Array.from(
    new Set(rawIds.filter((id): id is string => Boolean(id && id.trim()))),
  );

  const map = new Map<string, NormalizedTransactionResponse>();
  if (uniqueIds.length === 0) {
    return map;
  }

  const chunks: string[][] = [];
  for (let i = 0; i < uniqueIds.length; i += MAX_BATCH_IDS) {
    chunks.push(uniqueIds.slice(i, i + MAX_BATCH_IDS));
  }

  const responses = await Promise.all(
    chunks.map((chunk) =>
      listTransactions({
        ids: chunk,
        page: 1,
        limit: chunk.length,
      }),
    ),
  );

  for (const res of responses) {
    for (const tx of res.items) {
      map.set(tx.id, tx);
    }
  }

  return map;
}
