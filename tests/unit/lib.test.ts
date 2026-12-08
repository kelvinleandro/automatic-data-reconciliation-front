import { describe, expect, it } from "vitest";
import { formatDateTime, formatIsoDate, isValidIsoDate } from "@/lib/dates";
import { formatCents, formatPercent, parseCents, sumCents } from "@/lib/money";
import {
  canAssignToAnyUser,
  canManageReconciliationConfigs,
  canManageUsers,
  canSelfAssignDivergence,
  canWriteOperations,
  hasRole,
  isAdmin,
  isAnalyst,
  isViewer,
} from "@/lib/rbac";

describe("money utilities", () => {
  it("parses and sums integer cents using BigInt without float drift", () => {
    expect(parseCents("7154847")).toBe(BigInt("7154847"));
    expect(parseCents("-500")).toBe(BigInt("-500"));
    expect(sumCents(["10", "20", "30"])).toBe(BigInt("60"));
    expect(sumCents(["9007199254740993", "1"])).toBe(
      BigInt("9007199254740994"),
    );
  });

  it("formats positive, zero, negative, and multi-currency cents in en-US", () => {
    expect(formatCents("7154847", "USD")).toBe("$71,548.47");
    expect(formatCents("0", "USD")).toBe("$0.00");
    expect(formatCents("-12505", "USD")).toBe("-$125.05");
    expect(formatCents("100000", "BRL")).toContain("1,000.00");
    expect(formatCents("25099", "EUR")).toContain("250.99");
  });

  it("formats arbitrarily large BigInt amounts safely without precision loss", () => {
    expect(formatCents("99999999999999999999", "USD")).toBe(
      "$999,999,999,999,999,999.99",
    );
    expect(formatCents("-99999999999999999999", "USD")).toBe(
      "-$999,999,999,999,999,999.99",
    );
  });

  it("returns em-dash for null, undefined, or empty cents", () => {
    expect(formatCents(null, "USD")).toBe("—");
    expect(formatCents(undefined, "USD")).toBe("—");
    expect(formatCents("", "USD")).toBe("—");
  });

  it("formats percentages safely", () => {
    expect(formatPercent(68.29)).toBe("68.29%");
    expect(formatPercent(0)).toBe("0.00%");
    expect(formatPercent(null)).toBe("—");
  });
});

describe("date utilities", () => {
  it("validates strict YYYY-MM-DD calendar dates", () => {
    expect(isValidIsoDate("2025-12-31")).toBe(true);
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2025-02-29")).toBe(false);
    expect(isValidIsoDate("2025-13-01")).toBe(false);
    expect(isValidIsoDate("31/12/2025")).toBe(false);
  });

  it("formats YYYY-MM-DD dates in UTC without timezone shift", () => {
    expect(formatIsoDate("2025-12-07")).toBe("Dec 07, 2025");
    expect(formatIsoDate(null)).toBe("—");
  });

  it("formats UTC ISO-8601 timestamps", () => {
    const formatted = formatDateTime("2026-12-06T12:00:00.000Z");
    expect(formatted).toContain("2026");
    expect(formatDateTime(null)).toBe("—");
  });
});

describe("rbac helpers", () => {
  it("identifies roles accurately", () => {
    expect(isAdmin("ADMIN")).toBe(true);
    expect(isAnalyst("ANALYST")).toBe(true);
    expect(isViewer("VIEWER")).toBe(true);
    expect(isAdmin("ANALYST")).toBe(false);
  });

  it("enforces operational vs admin-only permissions", () => {
    expect(canWriteOperations("ADMIN")).toBe(true);
    expect(canWriteOperations("ANALYST")).toBe(true);
    expect(canWriteOperations("VIEWER")).toBe(false);
    expect(canWriteOperations(null)).toBe(false);

    expect(canManageUsers("ADMIN")).toBe(true);
    expect(canManageUsers("ANALYST")).toBe(false);
    expect(canManageUsers("VIEWER")).toBe(false);

    expect(canManageReconciliationConfigs("ADMIN")).toBe(true);
    expect(canManageReconciliationConfigs("ANALYST")).toBe(false);
  });

  it("enforces divergence assignment rules (ADMIN any user, ANALYST self-assign)", () => {
    expect(canAssignToAnyUser("ADMIN")).toBe(true);
    expect(canAssignToAnyUser("ANALYST")).toBe(false);
    expect(canAssignToAnyUser("VIEWER")).toBe(false);

    expect(canSelfAssignDivergence("ADMIN")).toBe(true);
    expect(canSelfAssignDivergence("ANALYST")).toBe(true);
    expect(canSelfAssignDivergence("VIEWER")).toBe(false);
  });

  it("checks allowed roles list via hasRole", () => {
    expect(hasRole("ANALYST", ["ADMIN", "ANALYST"])).toBe(true);
    expect(hasRole("VIEWER", ["ADMIN", "ANALYST"])).toBe(false);
    expect(hasRole(undefined, ["ADMIN"])).toBe(false);
  });
});
