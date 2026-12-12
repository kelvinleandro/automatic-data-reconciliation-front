import type { Page } from "@playwright/test";

const MOCK_USER = {
  id: "u-admin-1",
  name: "System Administrator",
  email: "admin@reconciliation.local",
  role: "ADMIN",
  isActive: true,
  createdAt: "2026-12-06T12:00:00.000Z",
  updatedAt: "2026-12-06T12:00:00.000Z",
};

export async function installMockApi(page: Page) {
  let authenticated = false;

  const mappings = [
    {
      id: "map-1",
      name: "Bank Statement Standard",
      sourceType: "BANK_STATEMENT",
      movementType: "GENERAL",
      mappingConfig: {
        columns: {
          transactionDate: "TransactionDate",
          amount: "BankAmount",
          currencyCode: "CurrencyCode",
          referenceCode: "BankReference",
        },
        dateFormat: "YYYY-MM-DD",
        numberFormat: "EN_US",
      },
      createdBy: MOCK_USER.id,
      createdAt: "2026-12-06T12:00:00.000Z",
      updatedAt: "2026-12-06T12:00:00.000Z",
    },
  ];

  const importJob = {
    id: "job-1",
    fileName: "bank-december.csv",
    fileHash: "e3b0c44298fc1c149afbf4c8996fb924",
    mimeType: "text/csv",
    storageKey: "imports/job-1/bank-december.csv",
    sourceType: "BANK_STATEMENT",
    movementType: "GENERAL",
    columnMappingId: "map-1",
    status: "NORMALIZED",
    totalRows: 100,
    processedRows: 100,
    errorRows: 0,
    errorSummary: null,
    uploadedBy: MOCK_USER.id,
    createdAt: "2026-12-06T12:00:00.000Z",
    completedAt: "2026-12-06T12:01:00.000Z",
  };

  const run = {
    id: "run-1",
    configId: "cfg-1",
    periodStart: "2025-12-01",
    periodEnd: "2025-12-31",
    bankImportJobId: "job-1",
    financialImportJobId: null,
    status: "COMPLETED",
    summary: {
      autoMatchedCount: 60,
      suggestedCount: 8,
      divergencesCreated: 12,
    },
    triggeredBy: MOCK_USER.id,
    createdAt: "2026-12-06T12:00:00.000Z",
    completedAt: "2026-12-06T12:02:00.000Z",
  };

  let divergence = {
    id: "div-1",
    runId: "run-1",
    matchId: "match-1",
    primaryTransactionId: "tx-bank-1",
    type: "AMOUNT_MISMATCH",
    status: "OPEN",
    assignedTo: null as string | null,
    justification: null as string | null,
    resolvedBy: null as string | null,
    resolvedAt: null as string | null,
    createdAt: "2026-12-06T12:02:00.000Z",
    updatedAt: "2026-12-06T12:02:00.000Z",
  };

  const sampleTxs = [
    {
      id: "tx-bank-1",
      importJobId: "job-1",
      rowNumber: 1,
      sourceType: "BANK_STATEMENT",
      movementType: "GENERAL",
      externalId: "BNK-001",
      transactionDate: "2025-12-07",
      clearingDate: "2025-12-07",
      referenceCode: "REF-100",
      referenceCodeNormalized: "REF-100",
      currencyCode: "USD",
      amountCents: "7154847",
      direction: "UNKNOWN",
      counterpartyOriginal: "Acme Corp",
      counterpartyNormalized: "ACME CORP",
      descriptionOriginal: "Wire REF-100",
      descriptionNormalized: "WIRE REF-100",
      fingerprint: "fp-1",
      createdAt: "2026-12-06T12:00:00.000Z",
    },
  ];

  // BFF Auth Routes
  await page.route("**/api/auth/login", async (route) => {
    authenticated = true;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        accessToken: "mock-access-token",
        user: MOCK_USER,
      }),
    });
  });

  await page.route("**/api/auth/refresh", async (route) => {
    if (!authenticated) {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({
          statusCode: 401,
          error: "Unauthorized",
          message: "No active session",
        }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        accessToken: "mock-access-token",
        user: MOCK_USER,
      }),
    });
  });

  await page.route("**/api/auth/logout", async (route) => {
    authenticated = false;
    await route.fulfill({ status: 204 });
  });

  // Backend API Routes (http://localhost:3000/*)
  await page.route("http://localhost:3000/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const method = req.method();

    if (path === "/users" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([MOCK_USER]),
      });
    }

    if (path === "/column-mappings" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(mappings),
      });
    }

    if (path === "/column-mappings" && method === "POST") {
      const body = req.postDataJSON();
      const created = {
        id: `map-${mappings.length + 1}`,
        ...body,
        createdBy: MOCK_USER.id,
        createdAt: "2026-12-07T12:00:00.000Z",
        updatedAt: "2026-12-07T12:00:00.000Z",
      };
      mappings.push(created);
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(created),
      });
    }

    if (path === "/imports/preview" && method === "POST") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          format: "CSV",
          headers: ["TransactionDate", "BankAmount", "CurrencyCode"],
          rawRows: [
            {
              TransactionDate: "2025-12-07",
              BankAmount: "71,548.47",
              CurrencyCode: "USD",
            },
          ],
          mappedRows: [
            {
              transactionDate: "2025-12-07",
              amount: "71,548.47",
              currencyCode: "USD",
            },
          ],
        }),
      });
    }

    if (path === "/imports" && method === "POST") {
      return route.fulfill({
        status: 202,
        contentType: "application/json",
        body: JSON.stringify(importJob),
      });
    }

    if (path === "/imports" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [importJob],
          total: 1,
          page: 1,
          limit: 20,
        }),
      });
    }

    if (path === "/imports/job-1" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(importJob),
      });
    }

    if (path === "/transactions" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: sampleTxs,
          total: sampleTxs.length,
          page: 1,
          limit: 20,
        }),
      });
    }

    if (path === "/reconciliation/configs" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    }

    if (path === "/reconciliation/runs" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [run], total: 1, page: 1, limit: 20 }),
      });
    }

    if (path === "/reconciliation/runs" && method === "POST") {
      return route.fulfill({
        status: 202,
        contentType: "application/json",
        body: JSON.stringify(run),
      });
    }

    if (path === "/reconciliation/runs/run-1" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(run),
      });
    }

    if (path === "/reconciliation/runs/run-1/matches" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ items: [], total: 0, page: 1, limit: 20 }),
      });
    }

    if (path === "/divergences" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          items: [divergence],
          total: 1,
          page: 1,
          limit: 20,
        }),
      });
    }

    if (path === "/divergences/div-1" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(divergence),
      });
    }

    if (
      path === "/divergences/div-1/confirm-suggestion" &&
      method === "POST"
    ) {
      const body = req.postDataJSON();
      divergence = {
        ...divergence,
        status: "RESOLVED",
        justification: body.justification,
        resolvedBy: MOCK_USER.id,
        resolvedAt: "2026-12-07T12:05:00.000Z",
      };
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(divergence),
      });
    }

    if (path === "/reports/reconciliation" && method === "GET") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          scope: {
            runId: "run-1",
            periodStart: "2025-12-01",
            periodEnd: "2025-12-31",
          },
          totals: {
            bankTransactions: 100,
            financialTransactions: 105,
            autoMatchedCount: 60,
            manualMatchedCount: 10,
            totalReconciledMatches: 70,
            reconciliationRatePercent: 68.29,
            totalDivergences: 35,
          },
          byCurrency: [
            {
              currencyCode: "USD",
              bankTransactionCount: 100,
              financialTransactionCount: 105,
              bankTotalCents: "50000000",
              financialTotalCents: "49800000",
              reconciledBankCents: "40000000",
              reconciledFinancialCents: "40000000",
              pendingDifferenceCents: "200000",
            },
          ],
          divergencesByType: { AMOUNT_MISMATCH: 10 },
          divergencesByStatus: { OPEN: 10 },
        }),
      });
    }

    if (path === "/reports/reconciliation/export" && method === "GET") {
      return route.fulfill({
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition":
            'attachment; filename="reconciliation-report-run-1.csv"',
        },
        body: "currency,total\nUSD,500000.00",
      });
    }

    return route.fulfill({ status: 404 });
  });
}
