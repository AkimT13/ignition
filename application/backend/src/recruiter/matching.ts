import type {
  HackerRole,
  Region,
  Skill,
  TechStack,
} from "../generated/prisma/client.js";

export interface CandidateProjectMatchInput {
  average_score: number | null;
  is_winner: boolean;
  roles: HackerRole[];
  tech_stack: TechStack[];
}

export interface CandidateMatchInput {
  grad_year: number;
  projects: CandidateProjectMatchInput[];
  regions: Region[];
  roles: HackerRole[];
  skills: Skill[];
}

export interface RecruiterPreferenceMatchInput {
  grad_year_max: number | null;
  grad_year_min: number | null;
  min_average_score: number | null;
  prioritize_winners: boolean;
  remote_ok: boolean;
  target_locations: Region[];
  target_roles: HackerRole[];
  target_skills: Skill[];
  target_tech_stack: TechStack[];
}

export interface CandidateMatchBreakdown {
  grad_year: number;
  location: number;
  performance: number;
  skills: number;
  tech_stack: number;
}

export interface CandidateMatchScore {
  breakdown: CandidateMatchBreakdown;
  score: number;
}

const MATCH_WEIGHTS = {
  grad_year: 10,
  location: 15,
  performance: 15,
  skills: 35,
  tech_stack: 25,
} as const;

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

function hasOverlap<T>(left: T[], right: T[]): boolean {
  const rightValues = new Set(right);
  return left.some((value) => rightValues.has(value));
}

function overlapScore<T>(actualValues: T[], targetValues: T[], weight: number) {
  const targets = unique(targetValues);
  if (targets.length === 0) return 0;

  const actual = new Set(actualValues);
  const matched = targets.filter((target) => actual.has(target)).length;
  return (matched / targets.length) * weight;
}

function roundScore(score: number): number {
  return Number(score.toFixed(1));
}

export function candidateMatchesTargetRoles(
  candidate: CandidateMatchInput,
  targetRoles: HackerRole[],
): boolean {
  if (targetRoles.length === 0) return true;

  const projectRoles = candidate.projects.flatMap((project) => project.roles);
  return hasOverlap([...candidate.roles, ...projectRoles], targetRoles);
}

export function calculateCandidateMatchScore(
  candidate: CandidateMatchInput,
  preferences: RecruiterPreferenceMatchInput,
): CandidateMatchScore {
  const projectTechStack = unique(
    candidate.projects.flatMap((project) => project.tech_stack),
  );

  const skills = overlapScore(
    candidate.skills,
    preferences.target_skills,
    MATCH_WEIGHTS.skills,
  );

  const techStack = overlapScore(
    projectTechStack,
    preferences.target_tech_stack,
    MATCH_WEIGHTS.tech_stack,
  );

  const location =
    preferences.remote_ok ||
    hasOverlap(candidate.regions, preferences.target_locations)
      ? MATCH_WEIGHTS.location
      : 0;

  const hasGradYearPreference =
    preferences.grad_year_min !== null || preferences.grad_year_max !== null;
  const meetsGradYearMin =
    preferences.grad_year_min === null ||
    candidate.grad_year >= preferences.grad_year_min;
  const meetsGradYearMax =
    preferences.grad_year_max === null ||
    candidate.grad_year <= preferences.grad_year_max;
  const gradYear =
    hasGradYearPreference && meetsGradYearMin && meetsGradYearMax
      ? MATCH_WEIGHTS.grad_year
      : 0;

  const activePerformancePreferences =
    (preferences.prioritize_winners ? 1 : 0) +
    (preferences.min_average_score !== null ? 1 : 0);
  const performanceShare =
    activePerformancePreferences > 0
      ? MATCH_WEIGHTS.performance / activePerformancePreferences
      : 0;

  let performance = 0;
  if (
    preferences.prioritize_winners &&
    candidate.projects.some((project) => project.is_winner)
  ) {
    performance += performanceShare;
  }

  if (preferences.min_average_score !== null) {
    const scores = candidate.projects
      .map((project) => project.average_score)
      .filter((score): score is number => score !== null);
    const bestScore = scores.length > 0 ? Math.max(...scores) : null;

    if (bestScore !== null) {
      const threshold = preferences.min_average_score;
      const scoreRatio = threshold > 0 ? Math.min(bestScore / threshold, 1) : 1;
      performance += scoreRatio * performanceShare;
    }
  }

  const breakdown = {
    grad_year: roundScore(gradYear),
    location: roundScore(location),
    performance: roundScore(performance),
    skills: roundScore(skills),
    tech_stack: roundScore(techStack),
  };

  return {
    breakdown,
    score: roundScore(
      breakdown.skills +
        breakdown.tech_stack +
        breakdown.location +
        breakdown.grad_year +
        breakdown.performance,
    ),
  };
}
