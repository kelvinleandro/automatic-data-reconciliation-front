"use client";

import { ChevronRight, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UserResponse, UserRole } from "@/types/api";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  imports: "Imports",
  transactions: "Transactions",
  reconciliation: "Reconciliation",
  divergences: "Divergences",
  reports: "Reports",
  "audit-logs": "Audit Logs",
  mappings: "Column Mappings",
  settings: "Settings",
  "reconciliation-configs": "Reconciliation Configs",
  users: "Users",
};

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  ADMIN: "bg-blue-50 text-blue-700 border-blue-200",
  ANALYST: "bg-violet-50 text-violet-700 border-violet-200",
  VIEWER: "bg-slate-100 text-slate-700 border-slate-200",
};

function formatSegment(segment: string): string {
  if (SEGMENT_LABELS[segment]) {
    return SEGMENT_LABELS[segment];
  }
  return segment.length > 12 ? `#${segment.slice(0, 8)}` : segment;
}

interface HeaderProps {
  user: UserResponse;
  onLogout: () => Promise<void>;
}

export function Header({ user, onLogout }: HeaderProps) {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  return (
    <header className="h-14 shrink-0 bg-card border-b border-border px-6 flex items-center justify-between gap-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
        {segments.length === 0 ? (
          <span className="font-medium text-foreground">Dashboard</span>
        ) : (
          segments.map((segment, index) => {
            const href = `/${segments.slice(0, index + 1).join("/")}`;
            const isLast = index === segments.length - 1;
            const label = formatSegment(segment);

            return (
              <Fragment key={href}>
                {index > 0 && (
                  <ChevronRight
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
                {isLast ? (
                  <span className="font-medium text-foreground">{label}</span>
                ) : (
                  <Link
                    href={href}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {label}
                  </Link>
                )}
              </Fragment>
            );
          })
        )}
      </nav>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex flex-col items-end leading-tight">
          <span className="text-sm font-medium text-foreground">
            {user.name}
          </span>
          <span className="text-xs text-muted-foreground">{user.email}</span>
        </div>

        <span
          className={cn(
            "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
            ROLE_BADGE_STYLES[user.role],
          )}
        >
          {user.role}
        </span>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void onLogout()}
          aria-label="Sign out"
        >
          <LogOut className="size-4" aria-hidden="true" />
          <span className="hidden md:inline">Sign out</span>
        </Button>
      </div>
    </header>
  );
}
