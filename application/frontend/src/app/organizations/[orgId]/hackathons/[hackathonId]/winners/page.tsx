"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Trophy } from "@phosphor-icons/react/dist/ssr";
import {
  getHackathon,
  getHackathonWinnerCandidates,
  getHackathonWinners,
  updateHackathonWinners,
  type Hackathon,
  type ProjectSubmission,
} from "@/lib/api";
import { useAppUser } from "@/lib/useAppUser";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import ManagementTabs from "@/components/organizations/ManagementTabs";

function submittedLabel(dateString: string): string {
  return new Date(dateString).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function teamOrSubmitterLabel(submission: ProjectSubmission): string {
  return (
    submission.team?.name ||
    `${submission.hacker?.user?.first_name ?? ""} ${submission.hacker?.user?.last_name ?? ""}`.trim() ||
    "Solo submission"
  );
}

function averageScore(submission: ProjectSubmission): string {
  const scores = submission.evaluations
    ?.map((evaluation) => evaluation.score)
    .filter((score): score is number => typeof score === "number");

  if (!scores || scores.length === 0) {
    return "No scores yet";
  }

  const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return `${avg.toFixed(1)}/10 avg`;
}

export default function ManageHackathonWinnersPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = params.orgId as string;
  const hackathonId = params.hackathonId as string;
  const { loading: userLoading, needsOnboarding, getToken } = useAppUser();

  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [candidates, setCandidates] = useState<ProjectSubmission[]>([]);
  const [selectedWinnerIds, setSelectedWinnerIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading && needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [needsOnboarding, router, userLoading]);

  useEffect(() => {
    async function load() {
      try {
        const token = await getToken();
        if (!token) return;

        const [hackathonData, candidateData, winnerData] = await Promise.all([
          getHackathon(hackathonId),
          getHackathonWinnerCandidates(token, hackathonId),
          getHackathonWinners(hackathonId),
        ]);

        setHackathon(hackathonData);
        setCandidates(candidateData);
        setSelectedWinnerIds(winnerData.map((winner) => winner.project_id));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load winner workflow");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [getToken, hackathonId]);

  const selectedWinners = useMemo(
    () =>
      candidates.filter((candidate) =>
        selectedWinnerIds.includes(candidate.project_id),
      ),
    [candidates, selectedWinnerIds],
  );

  function toggleWinner(projectId: string) {
    setSuccess(null);
    setError(null);
    setSelectedWinnerIds((current) =>
      current.includes(projectId)
        ? current.filter((id) => id !== projectId)
        : [...current, projectId],
    );
  }

  async function handleSaveWinners() {
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const token = await getToken();
      if (!token) return;

      const winners = await updateHackathonWinners(token, hackathonId, {
        projectIds: selectedWinnerIds,
      });

      const winnerIds = winners.map((winner) => winner.project_id);
      setSelectedWinnerIds(winnerIds);
      setSuccess("Winners updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update winners");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!hackathon) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background px-6">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>{error || "Hackathon not found"}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-7xl px-6 py-10">
        <div className="mb-4">
          <Link
            href={`/organizations/${orgId}/settings`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back to Organization
          </Link>
        </div>

        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {hackathon.name}
          </h1>
          <p className="mt-2 text-muted-foreground">
            Select or update winners for this hackathon.
          </p>
        </div>

        <ManagementTabs
          orgId={orgId}
          hackathonId={hackathonId}
          canReview
          canManageWinners
        />

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-6">
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="h-fit overflow-hidden p-0">
            <CardHeader className="border-b border-border">
              <CardTitle>Eligible Submissions</CardTitle>
              <CardDescription className="mt-1">
                These submissions currently have evaluations and can be marked as winners.
              </CardDescription>
            </CardHeader>

            {candidates.length === 0 ? (
              <CardContent className="py-6 text-sm text-muted-foreground">
                No evaluated submissions are available for winner selection yet.
              </CardContent>
            ) : (
              <div className="divide-y divide-border">
                {candidates.map((candidate) => {
                  const isSelected = selectedWinnerIds.includes(candidate.project_id);

                  return (
                    <label
                      key={candidate.project_id}
                      className={cn(
                        "flex cursor-pointer items-start gap-4 px-6 py-5 transition",
                        isSelected ? "bg-primary/5" : "hover:bg-muted/50",
                      )}
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleWinner(candidate.project_id)}
                        className="mt-1"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                          <div>
                            <p className="font-medium text-foreground">
                              {candidate.title}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {teamOrSubmitterLabel(candidate)}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <Badge variant="secondary">
                              {averageScore(candidate)}
                            </Badge>
                            <Badge variant="secondary">
                              {candidate.evaluations?.length ?? 0} evaluation
                              {(candidate.evaluations?.length ?? 0) === 1 ? "" : "s"}
                            </Badge>
                            {isSelected && (
                              <Badge>
                                <Trophy className="h-3 w-3" aria-hidden />
                                Selected
                              </Badge>
                            )}
                          </div>
                        </div>

                        <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
                          {candidate.description}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <span>Submitted {submittedLabel(candidate.submitted_at)}</span>
                          <span>{candidate.contribution_type}</span>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="h-fit">
            <CardHeader className="border-b border-border">
              <CardTitle>Current Selection</CardTitle>
              <CardDescription className="mt-1">
                Review your winner set before publishing.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Selected Winners
                </p>
                <p className="mt-2 text-2xl font-bold text-foreground">
                  {selectedWinnerIds.length}
                </p>
              </div>

              {selectedWinners.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No winners selected yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedWinners.map((winner) => (
                    <div
                      key={winner.project_id}
                      className="rounded-lg border border-border bg-card p-4"
                    >
                      <p className="font-medium text-foreground">
                        {winner.title}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {teamOrSubmitterLabel(winner)}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {averageScore(winner)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <Button
                type="button"
                onClick={handleSaveWinners}
                disabled={saving || candidates.length === 0}
                className="w-full"
              >
                {saving ? "Saving..." : "Save Winners"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
