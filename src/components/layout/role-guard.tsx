"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/context";
import { hasRole } from "@/lib/rbac";
import type { UserRole } from "@/types/api";

interface RoleGuardProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!hasRole(user?.role, allowedRoles)) {
    return (
      <div
        role="alert"
        className="bg-card border border-border rounded-lg shadow-xs p-8 max-w-md mx-auto mt-12 text-center space-y-4"
      >
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-700 border border-red-200">
          <ShieldAlert className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-foreground">
            Access denied
          </h1>
          <p className="text-sm text-muted-foreground">
            Your current role ({user?.role ?? "UNKNOWN"}) does not have
            permission to view this page.
          </p>
        </div>
        <Button
          render={<Link href="/dashboard" />}
          nativeButton={false}
          variant="outline"
          size="sm"
        >
          Back to Dashboard
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}
