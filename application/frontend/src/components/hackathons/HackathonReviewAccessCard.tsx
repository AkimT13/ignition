"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Gavel } from "@phosphor-icons/react/dist/ssr";
import {
  getMyOrganizations,
  type Hackathon,
  type OrganizationRole,
} from "@/lib/api";
import { useAppUser } from "@/lib/useAppUser";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface HackathonReviewAccessCardProps {
  hackathon: Hackathon;
}

const REVIEW_ROLES: OrganizationRole[] = ["OWNER", "ADMIN", "JUDGE"];

function roleLabel(role: OrganizationRole): string {
  switch (role) {
    case "OWNER":
      return "Organization Owner";
    case "ADMIN":
      return "Organization Admin";
    case "JUDGE":
      return "Judge";
    default:
      return role;
  }
}

export default function HackathonReviewAccessCard({
  hackathon,
}: HackathonReviewAccessCardProps) {
  const { isSignedIn, getToken, loading: userLoading } = useAppUser();
  const [role, setRole] = useState<OrganizationRole | null>(null);
  const [loaded, setLoaded] = useState(false);

  const orgId = hackathon.organization?.organization_id ?? null;

  useEffect(() => {
    if (userLoading) return;
    if (!isSignedIn || !orgId) {
      setRole(null);
      setLoaded(true);
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const token = await getToken();
        if (!token) return;

        const orgs = await getMyOrganizations(token);
        if (cancelled) return;

        const membership = orgs.find(
          (org) => org.organization_id === orgId,
        );
        setRole(membership?.role ?? null);
      } catch {
        if (!cancelled) setRole(null);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [getToken, isSignedIn, orgId, userLoading]);

  if (!loaded || !orgId || !role || !REVIEW_ROLES.includes(role)) {
    return null;
  }

  const statusAllowsReview =
    hackathon.status === "LIVE" || hackathon.status === "CLOSED";

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-card via-card to-accent/60">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gavel className="h-5 w-5 text-primary" aria-hidden />
          Review Access
        </CardTitle>
        <CardDescription>
          You have {roleLabel(role).toLowerCase()} access for this hackathon.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {statusAllowsReview ? (
          <Button asChild className="w-full">
            <Link
              href={`/organizations/${orgId}/hackathons/${hackathon.hackathon_id}/review`}
            >
              Review Submissions
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Button>
        ) : (
          <>
            <Button type="button" className="w-full" disabled>
              Review Submissions
            </Button>
            <p className="text-xs text-muted-foreground">
              Submissions open for review once the hackathon is live.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
