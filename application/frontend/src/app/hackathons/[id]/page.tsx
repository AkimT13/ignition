import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, MapPin, Users } from "@phosphor-icons/react/dist/ssr";
import {
  getHackathon,
  getHackathonWinners,
  type Hackathon,
  type ProjectSubmission,
} from "@/lib/api";
import HackathonReviewAccessCard from "@/components/hackathons/HackathonReviewAccessCard";
import HackathonDetailTabs from "@/components/hackathons/HackathonDetailTabs";
import { HackathonStatusBadge } from "@/components/hackathons/HackathonStatusBadge";
import { Skeleton } from "@/components/ui/skeleton";

function formatDateRange(start: string, end: string): string {
  const s = new Date(start);
  const e = new Date(end);
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
  };
  return `${s.toLocaleDateString("en-US", opts)} – ${e.toLocaleDateString("en-US", opts)}`;
}

function typeLabel(type: Hackathon["type"]): string {
  switch (type) {
    case "ONLINE":
      return "Online";
    case "IN_PERSON":
      return "In-Person";
    case "HYBRID":
      return "Hybrid";
    default:
      return type;
  }
}

function participationLabel(pt: Hackathon["participation_type"]): string {
  switch (pt) {
    case "SOLO":
      return "Solo";
    case "TEAM":
      return "Team";
    case "BOTH":
      return "Solo or Team";
    default:
      return pt;
  }
}

export default async function HackathonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let hackathon: Hackathon;
  let winners: ProjectSubmission[] = [];
  try {
    hackathon = await getHackathon(id);
  } catch {
    notFound();
  }

  try {
    winners = await getHackathonWinners(id);
  } catch {
    winners = [];
  }

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link
            href="/"
            className="transition-colors hover:text-foreground"
          >
            Home
          </Link>
          <span aria-hidden>/</span>
          <Link
            href="/hackathons"
            className="transition-colors hover:text-foreground"
          >
            Hackathons
          </Link>
          <span aria-hidden>/</span>
          <span className="font-medium text-foreground">{hackathon.name}</span>
        </div>

        <div className="mb-6 flex h-56 items-center justify-center overflow-hidden rounded-xl bg-primary/90 px-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-primary-foreground md:text-4xl">
              {hackathon.name}
            </h1>
            {hackathon.organization && (
              <p className="mt-2 text-sm text-primary-foreground/85">
                Hosted by{" "}
                <span className="font-medium">
                  {hackathon.organization.name}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-card px-4 py-3 text-sm">
          <HackathonStatusBadge status={hackathon.status} />
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="h-4 w-4 text-primary/80" aria-hidden />
            <span>
              {formatDateRange(hackathon.start_date, hackathon.end_date)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary/80" aria-hidden />
            <span>
              {hackathon.location
                ? `${typeLabel(hackathon.type)} · ${hackathon.location}`
                : typeLabel(hackathon.type)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Users className="h-4 w-4 text-primary/80" aria-hidden />
            <span>{participationLabel(hackathon.participation_type)}</span>
          </div>
        </div>

        <div className="mb-6">
          <HackathonReviewAccessCard hackathon={hackathon} />
        </div>

        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <HackathonDetailTabs hackathon={hackathon} winners={winners} />
        </Suspense>
      </main>
    </div>
  );
}
