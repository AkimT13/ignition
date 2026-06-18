"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Trophy } from "@phosphor-icons/react/dist/ssr";
import type { Hackathon, ProjectSubmission } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import HackathonParticipationPanel from "./HackathonParticipationPanel";
import HackathonParticipantsTab from "./HackathonParticipantsTab";

type TabValue = "info" | "participate" | "participants";

const TAB_VALUES: readonly TabValue[] = ["info", "participate", "participants"] as const;

function isTabValue(value: string | null): value is TabValue {
  return !!value && (TAB_VALUES as readonly string[]).includes(value);
}

interface HackathonDetailTabsProps {
  hackathon: Hackathon;
  winners: ProjectSubmission[];
}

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

function teamOrSubmitterLabel(submission: ProjectSubmission): string {
  return (
    submission.team?.name ||
    `${submission.hacker?.user?.first_name ?? ""} ${submission.hacker?.user?.last_name ?? ""}`.trim() ||
    "Solo submission"
  );
}

function averageScoreLabel(submission: ProjectSubmission): string {
  const scores = submission.evaluations
    ?.map((evaluation) => evaluation.score)
    .filter((score): score is number => typeof score === "number");

  if (!scores || scores.length === 0) {
    return "No scores yet";
  }

  const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return `${avg.toFixed(1)}/10 avg`;
}

export default function HackathonDetailTabs({
  hackathon,
  winners,
}: HackathonDetailTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const requestedTab = searchParams.get("tab");
  const activeTab: TabValue = isTabValue(requestedTab) ? requestedTab : "info";

  const handleTabChange = useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === "info") {
        params.delete("tab");
      } else {
        params.set("tab", next);
      }
      const queryString = params.toString();
      const target = queryString ? `${pathname}?${queryString}` : pathname;
      router.replace(target, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return (
    <Tabs
      value={activeTab}
      onValueChange={handleTabChange}
      className="w-full"
    >
      <TabsList>
        <TabsTrigger value="info">Info</TabsTrigger>
        <TabsTrigger value="participate">Participate</TabsTrigger>
        <TabsTrigger value="participants">Participants</TabsTrigger>
      </TabsList>

      <TabsContent value="info" className="mt-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>About this Hackathon</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {hackathon.description}
            </p>
          </CardContent>
        </Card>

        {hackathon.theme && (
          <Card>
            <CardHeader>
              <CardTitle>Theme</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {hackathon.theme}
              </p>
            </CardContent>
          </Card>
        )}

        {hackathon.rules && (
          <Card>
            <CardHeader>
              <CardTitle>Rules</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {hackathon.rules}
              </p>
            </CardContent>
          </Card>
        )}

        {hackathon.prizes && (
          <Card>
            <CardHeader>
              <CardTitle>Prizes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {hackathon.prizes}
              </p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Hackathon Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Dates</span>
              <span className="text-right font-medium text-foreground">
                {formatDateRange(hackathon.start_date, hackathon.end_date)}
              </span>
            </div>
            <Separator />
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Format</span>
              <span className="text-right font-medium text-foreground">
                {typeLabel(hackathon.type)}
              </span>
            </div>
            {hackathon.location && (
              <>
                <Separator />
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Location</span>
                  <span className="text-right font-medium text-foreground">
                    {hackathon.location}
                  </span>
                </div>
              </>
            )}
            <Separator />
            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Participation</span>
              <span className="text-right font-medium text-foreground">
                {participationLabel(hackathon.participation_type)}
              </span>
            </div>
            {hackathon.capacity && (
              <>
                <Separator />
                <div className="flex justify-between gap-4">
                  <span className="text-muted-foreground">Capacity</span>
                  <span className="text-right font-medium text-foreground">
                    {hackathon.capacity}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {hackathon.tracks.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Tracks</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {hackathon.tracks.map((tag) => (
                  <Badge key={tag} variant="outline" className="font-normal">
                    {tag}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {hackathon.organization && (
          <Card>
            <CardHeader>
              <CardTitle>Organizer</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="font-medium text-foreground">
                {hackathon.organization.name}
              </p>
              {hackathon.organization.description && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {hackathon.organization.description}
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {winners.length > 0 && (
          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-primary" aria-hidden />
                  Winners
                </CardTitle>
                <CardDescription className="mt-1.5">
                  Selected submissions for this hackathon.
                </CardDescription>
              </div>
              <Badge>Results Posted</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {winners.map((winner, index) => (
                <div
                  key={winner.project_id}
                  className="rounded-lg border border-border bg-card p-5"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Badge variant="default">Winner {index + 1}</Badge>
                        <Badge variant="secondary">
                          {averageScoreLabel(winner)}
                        </Badge>
                      </div>
                      <h4 className="text-base font-semibold text-foreground">
                        {winner.title}
                      </h4>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {teamOrSubmitterLabel(winner)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {winner.github_url && (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={winner.github_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            GitHub
                          </a>
                        </Button>
                      )}
                      {winner.demo_url && (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={winner.demo_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Demo
                          </a>
                        </Button>
                      )}
                    </div>
                  </div>

                  <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {winner.description}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="participate" className="mt-6">
        <div className="mx-auto max-w-2xl">
          <HackathonParticipationPanel hackathon={hackathon} />
        </div>
      </TabsContent>

      <TabsContent value="participants" className="mt-6">
        <HackathonParticipantsTab
          hackathonId={hackathon.hackathon_id}
          participationType={hackathon.participation_type}
        />
      </TabsContent>
    </Tabs>
  );
}
