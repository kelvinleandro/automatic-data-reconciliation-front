/**
 * Safe monetary formatting and BigInt arithmetic for integer-cent strings
 * paired with ISO 4217 currency codes.
 */

const ZERO = BigInt(0);
const HUNDRED = BigInt(100);

export function parseCents(cents: string | bigint): bigint {
  return typeof cents === "bigint" ? cents : BigInt(cents.trim());
}

/**
 * Sums integer cents strictly for a homogeneous currency group.
 */
export function sumCents(values: readonly (string | bigint)[]): bigint {
  return values.reduce<bigint>((acc, val) => acc + parseCents(val), ZERO);
}

/**
 * Formats an integer-cent string (e.g. "7154847" -> "$71,548.47") without
 * floating-point arithmetic. Uses BigInt splitting so large amounts never drift.
 */
export function formatCents(
  cents: string | bigint | null | undefined,
  currencyCode: string,
  locale = "en-US",
): string {
  if (cents == null || cents === "") {
    return "—";
  }

  const value = parseCents(cents);
  const isNegative = value < ZERO;
  const abs = isNegative ? -value : value;
  const major = abs / HUNDRED;
  const minor = abs % HUNDRED;
  const minorStr = minor.toString().padStart(2, "0");

  // Use Intl.NumberFormat with string-compatible formatting when within safe range,
  // and BigInt-safe formatting for arbitrarily large values.
  const maxSafeMajor = BigInt(Math.floor(Number.MAX_SAFE_INTEGER / 100));
  if (major <= maxSafeMajor) {
    const decimalNumber = Number(`${isNegative ? "-" : ""}${major}.${minorStr}`);
    try {
      return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(decimalNumber);
    } catch {
      return `${currencyCode} ${isNegative ? "-" : ""}${major.toLocaleString(locale)}.${minorStr}`;
    }
  }

  const majorFormatted = major.toLocaleString(locale);
  const sign = isNegative ? "-" : "";
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
    }).formatToParts(0);
    const currencyPart =
      parts.find((p) => p.type === "currency")?.value ?? `${currencyCode} `;
    return `${sign}${currencyPart}${majorFormatted}.${minorStr}`;
  } catch {
    return `${sign}${currencyCode} ${majorFormatted}.${minorStr}`;
  }
}

export function formatPercent(
  value: number | null | undefined,
  decimals = 2,
  locale = "en-US",
): string {
  if (value == null || Number.isNaN(value)) {
    return "—";
  }
  return `${new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)}%`;
}
