"use client";

import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Columns3,
  FileSpreadsheet,
  GitCompareArrows,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  SlidersHorizontal,
  Upload,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { hasRole } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/api";

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  allowedRoles?: readonly UserRole[];
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Imports", href: "/imports", icon: Upload },
      { label: "Transactions", href: "/transactions", icon: FileSpreadsheet },
      {
        label: "Reconciliation",
        href: "/reconciliation",
        icon: GitCompareArrows,
      },
      { label: "Divergences", href: "/divergences", icon: AlertTriangle },
    ],
  },
  {
    title: "Governance",
    items: [
      { label: "Reports", href: "/reports", icon: BarChart3 },
      { label: "Audit Logs", href: "/audit-logs", icon: ScrollText },
    ],
  },
  {
    title: "Configuration",
    items: [
      { label: "Column Mappings", href: "/mappings", icon: Columns3 },
      {
        label: "Reconciliation Configs",
        href: "/settings/reconciliation-configs",
        icon: SlidersHorizontal,
      },
      {
        label: "Users",
        href: "/settings/users",
        icon: Users,
        allowedRoles: ["ADMIN"],
      },
    ],
  },
];

interface SidebarProps {
  role: UserRole;
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        "flex flex-col shrink-0 bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-all duration-150",
        collapsed ? "w-16" : "w-60",
      )}
    >
      <div
        className={cn(
          "h-14 flex items-center border-b border-sidebar-border",
          collapsed ? "justify-center px-2" : "justify-between px-3",
        )}
      >
        {!collapsed && (
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
              <ArrowLeftRight className="size-4" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-white truncate">
              ReconcileOS
            </span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white transition-colors"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" />
          ) : (
            <PanelLeftClose className="size-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.allowedRoles || hasRole(role, item.allowedRoles),
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title} className="space-y-1">
              {!collapsed && (
                <p className="px-2.5 text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">
                  {group.title}
                </p>
              )}
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-sidebar-primary/15 text-white border-l-2 border-sidebar-primary rounded-l-none"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white",
                          collapsed && "justify-center px-0 border-l-0 rounded-md",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        {!collapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
