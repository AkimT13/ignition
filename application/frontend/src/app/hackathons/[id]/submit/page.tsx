"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import {
  createProjectSubmission,
  getHackathon,
  getHackathonParticipationState,
  type Hackathon,
  type HackathonParticipationState,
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

export default function SubmitProjectPage() {
  const params = useParams();
  const router = useRouter();
  const hackathonId = params.id as string;
  const { loading: userLoading, isSignedIn, getToken } = useAppUser();

  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [participation, setParticipation] = useState<HackathonParticipationState | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [presentationUrl, setPresentationUrl] = useState("");
  const [contributionNotes, setContributionNotes] = useState("");

  useEffect(() => {
    if (!userLoading && !isSignedIn) {
      router.replace("/sign-in");
    }
  }, [isSignedIn, router, userLoading]);

  useEffect(() => {
    async function load() {
      try {
        const token = await getToken();
        if (!token) return;

        const [hackathonData, participationData] = await Promise.all([
          getHackathon(hackathonId),
          getHackathonParticipationState(token, hackathonId),
        ]);

        setHackathon(hackathonData);
        setParticipation(participationData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load submission page");
      } finally {
        setLoading(false);
      }
    }

    if (isSignedIn) {
      void load();
    }
  }, [getToken, hackathonId, isSignedIn]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!participation?.registration) {
      setError("You must be registered for this hackathon to submit a project.");
      return;
    }

    if (participation.existing_submission) {
      setError("You have already submitted a project for this hackathon.");
      return;
    }

    if (!title.trim() || !description.trim()) {
      setError("Title and description are required.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      if (!token) return;

      const hasTeam = !!participation.current_team;
      const contribution_type = hasTeam ? "TEAM" : "SOLO";

      await createProjectSubmission(token, hackathonId, {
        title: title.trim(),
        description: description.trim(),
        contribution_type,
        application_id: participation.registration.hackathon_application_id,
        team_id: hasTeam ? participation.current_team!.team_id : null,
        hacker_id: hasTeam ? null : participation.registration.hacker_id,
        github_url: githubUrl.trim() || null,
        demo_url: demoUrl.trim() || null,
        presentation_url: presentationUrl.trim() || null,
        contribution_breakdown:
          hasTeam && contributionNotes.trim()
            ? { notes: contributionNotes.trim() }
            : null,
      });

      router.push(`/hackathons/${hackathonId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit project");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || userLoading) {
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

  const isRegistered = !!participation?.is_registered;
  const canSubmitByStatus = hackathon.status === "LIVE";
  const requiresTeam = hackathon.participation_type === "TEAM";
  const hasTeam = !!participation?.current_team;
  const teamRequirementMet = !requiresTeam || hasTeam;
  const existingSubmission = participation?.existing_submission ?? null;
  const hasSubmitted = !!existingSubmission;
  const canSubmit =
    isRegistered && canSubmitByStatus && teamRequirementMet && !hasSubmitted;

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-3xl px-6 py-10">
        <div className="mb-4">
          <Link
            href={`/hackathons/${hackathonId}`}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
            Back to Hackathon
          </Link>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Submit Project
          </h1>
          <p className="mt-2 text-muted-foreground">
            Share your work for <span className="font-medium text-foreground">{hackathon.name}</span>.
          </p>
        </div>

        {hasSubmitted && (
          <Alert className="mb-6">
            <AlertDescription>
              You have already submitted &quot;{existingSubmission?.title}&quot;
              for this hackathon. Only one submission is allowed per
              participant.
            </AlertDescription>
          </Alert>
        )}

        {!hasSubmitted && !isRegistered && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              You need to register for this hackathon before submitting a project.
            </AlertDescription>
          </Alert>
        )}

        {isRegistered && !canSubmitByStatus && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              Submissions are only accepted while the hackathon is live.
              Current status: {hackathon.status}.
            </AlertDescription>
          </Alert>
        )}

        {isRegistered && canSubmitByStatus && !teamRequirementMet && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>
              This hackathon requires a team. Join or create one before submitting.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>Project Details</CardTitle>
              <Badge variant="secondary">
                {hasTeam ? "Team submission" : "Solo submission"}
              </Badge>
            </div>
            <CardDescription className="mt-1.5">
              {hasTeam
                ? `Submitting on behalf of ${participation?.current_team?.name}.`
                : "Submitting as a solo participant."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="title">
                  Project Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., AI-Powered Study Buddy"
                  disabled={!canSubmit}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">
                  Description <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="description"
                  rows={6}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what you built, the problem it solves, and how it works..."
                  disabled={!canSubmit}
                />
              </div>

              <Separator />

              <div className="space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Links</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Optional — add links that help judges evaluate your project.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="github_url">GitHub Repository</Label>
                  <Input
                    id="github_url"
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username/project"
                    disabled={!canSubmit}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="demo_url">Live Demo</Label>
                  <Input
                    id="demo_url"
                    type="url"
                    value={demoUrl}
                    onChange={(e) => setDemoUrl(e.target.value)}
                    placeholder="https://your-demo.example.com"
                    disabled={!canSubmit}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="presentation_url">Presentation / Video</Label>
                  <Input
                    id="presentation_url"
                    type="url"
                    value={presentationUrl}
                    onChange={(e) => setPresentationUrl(e.target.value)}
                    placeholder="https://youtu.be/..."
                    disabled={!canSubmit}
                  />
                </div>
              </div>

              {hasTeam && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <Label htmlFor="contribution_notes">Team Contributions</Label>
                    <Textarea
                      id="contribution_notes"
                      rows={4}
                      value={contributionNotes}
                      onChange={(e) => setContributionNotes(e.target.value)}
                      placeholder="Briefly describe what each teammate contributed to the project..."
                      disabled={!canSubmit}
                    />
                    <p className="text-xs text-muted-foreground">
                      Optional — helps judges understand individual contributions.
                    </p>
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-border pt-5">
                <Button asChild variant="outline" type="button">
                  <Link href={`/hackathons/${hackathonId}`}>Cancel</Link>
                </Button>
                <Button type="submit" disabled={!canSubmit || submitting}>
                  {submitting ? "Submitting..." : "Submit Project"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
