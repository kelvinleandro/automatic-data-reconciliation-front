import { expect, test } from "@playwright/test";
import { installMockApi } from "./helpers/mock-api";

test.describe("V1 End-to-End Smoke Flow", () => {
  test("login -> mapping -> preview/upload -> run -> resolve divergence -> export report", async ({
    page,
  }) => {
    const pageErrors: Error[] = [];
    page.on("pageerror", (err) => pageErrors.push(err));

    await installMockApi(page);

    // 1. Login
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@reconciliation.local");
    await page.getByLabel("Password").fill("Admin12345!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText("68.29%")).toBeVisible();

    // 2. Column Mappings
    await page.getByRole("link", { name: "Column Mappings" }).click();
    await expect(page.getByText("Bank Statement Standard")).toBeVisible();
    await page.getByRole("button", { name: "New Mapping" }).click();
    await page.getByLabel("Template Name *").fill("ERP Standard V1");
    await page.getByLabel("Transaction Date *").fill("DocDate");
    await page.getByLabel("Amount *").fill("NetAmount");
    await page.getByLabel("Currency Code *").fill("Curr");
    await page.getByRole("button", { name: "Create Mapping" }).click();
    await expect(page.getByText("ERP Standard V1")).toBeVisible();

    // 3. Preview & Upload Import
    await page.getByRole("link", { name: "Imports" }).click();
    await page.getByRole("button", { name: "Import File" }).click();
    await page.getByLabel("Column Mapping *").selectOption("map-1");
    await page.getByLabel(/File \(.csv or .xlsx/i).setInputFiles({
      name: "bank-december.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "TransactionDate,BankAmount,CurrencyCode\n2025-12-07,71548.47,USD",
      ),
    });
    await page.getByRole("button", { name: "Preview Mapping" }).click();
    await expect(page.getByText("71,548.47")).toBeVisible();
    await page.getByRole("button", { name: "Start Import" }).click();
    await expect(page).toHaveURL(/\/imports\/job-1/);
    await expect(
      page.getByRole("heading", { name: "bank-december.csv" }),
    ).toBeVisible();

    // 4. Trigger Reconciliation Run
    await page.getByRole("link", { name: "Reconciliation", exact: true }).click();
    await page.getByRole("button", { name: "Run Reconciliation" }).click();
    await page.getByLabel("Period Start *").fill("2025-12-01");
    await page.getByLabel("Period End *").fill("2025-12-31");
    await page.getByRole("button", { name: "Start Run" }).click();
    await expect(page).toHaveURL(/\/reconciliation\/run-1/);

    // 5. Resolve Divergence
    await page.getByRole("button", { name: "View Divergences" }).click();
    await expect(page).toHaveURL(/\/divergences\?runId=run-1/);
    await page.getByRole("link", { name: "Resolve" }).click();
    await expect(page).toHaveURL(/\/divergences\/div-1/);
    await page
      .getByLabel(/Decision Justification/i)
      .fill("Bank fee verified with treasury");
    await page.getByRole("button", { name: "Confirm Suggestion" }).click();
    await expect(
      page.getByText("Bank fee verified with treasury"),
    ).toBeVisible();

    // 6. Reports & Export
    await page.getByRole("link", { name: "Reports", exact: true }).click();
    await expect(page.getByText("$500,000.00")).toBeVisible();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(
      "reconciliation-report-run-1.csv",
    );

    expect(pageErrors).toHaveLength(0);
  });
});
