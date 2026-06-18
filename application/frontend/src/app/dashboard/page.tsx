"use client";

import Link from "next/link";
import type { FormEvent, ReactElement } from "react";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowSquareOut,
  Plus,
  MagnifyingGlass,
  Buildings,
  GithubLogo,
  LinkedinLogo,
  Trophy,
  Calendar,
  MapPin,
} from "@phosphor-icons/react/dist/ssr";
import { useAppUser } from "@/lib/useAppUser";
import HackathonParticipationCard from "@/components/dashboard/HackathonParticipationCard";
import {
  HACKER_ROLE_OPTIONS,
  REGION_OPTIONS,
  SKILL_OPTIONS,
  TECH_STACK_OPTIONS,
  getRecruiterCandidateRecommendations,
  getMyOrganizations,
  getHackathons,
  getMyParticipations,
  searchRecruiterCandidates,
  type OrgWithRole,
  type Hackathon,
  type HackerRoleValue,
  type MyHackathonParticipation,
  type RecruiterCandidate,
  type RegionValue,
  type SkillValue,
  type TechStackValue,
} from "@/lib/api";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import {
  HackathonStatusBadge,
  hackathonTypeLabel,
  formatHackathonDateRange,
} from "@/components/hackathons/HackathonStatusBadge";

const TAB_VALUES = ["participating", "organizations", "hosted", "candidates"] as const;
type TabValue = (typeof TAB_VALUES)[number];

type CandidateFilterKey = "roles" | "skills" | "tech_stack" | "locations";

interface CandidateFilterState {
  grad_year_max: string;
  grad_year_min: string;
  keyword: string;
  locations: RegionValue[];
  min_average_score: string;
  roles: HackerRoleValue[];
  skills: SkillValue[];
  tech_stack: TechStackValue[];
  winner_only: boolean;
}

function isTabValue(value: string | null): value is TabValue {
  return !!value && TAB_VALUES.includes(value as TabValue);
}

function formatEnumLabel(value: string): string {
  const specialLabels: Record<string, string> = {
    AWS: "AWS",
    AWS_STACK: "AWS Stack",
    CSS: "CSS",
    HTML: "HTML",
    JAVASCRIPT: "JavaScript",
    MEAN: "MEAN",
    MERN: "MERN",
    NEXTJS: "Next.js",
    NODEJS: "Node.js",
    POSTGRES: "Postgres",
    SQL: "SQL",
    TYPESCRIPT: "TypeScript",
  };

  if (specialLabels[value]) return specialLabels[value];

  return value
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function toggleListValue<T extends string>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter((entry) => entry !== value)
    : [...values, value];
}

function parseOptionalNumber(value: string, field: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return undefined;

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    throw new Error(`${field} must be a valid number.`);
  }

  return parsed;
}

function CandidateCheckboxGroup<T extends string>({
  label,
  options,
  values,
  onChange,
}: {
  label: string;
  onChange: (values: T[]) => void;
  options: readonly T[];
  values: T[];
}): ReactElement {
  return (
    <div className="space-y-3">
      <Label className="text-sm font-medium">{label}</Label>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {options.map((option) => (
          <label
            key={option}
            className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"
          >
            <Checkbox
              checked={values.includes(option)}
              onCheckedChange={() => onChange(toggleListValue(values, option))}
            />
            <span>{formatEnumLabel(option)}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function CandidateCard({
  candidate,
  showMatchScore,
}: {
  candidate: RecruiterCandidate;
  showMatchScore?: boolean;
}): ReactElement {
  const visibleProjects = candidate.projects.slice(0, 3);
  const initial = candidate.name.charAt(0).toUpperCase();
  const links = [
    {
      href: candidate.github,
      icon: GithubLogo,
      label: "GitHub",
    },
    {
      href: candidate.linkedin,
      icon: LinkedinLogo,
      label: "LinkedIn",
    },
    {
      href: candidate.portfolio,
      icon: ArrowSquareOut,
      label: "Portfolio",
    },
  ].filter((link): link is {
    href: string;
    icon: typeof GithubLogo;
    label: string;
  } => Boolean(link.href));

  return (
    <Card>
      <CardContent className="space-y-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-semibold text-primary">
              {candidate.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={candidate.avatar}
                  alt=""
                  className="h-full w-full rounded-full object-cover"
                />
              ) : (
                initial
              )}
            </div>
            <div className="min-w-0 space-y-2">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  {candidate.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {candidate.school} · Class of {candidate.grad_year}
                  {candidate.level_of_study
                    ? ` · ${candidate.level_of_study}`
                    : ""}
                </p>
              </div>
              {candidate.bio && (
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {candidate.bio}
                </p>
              )}
            </div>
          </div>

          {showMatchScore && candidate.match_score !== undefined && (
            <div className="rounded-md border border-border px-4 py-3 text-center">
              <div className="text-2xl font-bold text-foreground">
                {candidate.match_score.toFixed(1)}
              </div>
              <div className="text-xs text-muted-foreground">Match Score</div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {candidate.roles.map((role) => (
            <Badge key={role} variant="secondary">
              {formatEnumLabel(role)}
            </Badge>
          ))}
          {candidate.skills.map((skill) => (
            <Badge key={skill} variant="outline">
              {formatEnumLabel(skill)}
            </Badge>
          ))}
          {candidate.regions.map((region) => (
            <Badge key={region} variant="outline">
              {formatEnumLabel(region)}
            </Badge>
          ))}
        </div>

        {showMatchScore && candidate.match_breakdown && (
          <div className="grid gap-2 sm:grid-cols-5">
            {Object.entries(candidate.match_breakdown).map(([key, value]) => (
              <div key={key} className="rounded-md bg-accent/50 px-3 py-2">
                <div className="text-xs text-muted-foreground">
                  {formatEnumLabel(key)}
                </div>
                <div className="text-sm font-semibold text-foreground">
                  {value.toFixed(1)}
                </div>
              </div>
            ))}
          </div>
        )}

        {links.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {links.map(({ href, icon: Icon, label }) => (
              <Button key={label} asChild size="sm" variant="outline">
                <a href={href} target="_blank" rel="noreferrer">
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </a>
              </Button>
            ))}
          </div>
        )}

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-foreground">
              Visible Projects
            </h4>
            <span className="text-xs text-muted-foreground">
              {candidate.projects.length}
            </span>
          </div>

          {visibleProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No public or recruiter-visible projects yet.
            </p>
          ) : (
            <div className="space-y-4">
              {visibleProjects.map((project) => (
                <div
                  key={project.project_id}
                  className="space-y-2 border-l-2 border-border pl-4"
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h5 className="font-medium text-foreground">
                        {project.title}
                      </h5>
                      <p className="text-xs text-muted-foreground">
                        {project.hackathon.name} ·{" "}
                        {formatDate(project.submitted_at)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {project.is_winner && <Badge>Winner</Badge>}
                      {project.average_score !== null && (
                        <Badge variant="outline">
                          Avg {project.average_score.toFixed(1)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {project.description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {project.tech_stack.map((tech) => (
                      <Badge key={tech} variant="outline">
                        {formatEnumLabel(tech)}
                      </Badge>
                    ))}
                    {project.roles.map((role) => (
                      <Badge key={role} variant="secondary">
                        {formatEnumLabel(role)}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function RecruiterCandidatesTab({
  getToken,
}: {
  getToken: () => Promise<string | null>;
}): ReactElement {
  const [recommendations, setRecommendations] = useState<RecruiterCandidate[]>([]);
  const [recommendationError, setRecommendationError] = useState<string | null>(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [searchResults, setSearchResults] = useState<RecruiterCandidate[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [filters, setFilters] = useState<CandidateFilterState>({
    grad_year_max: "",
    grad_year_min: "",
    keyword: "",
    locations: [],
    min_average_score: "",
    roles: [],
    skills: [],
    tech_stack: [],
    winner_only: false,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadRecommendations(): Promise<void> {
      setRecommendationsLoading(true);
      setRecommendationError(null);
      try {
        const token = await getToken();
        if (!token) return;

        const candidates = await getRecruiterCandidateRecommendations(token, 10);
        if (!cancelled) setRecommendations(candidates);
      } catch (err) {
        if (!cancelled) {
          setRecommendationError(
            err instanceof Error
              ? err.message
              : "Failed to load recommendations",
          );
        }
      } finally {
        if (!cancelled) setRecommendationsLoading(false);
      }
    }

    loadRecommendations();
    return () => {
      cancelled = true;
    };
  }, [getToken]);

  function updateFilterList<T extends CandidateFilterKey>(
    key: T,
    values: CandidateFilterState[T],
  ): void {
    setFilters((current) => ({ ...current, [key]: values }));
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSearchError(null);
    setSearchLoading(true);
    setHasSearched(true);

    try {
      const gradYearMin = parseOptionalNumber(
        filters.grad_year_min,
        "Graduation year min",
      );
      const gradYearMax = parseOptionalNumber(
        filters.grad_year_max,
        "Graduation year max",
      );
      const minAverageScore = parseOptionalNumber(
        filters.min_average_score,
        "Minimum average score",
      );

      if (
        gradYearMin !== undefined &&
        gradYearMax !== undefined &&
        gradYearMin > gradYearMax
      ) {
        throw new Error("Minimum graduation year cannot be after maximum graduation year.");
      }

      if (
        minAverageScore !== undefined &&
        (minAverageScore < 0 || minAverageScore > 10)
      ) {
        throw new Error("Minimum average score must be between 0 and 10.");
      }

      const token = await getToken();
      if (!token) return;

      const candidates = await searchRecruiterCandidates(token, {
        grad_year_max: gradYearMax,
        grad_year_min: gradYearMin,
        keyword: filters.keyword.trim() || undefined,
        limit: 25,
        locations: filters.locations,
        min_average_score: minAverageScore,
        roles: filters.roles,
        skills: filters.skills,
        tech_stack: filters.tech_stack,
        winner_only: filters.winner_only || undefined,
      });

      setSearchResults(candidates);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Failed to search candidates");
    } finally {
      setSearchLoading(false);
    }
  }

  function clearSearch(): void {
    setFilters({
      grad_year_max: "",
      grad_year_min: "",
      keyword: "",
      locations: [],
      min_average_score: "",
      roles: [],
      skills: [],
      tech_stack: [],
      winner_only: false,
    });
    setSearchError(null);
    setSearchResults([]);
    setHasSearched(false);
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            Recommended Candidates
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ranked from your saved recruiter preferences.
          </p>
        </div>

        {recommendationError && (
          <Alert variant="destructive">
            <AlertDescription>{recommendationError}</AlertDescription>
          </Alert>
        )}

        {recommendationsLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-72 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        ) : recommendations.length === 0 && !recommendationError ? (
          <Card className="border-dashed bg-accent/30">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No visible candidates match your current recruiter preferences.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {recommendations.map((candidate) => (
              <CandidateCard
                key={candidate.hacker_id}
                candidate={candidate}
                showMatchScore
              />
            ))}
          </div>
        )}
      </section>

      <section id="candidate-search" className="scroll-mt-24 space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            Candidate Search
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Filter visible candidate profiles and portfolio projects.
          </p>
        </div>

        <Card>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="candidate_keyword">Keyword</Label>
                  <Input
                    id="candidate_keyword"
                    value={filters.keyword}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        keyword: event.target.value,
                      }))
                    }
                    placeholder="Project title, description, hackathon, tech"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="candidate_grad_year_min">Grad Min</Label>
                  <Input
                    id="candidate_grad_year_min"
                    inputMode="numeric"
                    type="number"
                    value={filters.grad_year_min}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        grad_year_min: event.target.value,
                      }))
                    }
                    placeholder="2026"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="candidate_grad_year_max">Grad Max</Label>
                  <Input
                    id="candidate_grad_year_max"
                    inputMode="numeric"
                    type="number"
                    value={filters.grad_year_max}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        grad_year_max: event.target.value,
                      }))
                    }
                    placeholder="2028"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-[1fr_220px]">
                <div className="space-y-2">
                  <Label htmlFor="candidate_min_average_score">
                    Min Average Score
                  </Label>
                  <Input
                    id="candidate_min_average_score"
                    inputMode="decimal"
                    max="10"
                    min="0"
                    step="0.1"
                    type="number"
                    value={filters.min_average_score}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        min_average_score: event.target.value,
                      }))
                    }
                    placeholder="8.0"
                  />
                </div>
                <div className="flex min-h-11 items-center gap-3 rounded-md border border-border px-3 py-2">
                  <Checkbox
                    id="candidate_winner_only"
                    checked={filters.winner_only}
                    onCheckedChange={(checked) =>
                      setFilters((current) => ({
                        ...current,
                        winner_only: checked === true,
                      }))
                    }
                  />
                  <Label
                    htmlFor="candidate_winner_only"
                    className="font-normal"
                  >
                    Winners only
                  </Label>
                </div>
              </div>

              <CandidateCheckboxGroup
                label="Roles"
                options={HACKER_ROLE_OPTIONS}
                values={filters.roles}
                onChange={(values) => updateFilterList("roles", values)}
              />
              <CandidateCheckboxGroup
                label="Skills"
                options={SKILL_OPTIONS}
                values={filters.skills}
                onChange={(values) => updateFilterList("skills", values)}
              />
              <CandidateCheckboxGroup
                label="Tech Stack"
                options={TECH_STACK_OPTIONS}
                values={filters.tech_stack}
                onChange={(values) => updateFilterList("tech_stack", values)}
              />
              <CandidateCheckboxGroup
                label="Locations"
                options={REGION_OPTIONS}
                values={filters.locations}
                onChange={(values) => updateFilterList("locations", values)}
              />

              {searchError && (
                <Alert variant="destructive">
                  <AlertDescription>{searchError}</AlertDescription>
                </Alert>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearSearch}
                  disabled={searchLoading}
                >
                  Clear
                </Button>
                <Button type="submit" disabled={searchLoading}>
                  <MagnifyingGlass className="h-4 w-4" aria-hidden />
                  {searchLoading ? "Searching..." : "Search Candidates"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {hasSearched && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-foreground">
                Search Results
              </h3>
              <span className="text-sm text-muted-foreground">
                {searchResults.length} candidates
              </span>
            </div>

            {searchLoading ? (
              <Skeleton className="h-72 w-full" />
            ) : searchResults.length === 0 && !searchError ? (
              <Card className="border-dashed bg-accent/30">
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No visible candidates match these filters.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {searchResults.map((candidate) => (
                  <CandidateCard
                    key={candidate.hacker_id}
                    candidate={candidate}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function DashboardContent(): ReactElement {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    appUser,
    error: userError,
    loading: userLoading,
    needsOnboarding,
    isSignedIn,
    getToken,
  } = useAppUser();
  const [organizations, setOrganizations] = useState<OrgWithRole[]>([]);
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);
  const [participations, setParticipations] = useState<MyHackathonParticipation[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const tabParam = searchParams.get("tab");
  const requestedTab: TabValue = isTabValue(tabParam) ? tabParam : "participating";
  const activeTab: TabValue =
    requestedTab === "candidates" && !appUser?.is_recruiter
      ? "participating"
      : requestedTab;

  useEffect(() => {
    if (!userLoading && isSignedIn && needsOnboarding) {
      router.replace("/onboarding");
    }
  }, [isSignedIn, needsOnboarding, router, userLoading]);

  useEffect(() => {
    if (!isSignedIn || !appUser) return;

    async function loadData(): Promise<void> {
      setLoadingData(true);
      setDataError(null);
      try {
        const token = await getToken();
        if (!token) return;

        const [orgs, myParticipations] = await Promise.all([
          getMyOrganizations(token),
          getMyParticipations(token),
        ]);
        setOrganizations(orgs);
        setParticipations(myParticipations);

        const organizationHackathons = await Promise.all(
          orgs.map((org) =>
            getHackathons({ organizationId: org.organization_id }),
          ),
        );

        const orgHackathons = organizationHackathons.flat();

        const seen = new Set<string>();
        const unique = orgHackathons.filter((h) => {
          if (seen.has(h.hackathon_id)) return false;
          seen.add(h.hackathon_id);
          return true;
        });
        setHackathons(unique);
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : "Failed to load dashboard data",
        );
      } finally {
        setLoadingData(false);
      }
    }

    loadData();
  }, [appUser, isSignedIn, getToken]);

  function handleTabChange(value: string): void {
    if (!isTabValue(value)) return;
    if (value === "candidates" && !appUser?.is_recruiter) return;

    const params = new URLSearchParams(searchParams.toString());
    if (value === "participating") {
      params.delete("tab");
    } else {
      params.set("tab", value);
    }
    const query = params.toString();
    router.replace(`/dashboard${query ? `?${query}` : ""}`, { scroll: false });
  }

  if (userLoading) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Please sign in to view your dashboard.
      </div>
    );
  }

  if (userError) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background px-6 text-center">
        <Alert variant="destructive" className="max-w-md">
          <AlertDescription>{userError}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!appUser) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }

  const displayName = appUser.first_name || "User";
  const displayEmail = appUser.email;
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-[calc(100vh-160px)] bg-background text-foreground">
      <main className="mx-auto w-full max-w-7xl px-6 py-10">
        {/* Welcome */}
        <Card className="mb-8 overflow-hidden border-border/80 bg-gradient-to-br from-card via-card to-accent/60">
          <CardContent className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-5">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary ring-4 ring-accent/50">
                {initial}
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                  Welcome back, {displayName}!
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {displayEmail}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/profile">My Profile</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/portfolio">My Portfolio</Link>
              </Button>
              {appUser.is_recruiter && (
                <Button asChild variant="outline">
                  <Link href="/dashboard?tab=candidates#candidate-search">
                    <MagnifyingGlass className="h-4 w-4" aria-hidden />
                    Find Candidates
                  </Link>
                </Button>
              )}
              <Button asChild>
                <Link href="/hackathons">
                  <MagnifyingGlass className="h-4 w-4" aria-hidden />
                  Find Hackathons
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {dataError && (
          <Alert variant="destructive" className="mb-8">
            <AlertDescription>{dataError}</AlertDescription>
          </Alert>
        )}

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList>
            <TabsTrigger value="participating">Participating</TabsTrigger>
            <TabsTrigger value="organizations">Organizations</TabsTrigger>
            <TabsTrigger value="hosted">Hosted Hackathons</TabsTrigger>
            {appUser.is_recruiter && (
              <TabsTrigger value="candidates">Recruiting</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="participating" className="mt-6">
            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                My Participations
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Track the hackathons you have joined and jump back into team management.
              </p>
            </div>

            {loadingData ? (
              <div className="space-y-4">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
            ) : participations.length === 0 ? (
              <Card className="border-dashed bg-accent/30">
                <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
                  <Trophy className="h-10 w-10 text-muted-foreground" aria-hidden />
                  <p className="text-sm text-muted-foreground">
                    You have not joined any hackathons yet.
                  </p>
                  <Button asChild>
                    <Link href="/hackathons">Browse Hackathons</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {participations.map((participation) => (
                  <HackathonParticipationCard
                    key={participation.hackathon.hackathon_id}
                    participation={participation}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="organizations" className="mt-6">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  My Organizations
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Manage your organizations and organization settings.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/organizations/new">
                  <Plus className="h-4 w-4" aria-hidden />
                  Create Organization
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {loadingData ? (
                <>
                  <Skeleton className="h-60 w-full" />
                  <Skeleton className="h-60 w-full" />
                  <Skeleton className="h-60 w-full" />
                </>
              ) : (
                organizations.map((org) => (
                  <Card
                    key={org.organization_id}
                    className="flex flex-col transition-all hover:-translate-y-1 hover:shadow-md"
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent text-lg font-bold text-accent-foreground">
                          {org.name.charAt(0)}
                        </div>
                        <Badge variant="secondary">{org.role}</Badge>
                      </div>
                      <CardTitle className="mt-3">{org.name}</CardTitle>
                      <CardDescription className="line-clamp-2">
                        {org.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <div className="flex gap-4 text-xs text-muted-foreground">
                        <span>{org.members?.length ?? 0} Members</span>
                        <span>{org.hackathons?.length ?? 0} Hackathons</span>
                      </div>
                    </CardContent>
                    <CardFooter className="justify-end border-t bg-accent/40 pt-4">
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={`/organizations/${org.organization_id}/settings`}
                        >
                          Manage
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                ))
              )}

              {!loadingData && (
                <Card className="flex min-h-[260px] flex-col items-center justify-center border-2 border-dashed bg-accent/20 p-6 text-center">
                  <Buildings className="mb-3 h-8 w-8 text-muted-foreground" aria-hidden />
                  <h3 className="font-semibold text-foreground">
                    New Organization
                  </h3>
                  <p className="mt-1 mb-4 text-sm text-muted-foreground">
                    Start hosting your own hackathons
                  </p>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/organizations/new">
                      <Plus className="h-4 w-4" aria-hidden />
                      Create Now
                    </Link>
                  </Button>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="hosted" className="mt-6">
            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                Hosted Hackathons
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                View and edit hackathons created through your organizations.
              </p>
            </div>

            {loadingData ? (
              <div className="space-y-4">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
            ) : hackathons.length === 0 ? (
              <Card className="border-dashed bg-accent/30">
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No hackathons yet. Create one from an organization.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {hackathons.map((hackathon) => (
                  <Card key={hackathon.hackathon_id}>
                    <CardContent className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <HackathonStatusBadge status={hackathon.status} />
                          <Badge variant="outline">
                            {hackathonTypeLabel(hackathon.type)}
                          </Badge>
                        </div>
                        <h3 className="text-lg font-semibold text-foreground">
                          {hackathon.name}
                        </h3>
                        <div className="flex flex-col gap-1.5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:gap-4">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" aria-hidden />
                            {formatHackathonDateRange(
                              hackathon.start_date,
                              hackathon.end_date,
                            )}
                          </span>
                          {hackathon.location && (
                            <span className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5" aria-hidden />
                              {hackathon.location}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/hackathons/${hackathon.hackathon_id}`}>
                            View
                          </Link>
                        </Button>
                        <Button asChild size="sm">
                          <Link
                            href={`/organizations/${hackathon.organization_id}/hackathons/${hackathon.hackathon_id}/edit`}
                          >
                            Edit
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {appUser.is_recruiter && (
            <TabsContent value="candidates" className="mt-6">
              <RecruiterCandidatesTab getToken={getToken} />
            </TabsContent>
          )}
        </Tabs>
      </main>
    </div>
  );
}

export default function DashboardPage(): ReactElement {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-background text-sm text-muted-foreground">
          Loading...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
