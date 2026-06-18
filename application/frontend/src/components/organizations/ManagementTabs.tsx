"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface ManagementTabsProps {
  orgId: string;
  hackathonId: string;
  canReview: boolean;
  canManageWinners: boolean;
}

interface TabDef {
  label: string;
  href: string;
  match: string;
}

export default function ManagementTabs({
  orgId,
  hackathonId,
  canReview,
  canManageWinners,
}: ManagementTabsProps) {
  const pathname = usePathname();

  const base = `/organizations/${orgId}/hackathons/${hackathonId}`;

  const tabs: TabDef[] = [
    { label: "Overview", href: `/hackathons/${hackathonId}`, match: `__overview__` },
    { label: "Edit", href: `${base}/edit`, match: `${base}/edit` },
  ];

  if (canReview) {
    tabs.push({
      label: "Submissions",
      href: `${base}/review`,
      match: `${base}/review`,
    });
  }
  if (canManageWinners) {
    tabs.push({
      label: "Winners",
      href: `${base}/winners`,
      match: `${base}/winners`,
    });
  }

  return (
    <div className="mb-6 border-b border-border">
      <nav className="flex gap-1 overflow-x-auto" aria-label="Hackathon management">
        {tabs.map((tab) => {
          const active = pathname === tab.match;
          return (
            <Link
              key={tab.label}
              href={tab.href}
              className={cn(
                "relative inline-flex items-center whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors",
                active
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
