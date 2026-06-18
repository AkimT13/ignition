"use client";

import { useEffect, useState } from "react";
import { Users, UsersThree } from "@phosphor-icons/react/dist/ssr";
import {
  getHackathonParticipants,
  type HackathonParticipantsResponse,
  type PublicParticipant,
  type PublicParticipantTeam,
} from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface HackathonParticipantsTabProps {
  hackathonId: string;
  participationType: "SOLO" | "TEAM" | "BOTH";
}

function initials(firstName: string, lastName: string): string {
  const first = firstName.trim().charAt(0).toUpperCase();
  const last = lastName.trim().charAt(0).toUpperCase();
  return `${first}${last}` || "?";
}

function formatJoinedAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffMs = Math.max(0, now - then);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs < hour) {
    const mins = Math.max(1, Math.floor(diffMs / minute));
    return `Joined ${mins}m ago`;
  }
  if (diffMs < day) {
    const hours = Math.floor(diffMs / hour);
    return `Joined ${hours}h ago`;
  }
  const days = Math.floor(diffMs / day);
  if (days < 30) {
    return `Joined ${days}d ago`;
  }
  return `Joined ${new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })}`;
}

function AvatarInitials({
  firstName,
  lastName,
  size = "md",
}: {
  firstName: string;
  lastName: string;
  size?: "sm" | "md";
}) {
  const dims = size === "sm" ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-xs";
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary ${dims}`}
      aria-hidden
    >
      {initials(firstName, lastName)}
    </span>
  );
}

function ParticipantRow({ participant }: { participant: PublicParticipant }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-card p-3">
      <AvatarInitials
        firstName={participant.first_name}
        lastName={participant.last_name}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {participant.first_name} {participant.last_name}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {formatJoinedAgo(participant.joined_at)}
        </p>
      </div>
    </div>
  );
}

function TeamCard({ team }: { team: PublicParticipantTeam }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="truncate text-base font-semibold text-foreground">
              {team.name}
            </h4>
            <p className="text-xs text-muted-foreground">
              {team.members.length}{" "}
              {team.members.length === 1 ? "member" : "members"}
            </p>
          </div>
          <UsersThree
            className="h-5 w-5 shrink-0 text-primary/80"
            aria-hidden
          />
        </div>
        <Separator />
        <ul className="space-y-2">
          {team.members.map((member) => (
            <li
              key={member.user_id}
              className="flex items-center gap-2.5"
            >
              <AvatarInitials
                firstName={member.first_name}
                lastName={member.last_name}
                size="sm"
              />
              <span className="truncate text-sm text-foreground">
                {member.first_name} {member.last_name}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-6 w-64" />
      <div>
        <Skeleton className="mb-4 h-5 w-24" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    </div>
  );
}

export default function HackathonParticipantsTab({
  hackathonId,
  participationType,
}: HackathonParticipantsTabProps) {
  const [data, setData] = useState<HackathonParticipantsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await getHackathonParticipants(hackathonId);
        if (cancelled) return;
        setData(response);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load participants",
        );
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [hackathonId]);

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!data) {
    return <LoadingSkeleton />;
  }

  const { summary, teams, solo } = data;

  if (summary.total === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-card py-16 text-center">
        <Users className="h-8 w-8 text-muted-foreground" aria-hidden />
        <div>
          <p className="text-sm font-medium text-foreground">
            No participants yet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Be the first to join this hackathon.
          </p>
        </div>
      </div>
    );
  }

  const showTeams = participationType !== "SOLO" && teams.length > 0;
  const showSolo = solo.length > 0;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">
          {summary.total} {summary.total === 1 ? "hacker" : "hackers"}
        </span>
        {summary.teams > 0 && (
          <>
            <span aria-hidden>·</span>
            <span>
              {summary.teams} {summary.teams === 1 ? "team" : "teams"}
            </span>
          </>
        )}
        {summary.solo > 0 && (
          <>
            <span aria-hidden>·</span>
            <span>{summary.solo} solo</span>
          </>
        )}
      </div>

      {showTeams && (
        <section>
          <h3 className="mb-4 text-sm font-semibold tracking-tight text-foreground">
            Teams
          </h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <TeamCard key={team.team_id} team={team} />
            ))}
          </div>
        </section>
      )}

      {showSolo && (
        <section>
          <h3 className="mb-4 text-sm font-semibold tracking-tight text-foreground">
            {participationType === "SOLO" ? "Hackers" : "Solo hackers"}
          </h3>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {solo.map((participant) => (
              <ParticipantRow
                key={participant.user_id}
                participant={participant}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
