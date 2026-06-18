import { beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";

const mockState = vi.hoisted(() => ({
  appUser: {
    email: "recruiter@example.com",
    is_recruiter: true,
    user_id: "recruiter-123",
  },
}));

vi.mock("../auth/appUser.js", () => ({
  requireAppUser: () => [
    (
      req: { appUser?: typeof mockState.appUser },
      _res: unknown,
      next: () => void,
    ) => {
      req.appUser = mockState.appUser;
      next();
    },
  ],
}));

vi.mock("../db/dbInteractors/index.js", () => ({
  getRecruiterPreferenceByUserId: vi.fn(),
  listRecommendedCandidates: vi.fn(),
  searchRecruiterCandidates: vi.fn(),
}));

import router from "../routes/recruiterCandidates.js";
import {
  getRecruiterPreferenceByUserId,
  listRecommendedCandidates,
  searchRecruiterCandidates,
} from "../db/dbInteractors/index.js";

const app = express();
app.use(express.json());
app.use(router);

const candidate = {
  avatar: null,
  bio: "Frontend engineer",
  github: "https://github.com/candidate",
  grad_year: 2027,
  hacker_id: "hacker-123",
  level_of_study: "Undergraduate",
  linkedin: null,
  match_breakdown: {
    grad_year: 10,
    location: 15,
    performance: 15,
    skills: 35,
    tech_stack: 25,
  },
  match_score: 100,
  name: "Candidate User",
  portfolio: null,
  projects: [],
  regions: ["SAN_FRANCISCO"],
  roles: ["FRONTEND"],
  school: "SFSU",
  skills: ["REACT"],
  user_id: "user-123",
};

beforeEach(() => {
  vi.clearAllMocks();
  mockState.appUser = {
    email: "recruiter@example.com",
    is_recruiter: true,
    user_id: "recruiter-123",
  };
});

describe("GET /recruiter/candidates/recommendations", () => {
  it("rejects non-recruiters", async () => {
    mockState.appUser = {
      email: "hacker@example.com",
      is_recruiter: false,
      user_id: "user-123",
    };

    const response = await request(app).get(
      "/recruiter/candidates/recommendations",
    );

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: "Recruiter access required" });
    expect(getRecruiterPreferenceByUserId).not.toHaveBeenCalled();
  });

  it("returns a preferences error when the recruiter has no saved preferences", async () => {
    vi.mocked(getRecruiterPreferenceByUserId).mockResolvedValue(null as never);

    const response = await request(app).get(
      "/recruiter/candidates/recommendations",
    );

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "Recruiter preferences not found" });
    expect(listRecommendedCandidates).not.toHaveBeenCalled();
  });

  it("loads recommendations with a clamped limit", async () => {
    const preferences = {
      preference_id: "preference-123",
      user_id: "recruiter-123",
    };
    vi.mocked(getRecruiterPreferenceByUserId).mockResolvedValue(
      preferences as never,
    );
    vi.mocked(listRecommendedCandidates).mockResolvedValue([candidate] as never);

    const response = await request(app).get(
      "/recruiter/candidates/recommendations?limit=500",
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual([candidate]);
    expect(listRecommendedCandidates).toHaveBeenCalledWith(preferences, 50);
  });
});

describe("GET /recruiter/candidates/search", () => {
  it("parses candidate search filters", async () => {
    vi.mocked(searchRecruiterCandidates).mockResolvedValue([candidate] as never);

    const response = await request(app)
      .get("/recruiter/candidates/search")
      .query({
        grad_year_max: "2028",
        grad_year_min: "2026",
        keyword: "ai dashboard",
        limit: "12",
        locations: "SAN_FRANCISCO,SAN_JOSE",
        min_average_score: "8.5",
        roles: ["FRONTEND", "BACKEND"],
        skills: "REACT,TYPESCRIPT",
        tech_stack: "NEXTJS",
        winner_only: "true",
      });

    expect(response.status).toBe(200);
    expect(searchRecruiterCandidates).toHaveBeenCalledWith({
      grad_year_max: 2028,
      grad_year_min: 2026,
      keyword: "ai dashboard",
      limit: 12,
      locations: ["SAN_FRANCISCO", "SAN_JOSE"],
      min_average_score: 8.5,
      roles: ["FRONTEND", "BACKEND"],
      skills: ["REACT", "TYPESCRIPT"],
      tech_stack: ["NEXTJS"],
      winner_only: true,
    });
  });

  it("rejects invalid search filter values", async () => {
    const response = await request(app)
      .get("/recruiter/candidates/search")
      .query({ roles: "INVALID_ROLE" });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "roles contains an invalid value",
    });
    expect(searchRecruiterCandidates).not.toHaveBeenCalled();
  });
});
