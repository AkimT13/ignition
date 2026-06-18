import { describe, expect, it } from "vitest";
import {
  HackerRole,
  Region,
  Skill,
  TechStack,
} from "../generated/prisma/client.js";
import {
  calculateCandidateMatchScore,
  candidateMatchesTargetRoles,
  type CandidateMatchInput,
  type RecruiterPreferenceMatchInput,
} from "../recruiter/matching.js";

const baseCandidate: CandidateMatchInput = {
  grad_year: 2027,
  projects: [
    {
      average_score: 9,
      is_winner: true,
      roles: [HackerRole.FRONTEND],
      tech_stack: [TechStack.NEXTJS, TechStack.MERN],
    },
  ],
  regions: [Region.SAN_FRANCISCO],
  roles: [HackerRole.BACKEND],
  skills: [Skill.REACT, Skill.TYPESCRIPT, Skill.NODEJS],
};

const basePreferences: RecruiterPreferenceMatchInput = {
  grad_year_max: 2028,
  grad_year_min: 2026,
  min_average_score: 8,
  prioritize_winners: true,
  remote_ok: false,
  target_locations: [Region.SAN_FRANCISCO],
  target_roles: [HackerRole.FRONTEND],
  target_skills: [Skill.REACT, Skill.TYPESCRIPT],
  target_tech_stack: [TechStack.NEXTJS, TechStack.MERN],
};

describe("recruiter candidate matching", () => {
  it("scores a complete candidate match out of 100", () => {
    const match = calculateCandidateMatchScore(baseCandidate, basePreferences);

    expect(match.score).toBe(100);
    expect(match.breakdown).toEqual({
      grad_year: 10,
      location: 15,
      performance: 15,
      skills: 35,
      tech_stack: 25,
    });
  });

  it("keeps empty preference categories at zero under fixed weights", () => {
    const match = calculateCandidateMatchScore(baseCandidate, {
      ...basePreferences,
      grad_year_max: null,
      grad_year_min: null,
      min_average_score: null,
      prioritize_winners: false,
      remote_ok: false,
      target_locations: [],
      target_skills: [],
      target_tech_stack: [],
    });

    expect(match.score).toBe(0);
  });

  it("matches required roles from profile roles or visible project roles", () => {
    expect(
      candidateMatchesTargetRoles(baseCandidate, [HackerRole.FRONTEND]),
    ).toBe(true);
    expect(
      candidateMatchesTargetRoles(baseCandidate, [HackerRole.BACKEND]),
    ).toBe(true);
    expect(candidateMatchesTargetRoles(baseCandidate, [])).toBe(true);
    expect(candidateMatchesTargetRoles(baseCandidate, [HackerRole.DEVOPS])).toBe(
      false,
    );
  });

  it("shares performance points across winner and minimum score preferences", () => {
    const match = calculateCandidateMatchScore(
      {
        ...baseCandidate,
        projects: [
          {
            average_score: 4,
            is_winner: true,
            roles: [],
            tech_stack: [],
          },
        ],
        regions: [],
        skills: [],
      },
      {
        ...basePreferences,
        grad_year_max: null,
        grad_year_min: null,
        target_locations: [],
        target_skills: [],
        target_tech_stack: [],
      },
    );

    expect(match.breakdown.performance).toBe(11.3);
    expect(match.score).toBe(11.3);
  });

  it("uses remote preference as a full location match", () => {
    const match = calculateCandidateMatchScore(
      { ...baseCandidate, regions: [] },
      {
        ...basePreferences,
        grad_year_max: null,
        grad_year_min: null,
        min_average_score: null,
        prioritize_winners: false,
        remote_ok: true,
        target_locations: [],
        target_skills: [],
        target_tech_stack: [],
      },
    );

    expect(match.breakdown.location).toBe(15);
    expect(match.score).toBe(15);
  });
});
