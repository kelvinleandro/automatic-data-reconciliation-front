import { cn } from "@/lib/utils";

export type BadgeTone =
  | "success"
  | "info"
  | "warning"
  | "attention"
  | "danger"
  | "neutral";

const TONE_STYLES: Record<BadgeTone, string> = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  info: "bg-blue-50 text-blue-700 border-blue-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  attention: "bg-violet-50 text-violet-700 border-violet-200",
  danger: "bg-red-50 text-red-700 border-red-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
};

const ENUM_TONES: Record<string, BadgeTone> = {
  // Success
  AUTO_MATCHED: "success",
  MANUAL_MATCHED: "success",
  NORMALIZED: "success",
  COMPLETED: "success",
  RESOLVED: "success",
  EXACT: "success",
  ACTIVE: "success",

  // Info
  QUEUED: "info",
  PROCESSING: "info",
  RECONCILING: "info",
  IN_REVIEW: "info",
  BANK_STATEMENT: "info",
  RECEIVABLE: "info",
  ADMIN: "info",

  // Warning
  SUGGESTED: "warning",
  AMBIGUOUS: "warning",
  NEAR_AMOUNT: "warning",
  NEAR_DATE: "warning",
  APPROXIMATE: "warning",
  AMOUNT_MISMATCH: "warning",
  DATE_MISMATCH: "warning",
  AMBIGUOUS_MATCH: "warning",
  POSSIBLE_DUPLICATE: "warning",
  PENDING: "warning",

  // Attention / Special
  AGGREGATE: "attention",
  AGGREGATE_SUGGESTION: "attention",
  ONE_TO_MANY: "attention",
  MANY_TO_ONE: "attention",
  CURRENCY_MISMATCH: "attention",
  MANUAL: "attention",
  ANALYST: "attention",

  // Danger
  FAILED: "danger",
  REJECTED: "danger",
  MISSING_IN_BANK: "danger",
  MISSING_IN_ERP: "danger",
  OPEN: "danger",
  PAYABLE: "danger",

  // Neutral
  IGNORED: "neutral",
  GENERAL: "neutral",
  FINANCIAL_REPORT: "neutral",
  ONE_TO_ONE: "neutral",
  VIEWER: "neutral",
  INACTIVE: "neutral",
};

export function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

interface StatusBadgeProps {
  value: string;
  label?: string;
  tone?: BadgeTone;
  className?: string;
}

export function StatusBadge({
  value,
  label,
  tone,
  className,
}: StatusBadgeProps) {
  const resolvedTone = tone ?? ENUM_TONES[value] ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        TONE_STYLES[resolvedTone],
        className,
      )}
    >
      {label ?? formatEnumLabel(value)}
    </span>
  );
}
