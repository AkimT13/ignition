import {
  HackerRole,
  Region,
  Skill,
  TechStack,
  UserStatus,
  Visibility,
  type RecruiterPreference,
} from "../../generated/prisma/client.js";
import prisma from "../../db/prisma.js";
import {
  calculateCandidateMatchScore,
  candidateMatchesTargetRoles,
  type CandidateMatchBreakdown,
  type CandidateMatchInput,
  type RecruiterPreferenceMatchInput,
} from "../../recruiter/matching.js";

const RECRUITER_VISIBLE = [Visibility.PUBLIC, Visibility.RECRUITER_ONLY];

export interface RecruiterCandidateProject {
  average_score: number | null;
  demo_url: string | null;
  description: string;
  github_url: string | null;
  hackathon: {
    hackathon_id: string;
    name: string;
    organization_name: string | null;
  };
  is_winner: boolean;
  presentation_url: string | null;
  project_id: string;
  roles: HackerRole[];
  submitted_at: Date;
  tech_stack: TechStack[];
  title: string;
}

export interface RecruiterCandidate {
  avatar: string | null;
  bio: string | null;
  github: string | null;
  grad_year: number;
  hacker_id: string;
  level_of_study: string | null;
  linkedin: string | null;
  match_breakdown?: CandidateMatchBreakdown;
  match_score?: number;
  name: string;
  portfolio: string | null;
  projects: RecruiterCandidateProject[];
  regions: Region[];
  roles: HackerRole[];
  school: string;
  skills: Skill[];
  user_id: string;
}

export interface RecruiterCandidateSearchFilters {
  grad_year_max?: number;
  grad_year_min?: number;
  keyword?: string;
  limit: number;
  locations?: Region[];
  min_average_score?: number;
  roles?: HackerRole[];
  skills?: Skill[];
  tech_stack?: TechStack[];
  winner_only?: boolean;
}

async function listCandidateProfiles(roleFilter: HackerRole[] = []) {
  return await prisma.hackerProfile.findMany({
    where: {
      visibility: {
        in: RECRUITER_VISIBLE,
      },
      user: {
        status: UserStatus.ACTIVE,
      },
      ...(roleFilter.length > 0
        ? {
            OR: [
              {
                roles: {
                  hasSome: roleFilter,
                },
              },
              {
                projectContributions: {
                  some: {
                    roles: {
                      hasSome: roleFilter,
                    },
                    project: {
                      visibility: {
                        in: RECRUITER_VISIBLE,
                      },
                    },
                  },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      user: {
        select: {
          avatar: true,
          bio: true,
          first_name: true,
          github: true,
          last_name: true,
          linkedin: true,
          portfolio: true,
          user_id: true,
        },
      },
      projects: {
        where: {
          visibility: {
            in: RECRUITER_VISIBLE,
          },
        },
        include: buildCandidateProjectInclude(),
      },
      projectContributions: {
        where: {
          project: {
            visibility: {
              in: RECRUITER_VISIBLE,
            },
          },
        },
        include: {
          project: {
            include: buildCandidateProjectInclude(),
          },
        },
      },
    },
  });
}

function buildCandidateProjectInclude() {
  return {
    contributors: {
      select: {
        hacker_id: true,
        roles: true,
      },
    },
    evaluations: {
      select: {
        average_score: true,
        is_winner: true,
        score: true,
      },
    },
    hackathon: {
      select: {
        hackathon_id: true,
        name: true,
        organization: {
          select: {
            name: true,
          },
        },
      },
    },
  };
}

type CandidateProfileRecord = Awaited<
  ReturnType<typeof listCandidateProfiles>
>[number];

type CandidateProjectRecord =
  | CandidateProfileRecord["projects"][number]
  | CandidateProfileRecord["projectContributions"][number]["project"];

function averageProjectScore(
  evaluations: CandidateProjectRecord["evaluations"],
): number | null {
  const scores = evaluations
    .map((evaluation) =>
      evaluation.average_score !== null
        ? Number(evaluation.average_score)
        : evaluation.score,
    )
    .filter((score): score is number => score !== null && score !== undefined);

  if (scores.length === 0) return null;

  return Number(
    (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(2),
  );
}

function toProjectResponse(
  project: CandidateProjectRecord,
  roles: HackerRole[],
): RecruiterCandidateProject {
  return {
    average_score: averageProjectScore(project.evaluations),
    demo_url: project.demo_url,
    description: project.description,
    github_url: project.github_url,
    hackathon: {
      hackathon_id: project.hackathon.hackathon_id,
      name: project.hackathon.name,
      organization_name: project.hackathon.organization?.name ?? null,
    },
    is_winner: project.evaluations.some((evaluation) => evaluation.is_winner),
    presentation_url: project.presentation_url,
    project_id: project.project_id,
    roles,
    submitted_at: project.submitted_at,
    tech_stack: project.tech_stack,
    title: project.title,
  };
}

function buildVisibleProjectResponses(
  candidate: CandidateProfileRecord,
): RecruiterCandidateProject[] {
  const projects = new Map<string, RecruiterCandidateProject>();

  for (const project of candidate.projects) {
    const contributor = project.contributors.find(
      (entry) => entry.hacker_id === candidate.hacker_id,
    );
    projects.set(
      project.project_id,
      toProjectResponse(project, contributor?.roles ?? []),
    );
  }

  for (const contribution of candidate.projectContributions) {
    const existingProject = projects.get(contribution.project_id);
    if (existingProject) {
      projects.set(contribution.project_id, {
        ...existingProject,
        roles:
          existingProject.roles.length > 0
            ? existingProject.roles
            : contribution.roles,
      });
      continue;
    }

    projects.set(
      contribution.project_id,
      toProjectResponse(contribution.project, contribution.roles),
    );
  }

  return [...projects.values()].sort(
    (left, right) =>
      right.submitted_at.getTime() - left.submitted_at.getTime(),
  );
}

function toMatchInput(candidate: RecruiterCandidate): CandidateMatchInput {
  return {
    grad_year: candidate.grad_year,
    projects: candidate.projects.map((project) => ({
      average_score: project.average_score,
      is_winner: project.is_winner,
      roles: project.roles,
      tech_stack: project.tech_stack,
    })),
    regions: candidate.regions,
    roles: candidate.roles,
    skills: candidate.skills,
  };
}

function toPreferenceMatchInput(
  preferences: RecruiterPreference,
): RecruiterPreferenceMatchInput {
  return {
    grad_year_max: preferences.grad_year_max,
    grad_year_min: preferences.grad_year_min,
    min_average_score:
      preferences.min_average_score === null
        ? null
        : Number(preferences.min_average_score),
    prioritize_winners: preferences.prioritize_winners,
    remote_ok: preferences.remote_ok,
    target_locations: preferences.target_locations,
    target_roles: preferences.target_roles,
    target_skills: preferences.target_skills,
    target_tech_stack: preferences.target_tech_stack,
  };
}

function toCandidateResponse(
  candidate: CandidateProfileRecord,
): RecruiterCandidate {
  return {
    avatar: candidate.user.avatar,
    bio: candidate.user.bio,
    github: candidate.user.github,
    grad_year: candidate.grad_year,
    hacker_id: candidate.hacker_id,
    level_of_study: candidate.level_of_study,
    linkedin: candidate.user.linkedin,
    name: `${candidate.user.first_name} ${candidate.user.last_name}`.trim(),
    portfolio: candidate.user.portfolio,
    projects: buildVisibleProjectResponses(candidate),
    regions: candidate.regions,
    roles: candidate.roles,
    school: candidate.school,
    skills: candidate.skills,
    user_id: candidate.user.user_id,
  };
}

function normalizeKeyword(value: string): string {
  return value.trim().toLowerCase();
}

function techStackLabel(value: TechStack): string {
  return value.toLowerCase().replaceAll("_", " ");
}

function projectMatchesKeyword(
  project: RecruiterCandidateProject,
  keyword: string,
): boolean {
  const normalizedKeyword = normalizeKeyword(keyword);
  if (!normalizedKeyword) return true;

  const searchableText = [
    project.title,
    project.description,
    project.hackathon.name,
    project.hackathon.organization_name ?? "",
    ...project.tech_stack,
    ...project.tech_stack.map(techStackLabel),
  ]
    .join(" ")
    .toLowerCase();

  return searchableText.includes(normalizedKeyword);
}

function candidateMatchesSearch(
  candidate: RecruiterCandidate,
  filters: RecruiterCandidateSearchFilters,
): boolean {
  const candidateMatchInput = toMatchInput(candidate);

  if (
    filters.roles?.length &&
    !candidateMatchesTargetRoles(candidateMatchInput, filters.roles)
  ) {
    return false;
  }

  if (
    filters.skills?.length &&
    !filters.skills.some((skill) => candidate.skills.includes(skill))
  ) {
    return false;
  }

  if (
    filters.locations?.length &&
    !filters.locations.some((location) => candidate.regions.includes(location))
  ) {
    return false;
  }

  if (
    filters.grad_year_min !== undefined &&
    candidate.grad_year < filters.grad_year_min
  ) {
    return false;
  }

  if (
    filters.grad_year_max !== undefined &&
    candidate.grad_year > filters.grad_year_max
  ) {
    return false;
  }

  if (
    filters.tech_stack?.length &&
    !candidate.projects.some((project) =>
      project.tech_stack.some((tech) => filters.tech_stack?.includes(tech)),
    )
  ) {
    return false;
  }

  if (
    filters.keyword &&
    !candidate.projects.some((project) =>
      projectMatchesKeyword(project, filters.keyword ?? ""),
    )
  ) {
    return false;
  }

  if (
    filters.winner_only &&
    !candidate.projects.some((project) => project.is_winner)
  ) {
    return false;
  }

  if (
    filters.min_average_score !== undefined &&
    !candidate.projects.some(
      (project) =>
        project.average_score !== null &&
        project.average_score >= filters.min_average_score!,
    )
  ) {
    return false;
  }

  return true;
}

function latestProjectTime(candidate: RecruiterCandidate): number {
  return candidate.projects[0]?.submitted_at.getTime() ?? 0;
}

export async function listRecommendedCandidates(
  preferences: RecruiterPreference,
  limit: number,
): Promise<RecruiterCandidate[]> {
  const preferenceInput = toPreferenceMatchInput(preferences);
  const profiles = await listCandidateProfiles(preferenceInput.target_roles);

  return profiles
    .map(toCandidateResponse)
    .filter((candidate) =>
      candidateMatchesTargetRoles(toMatchInput(candidate), preferenceInput.target_roles),
    )
    .map((candidate) => {
      const match = calculateCandidateMatchScore(
        toMatchInput(candidate),
        preferenceInput,
      );
      return {
        ...candidate,
        match_breakdown: match.breakdown,
        match_score: match.score,
      };
    })
    .sort((left, right) => {
      const scoreDelta = (right.match_score ?? 0) - (left.match_score ?? 0);
      if (scoreDelta !== 0) return scoreDelta;
      return latestProjectTime(right) - latestProjectTime(left);
    })
    .slice(0, limit);
}

export async function searchRecruiterCandidates(
  filters: RecruiterCandidateSearchFilters,
): Promise<RecruiterCandidate[]> {
  const profiles = await listCandidateProfiles(filters.roles ?? []);

  return profiles
    .map(toCandidateResponse)
    .filter((candidate) => candidateMatchesSearch(candidate, filters))
    .sort((left, right) => {
      const projectDelta = latestProjectTime(right) - latestProjectTime(left);
      if (projectDelta !== 0) return projectDelta;
      return left.name.localeCompare(right.name);
    })
    .slice(0, filters.limit);
}
