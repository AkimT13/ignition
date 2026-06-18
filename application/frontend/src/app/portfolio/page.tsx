"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getMyPortfolioProjects,
  updateMyPortfolioProject,
  HACKER_ROLE_OPTIONS,
  TECH_STACK_OPTIONS,
  VISIBILITY_OPTIONS,
  type HackerRoleValue,
  type PortfolioProject,
  type TechStackValue,
  type VisibilityValue,
} from "@/lib/api";
import { useAppUser } from "@/lib/useAppUser";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ProjectDraftState {
  roles: HackerRoleValue[];
  tech_stack: TechStackValue[];
  visibility: VisibilityValue;
}

function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function buildProjectDraft(project: PortfolioProject): ProjectDraftState {
  return {
    roles: project.roles,
    tech_stack: project.tech_stack,
    visibility: project.visibility,
  };
}

function toggleArrayValue<T extends string>(
  values: T[],
  targetValue: T,
): T[] {
  return values.includes(targetValue)
    ? values.filter((value) => value !== targetValue)
    : [...values, targetValue];
}

export default function PortfolioPage() {
  const router = useRouter();
  const {
    getToken,
    isSignedIn,
    loading: userLoading,
    needsOnboarding,
  } = useAppUser();
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [drafts, setDrafts] = useState<Record<string, ProjectDraftState>>({});
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading && !isSignedIn) {
      router.replace("/sign-in");
    }
  }, [isSignedIn, router, userLoading]);

  useEffect(() => {
    if (!userLoading && needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [needsOnboarding, router, userLoading]);

  useEffect(() => {
    async function loadPortfolio(): Promise<void> {
      try {
        const token = await getToken();
        if (!token) {
          return;
        }

        const portfolioProjects = await getMyPortfolioProjects(token);
        setProjects(portfolioProjects);
        setDrafts(
          Object.fromEntries(
            portfolioProjects.map((project) => [
              project.project_id,
              buildProjectDraft(project),
            ]),
          ),
        );
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Failed to load portfolio projects",
        );
      } finally {
        setIsLoading(false);
      }
    }

    if (isSignedIn) {
      void loadPortfolio();
    }
  }, [getToken, isSignedIn]);

  async function handleSaveProject(projectId: string): Promise<void> {
    const draft = drafts[projectId];

    if (!draft) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      setIsSaving(projectId);
      const token = await getToken();
      if (!token) {
        return;
      }

      const updatedProject = await updateMyPortfolioProject(token, projectId, draft);
      setProjects((currentProjects) =>
        currentProjects.map((project) =>
          project.project_id === projectId ? updatedProject : project,
        ),
      );
      setDrafts((currentDrafts) => ({
        ...currentDrafts,
        [projectId]: buildProjectDraft(updatedProject),
      }));
      setEditingProjectId(null);
      setSuccess("Project updated successfully.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to update portfolio project",
      );
    } finally {
      setIsSaving(null);
    }
  }

  if (isLoading || userLoading) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-6xl px-6 py-10">
        <div className="mb-4 text-sm text-muted-foreground">
          <Link href="/dashboard" className="hover:text-foreground">
            Dashboard
          </Link>
          {" > "}
          <span className="font-medium text-foreground">Project Portfolio</span>
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Project Portfolio
          </h1>
          <p className="mt-2 text-muted-foreground">
            Update the recruiter-facing details on your submitted projects so
            they represent your work accurately.
          </p>
        </div>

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

        {projects.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No portfolio projects yet</CardTitle>
              <CardDescription>
                Submit a project during a live hackathon to start building your
                recruiter-visible portfolio.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-end">
              <Button asChild>
                <Link href="/dashboard">Back to Dashboard</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {projects.map((project) => {
              const isEditing = editingProjectId === project.project_id;
              const draft = drafts[project.project_id] ?? buildProjectDraft(project);

              return (
                <Card key={project.project_id}>
                  <CardHeader className="gap-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <CardTitle>{project.title}</CardTitle>
                        <CardDescription className="mt-1">
                          {project.hackathon.name}
                          {project.hackathon.organization_name
                            ? ` • ${project.hackathon.organization_name}`
                            : ""}
                        </CardDescription>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">
                          {formatEnumLabel(project.visibility)}
                        </Badge>
                        <Badge variant="outline">
                          {project.contribution_type === "TEAM"
                            ? "Team Project"
                            : "Solo Project"}
                        </Badge>
                        {project.is_winner && <Badge>Winner</Badge>}
                        {project.average_score !== null && (
                          <Badge variant="outline">
                            Avg Score {project.average_score.toFixed(2)}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-foreground">
                        Project Summary
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {project.description}
                      </p>
                    </div>

                    <div className="grid gap-4 text-sm text-muted-foreground sm:grid-cols-3">
                      <div>
                        <p className="font-medium text-foreground">Repository</p>
                        <p>{project.github_url ?? "Not provided"}</p>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Demo</p>
                        <p>{project.demo_url ?? "Not provided"}</p>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">Presentation</p>
                        <p>{project.presentation_url ?? "Not provided"}</p>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-6 border-t border-border pt-6">
                        <div className="space-y-2">
                          <Label htmlFor={`visibility-${project.project_id}`}>
                            Project Visibility
                          </Label>
                          <Select
                            value={draft.visibility}
                            onValueChange={(value: VisibilityValue) =>
                              setDrafts((currentDrafts) => ({
                                ...currentDrafts,
                                [project.project_id]: {
                                  ...draft,
                                  visibility: value,
                                },
                              }))
                            }
                          >
                            <SelectTrigger
                              id={`visibility-${project.project_id}`}
                              className="w-full sm:w-72"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {VISIBILITY_OPTIONS.map((visibility) => (
                                <SelectItem key={visibility} value={visibility}>
                                  {formatEnumLabel(visibility)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <Label>Tech Stack</Label>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Select the technologies recruiters should associate
                              with this project.
                            </p>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {TECH_STACK_OPTIONS.map((techStack) => (
                              <label
                                key={techStack}
                                className="flex items-center gap-3 rounded-md border border-border px-3 py-2 text-sm"
                              >
                                <Checkbox
                                  checked={draft.tech_stack.includes(techStack)}
                                  onCheckedChange={() =>
                                    setDrafts((currentDrafts) => ({
                                      ...currentDrafts,
                                      [project.project_id]: {
                                        ...draft,
                                        tech_stack: toggleArrayValue(
                                          draft.tech_stack,
                                          techStack,
                                        ),
                                      },
                                    }))
                                  }
                                />
                                <span>{formatEnumLabel(techStack)}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <Label>Your Roles</Label>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Select the roles that best describe your
                              contribution to this project.
                            </p>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {HACKER_ROLE_OPTIONS.map((role) => (
                              <label
                                key={role}
                                className="flex items-center gap-3 rounded-md border border-border px-3 py-2 text-sm"
                              >
                                <Checkbox
                                  checked={draft.roles.includes(role)}
                                  onCheckedChange={() =>
                                    setDrafts((currentDrafts) => ({
                                      ...currentDrafts,
                                      [project.project_id]: {
                                        ...draft,
                                        roles: toggleArrayValue(draft.roles, role),
                                      },
                                    }))
                                  }
                                />
                                <span>{formatEnumLabel(role)}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-end gap-3">
                          <Button
                            variant="outline"
                            type="button"
                            onClick={() => {
                              setDrafts((currentDrafts) => ({
                                ...currentDrafts,
                                [project.project_id]: buildProjectDraft(project),
                              }));
                              setEditingProjectId(null);
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            disabled={isSaving === project.project_id}
                            onClick={() => void handleSaveProject(project.project_id)}
                          >
                            {isSaving === project.project_id ? "Saving..." : "Save Changes"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-end border-t border-border pt-5">
                        <Button
                          type="button"
                          onClick={() => setEditingProjectId(project.project_id)}
                        >
                          Edit Project
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
