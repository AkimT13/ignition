"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowSquareOut } from "@phosphor-icons/react/dist/ssr";
import {
  getHackathon,
  getHackathonSubmission,
  getHackathonSubmissions,
  saveHackathonSubmissionScore,
  type Hackathon,
  type ProjectEvaluation,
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import ManagementTabs from "@/components/organizations/ManagementTabs";

function formatSubmittedAt(dateString: string): string {
  return new Date(dateString).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function scoreLabel(score: number | null | undefined): string {
  return typeof score === "number" ? `${score}/10` : "Not scored yet";
}

export default function ReviewHackathonSubmissionsPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = params.orgId as string;
  const hackathonId = params.hackathonId as string;
  const { appUser, loading: userLoading, needsOnboarding, getToken } = useAppUser();

  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [submissions, setSubmissions] = useState<ProjectSubmission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<ProjectSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");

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

        const [hackathonData, submissionData] = await Promise.all([
          getHackathon(hackathonId),
          getHackathonSubmissions(token, hackathonId),
        ]);

        setHackathon(hackathonData);
        setSubmissions(submissionData);

        if (submissionData.length > 0) {
          const detail = await getHackathonSubmission(
            token,
            hackathonId,
            submissionData[0].project_id,
          );
          setSelectedSubmission(detail);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load submissions");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [getToken, hackathonId]);

  useEffect(() => {
    const currentEvaluation = selectedSubmission?.evaluations?.find(
      (evaluation) => evaluation.judge_id === appUser?.user_id,
    );

    setScore(
      typeof currentEvaluation?.score === "number"
        ? String(currentEvaluation.score)
        : "",
    );
    setFeedback(currentEvaluation?.feedback ?? "");
  }, [appUser?.user_id, selectedSubmission]);

  async function handleSelectSubmission(submissionId: string) {
    setError(null);
    setSuccess(null);

    try {
      const token = await getToken();
      if (!token) return;

      const detail = await getHackathonSubmission(token, hackathonId, submissionId);
      setSelectedSubmission(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load submission");
    }
  }

  async function refreshSubmissions(selectedProjectId?: string) {
    const token = await getToken();
    if (!token) return;

    const latestSubmissions = await getHackathonSubmissions(token, hackathonId);
    setSubmissions(latestSubmissions);

    const projectIdToLoad = selectedProjectId ?? selectedSubmission?.project_id;
    if (!projectIdToLoad) {
      setSelectedSubmission(null);
      return;
    }

    const latestSelectedSubmission = await getHackathonSubmission(
      token,
      hackathonId,
      projectIdToLoad,
    );
    setSelectedSubmission(latestSelectedSubmission);
  }

  async function handleSaveScore(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!selectedSubmission) {
      setError("Select a submission first.");
      return;
    }

    const parsedScore = Number(score);
    if (!Number.isFinite(parsedScore)) {
      setError("Score must be a valid number.");
      return;
    }

    setSaving(true);
    try {
      const token = await getToken();
      if (!token) return;

      await saveHackathonSubmissionScore(token, hackathonId, selectedSubmission.project_id, {
        score: parsedScore,
        feedback: feedback.trim() || undefined,
      });

      await refreshSubmissions(selectedSubmission.project_id);
      setSuccess("Score saved successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save score");
    } finally {
      setSaving(false);
    }
  }

  const currentEvaluation: ProjectEvaluation | undefined = selectedSubmission?.evaluations?.find(
    (evaluation) => evaluation.judge_id === appUser?.user_id,
  );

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
            Judge submissions for this hackathon.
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

        <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
          <Card className="h-fit overflow-hidden p-0">
            <CardHeader className="border-b border-border">
              <CardTitle>Submissions</CardTitle>
              <CardDescription className="mt-1">
                {submissions.length} total submission
                {submissions.length === 1 ? "" : "s"}
              </CardDescription>
            </CardHeader>

            {submissions.length === 0 ? (
              <CardContent className="py-6 text-sm text-muted-foreground">
                No submissions are available for review yet.
              </CardContent>
            ) : (
              <div className="divide-y divide-border">
                {submissions.map((submission) => {
                  const judgeEvaluation = submission.evaluations?.find(
                    (evaluation) => evaluation.judge_id === appUser?.user_id,
                  );
                  const isSelected =
                    submission.project_id === selectedSubmission?.project_id;

                  return (
                    <button
                      key={submission.project_id}
                      type="button"
                      onClick={() => handleSelectSubmission(submission.project_id)}
                      className={cn(
                        "w-full px-6 py-4 text-left transition",
                        isSelected ? "bg-muted" : "hover:bg-muted/50",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground">
                            {submission.title}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {submission.team?.name ||
                              submission.hacker?.user?.first_name ||
                              "Solo submission"}
                          </p>
                        </div>
                        <Badge variant="secondary">
                          {scoreLabel(judgeEvaluation?.score)}
                        </Badge>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {submission.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Card>
            {!selectedSubmission ? (
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Select a submission to review.
              </CardContent>
            ) : (
              <>
                <CardHeader className="border-b border-border">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 flex-1">
                      <CardTitle className="text-2xl">
                        {selectedSubmission.title}
                      </CardTitle>
                      <CardDescription className="mt-2">
                        Submitted {formatSubmittedAt(selectedSubmission.submitted_at)}
                      </CardDescription>
                    </div>
                    <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
                      <p className="text-foreground">
                        <span className="font-semibold">Current score:</span>{" "}
                        {scoreLabel(currentEvaluation?.score)}
                      </p>
                      {currentEvaluation?.updated_at && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Last updated{" "}
                          {formatSubmittedAt(currentEvaluation.updated_at)}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-8 p-6 sm:p-8">
                  <section className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">
                        Submission Details
                      </h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                        {selectedSubmission.description}
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-lg border border-border bg-muted/40 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Team / Submitter
                        </p>
                        <p className="mt-2 text-sm font-medium text-foreground">
                          {selectedSubmission.team?.name ||
                            `${selectedSubmission.hacker?.user?.first_name ?? ""} ${
                              selectedSubmission.hacker?.user?.last_name ?? ""
                            }`.trim() ||
                            "Solo submission"}
                        </p>
                      </div>

                      <div className="rounded-lg border border-border bg-muted/40 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Contribution Type
                        </p>
                        <p className="mt-2 text-sm font-medium text-foreground">
                          {selectedSubmission.contribution_type}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selectedSubmission.github_url && (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={selectedSubmission.github_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            GitHub
                            <ArrowSquareOut className="h-3.5 w-3.5" aria-hidden />
                          </a>
                        </Button>
                      )}
                      {selectedSubmission.demo_url && (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={selectedSubmission.demo_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Demo
                            <ArrowSquareOut className="h-3.5 w-3.5" aria-hidden />
                          </a>
                        </Button>
                      )}
                      {selectedSubmission.presentation_url && (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={selectedSubmission.presentation_url}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Presentation
                            <ArrowSquareOut className="h-3.5 w-3.5" aria-hidden />
                          </a>
                        </Button>
                      )}
                    </div>
                  </section>

                  <Separator />

                  <section>
                    <h3 className="text-lg font-semibold text-foreground">
                      Your Evaluation
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Save a score and written feedback for this submission.
                    </p>

                    <form onSubmit={handleSaveScore} className="mt-6 space-y-5">
                      <div className="space-y-2">
                        <Label htmlFor="score">Score</Label>
                        <Input
                          id="score"
                          type="number"
                          min="0"
                          max="10"
                          step="1"
                          value={score}
                          onChange={(e) => setScore(e.target.value)}
                          placeholder="0 - 10"
                          className="max-w-xs"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="feedback">Feedback</Label>
                        <Textarea
                          id="feedback"
                          rows={6}
                          value={feedback}
                          onChange={(e) => setFeedback(e.target.value)}
                          placeholder="Share what stood out, what could improve, and how strong the project was overall."
                        />
                      </div>

                      <div className="flex justify-end">
                        <Button type="submit" disabled={saving}>
                          {saving
                            ? "Saving..."
                            : currentEvaluation
                              ? "Update Score"
                              : "Save Score"}
                        </Button>
                      </div>
                    </form>
                  </section>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
