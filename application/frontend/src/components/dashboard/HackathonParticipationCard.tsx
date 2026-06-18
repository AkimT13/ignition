import Link from "next/link";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import type { MyHackathonParticipation } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HackathonStatusBadge } from "@/components/hackathons/HackathonStatusBadge";

interface HackathonParticipationCardProps {
  participation: MyHackathonParticipation;
}

function formatDateRange(start: string, end: string): string {
  const startDate = new Date(start);
  const endDate = new Date(end);

  return `${startDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })} - ${endDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
}

function getTeamSummary(participation: MyHackathonParticipation): string {
  if (participation.current_team) {
    return `${participation.current_team.name} · ${participation.current_team.member_count}/${participation.current_team.capacity}`;
  }

  if (participation.hackathon.participation_type === "TEAM") {
    return "Needs a team";
  }

  if (participation.hackathon.participation_type === "BOTH") {
    return "Solo or team";
  }

  return "Solo participation";
}

export default function HackathonParticipationCard({
  participation,
}: HackathonParticipationCardProps) {
  const { hackathon, current_team, existing_submission } = participation;
  const statusAllowsSubmit =
    hackathon.status === "LIVE" || hackathon.status === "CLOSED";
  const requiresTeam = hackathon.participation_type === "TEAM";
  const supportsTeams = hackathon.participation_type !== "SOLO";
  const teamRequirementMet =
    !supportsTeams || !!current_team || !requiresTeam;
  const hasSubmitted = !!existing_submission;
  const canSubmit = statusAllowsSubmit && teamRequirementMet && !hasSubmitted;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm md:flex-row md:items-center md:justify-between">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <HackathonStatusBadge status={hackathon.status} />
          <Badge variant="secondary">
            {participation.registration.status}
          </Badge>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-foreground">
            {hackathon.name}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {hackathon.organization?.name ?? "Hackathon"} ·{" "}
            {formatDateRange(hackathon.start_date, hackathon.end_date)}
          </p>
        </div>

        <div className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Team status:</span>{" "}
          {getTeamSummary(participation)}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
        {hasSubmitted ? (
          <Badge
            variant="secondary"
            className="justify-center gap-1.5 border-primary/30 bg-primary/10 text-primary"
          >
            <CheckCircle className="h-3.5 w-3.5" weight="fill" aria-hidden />
            Project Submitted
          </Badge>
        ) : canSubmit ? (
          <Button asChild size="sm">
            <Link href={`/hackathons/${hackathon.hackathon_id}/submit`}>
              Submit Project
            </Link>
          </Button>
        ) : null}
        <Button asChild variant="outline" size="sm">
          <Link href={`/hackathons/${hackathon.hackathon_id}`}>
            Manage Participation
          </Link>
        </Button>
      </div>
    </div>
  );
}
