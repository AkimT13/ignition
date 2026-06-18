import { beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";

vi.mock("@clerk/express", () => ({
  requireAuth: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  getAuth: () => ({ userId: "clerk-123" }),
}));

vi.mock("../auth/appUser.js", () => ({
  requireAppUser: () => [
    (
      req: { appUser?: { user_id: string; email: string } },
      _res: unknown,
      next: () => void,
    ) => {
      req.appUser = { user_id: "user-123", email: "user@example.com" };
      next();
    },
  ],
}));

vi.mock("../db/dbInteractors/index.js", () => ({
  createHackerProfile: vi.fn(),
  getUserByClerkId: vi.fn(),
  getHackerProfileByUserId: vi.fn(),
  syncUserFromClerk: vi.fn(),
  getOrganizationsByOwner: vi.fn(),
  getOrganizationsByMember: vi.fn(),
  listMyHackathonParticipations: vi.fn(),
  createRecruiterPreference: vi.fn(),
  getRecruiterPreferenceByUserId: vi.fn(),
  updateRecruiterPreference: vi.fn(),
  listPortfolioProjectsByHackerId: vi.fn(),
  updateHackerProfile: vi.fn(),
  updateUserProfileFields: vi.fn(),
  updatePortfolioProjectForHacker: vi.fn(),
}));

import router from "../routes/me.js";
import {
  createHackerProfile,
  createRecruiterPreference,
  getHackerProfileByUserId,
  getRecruiterPreferenceByUserId,
  listMyHackathonParticipations,
  listPortfolioProjectsByHackerId,
  syncUserFromClerk,
  updateHackerProfile,
  updateUserProfileFields,
  updatePortfolioProjectForHacker,
} from "../db/dbInteractors/index.js";

const app = express();
app.use(express.json());
app.use(router);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /me/participations", () => {
  it("must return the current user's participations", async () => {
    const participations = [
      {
        hackathon: {
          hackathon_id: "hackathon-123",
          name: "Launch Weekend",
        },
        registration: {
          hackathon_application_id: "application-123",
          status: "ACCEPTED",
        },
        current_team: null,
        can_withdraw: true,
      },
    ];

    vi.mocked(listMyHackathonParticipations).mockResolvedValue(
      participations as never,
    );

    const response = await request(app).get("/me/participations");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(participations);
    expect(listMyHackathonParticipations).toHaveBeenCalledWith("user-123");
  });

  it("must return an internal error when listing participations fails", async () => {
    vi.mocked(listMyHackathonParticipations).mockRejectedValue(
      new Error("database unavailable"),
    );

    const response = await request(app).get("/me/participations");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: "Failed to fetch participations" });
  });
});

describe("POST /me/bootstrap", () => {
  const recruiterPreferences = {
    target_skills: ["REACT", "TYPESCRIPT"],
    target_tech_stack: ["NEXTJS"],
    target_roles: ["FRONTEND"],
    target_locations: ["SAN_FRANCISCO"],
    remote_ok: true,
    grad_year_min: 2026,
    grad_year_max: 2028,
    prioritize_winners: true,
    min_average_score: 8.5,
  };

  it("creates recruiter preferences when recruiter onboarding is selected", async () => {
    const user = {
      user_id: "user-123",
      email: "recruiter@example.com",
      username: "recruiter",
      first_name: "Recruiter",
      last_name: "User",
      telephone: "555-555-5555",
      is_recruiter: true,
    };

    vi.mocked(syncUserFromClerk).mockResolvedValue(user as never);
    vi.mocked(getRecruiterPreferenceByUserId).mockResolvedValue(null as never);
    vi.mocked(createRecruiterPreference).mockResolvedValue({
      preference_id: "preference-123",
    } as never);

    const response = await request(app).post("/me/bootstrap").send({
      email: user.email,
      username: user.username,
      first_name: user.first_name,
      last_name: user.last_name,
      telephone: user.telephone,
      is_recruiter: true,
      recruiter_preferences: recruiterPreferences,
    });

    expect(response.status).toBe(201);
    expect(syncUserFromClerk).toHaveBeenCalledWith("clerk-123", {
      email: user.email,
      username: user.username,
      first_name: user.first_name,
      last_name: user.last_name,
      telephone: user.telephone,
      is_recruiter: true,
    });
    expect(createRecruiterPreference).toHaveBeenCalledWith(
      "user-123",
      recruiterPreferences,
    );
  });

  it("rejects invalid recruiter enum values before creating a user", async () => {
    const response = await request(app).post("/me/bootstrap").send({
      email: "recruiter@example.com",
      username: "recruiter",
      first_name: "Recruiter",
      last_name: "User",
      telephone: "555-555-5555",
      is_recruiter: true,
      recruiter_preferences: {
        ...recruiterPreferences,
        target_roles: ["INVALID_ROLE"],
      },
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "target_roles contains an invalid value",
    });
    expect(syncUserFromClerk).not.toHaveBeenCalled();
  });
});

describe("GET /me/hacker-profile", () => {
  it("must return the signed-in user's hacker profile", async () => {
    vi.mocked(getHackerProfileByUserId).mockResolvedValue({
      user_id: "user-123",
      school: "SFSU",
      grad_year: 2027,
      level_of_study: "Undergraduate",
      visibility: "PUBLIC",
      skills: ["REACT", "NODEJS"],
      roles: ["FULLSTACK"],
      regions: ["SAN_FRANCISCO"],
    } as never);

    const response = await request(app).get("/me/hacker-profile");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user_id: "user-123",
      school: "SFSU",
      grad_year: 2027,
      level_of_study: "Undergraduate",
      visibility: "PUBLIC",
      skills: ["REACT", "NODEJS"],
      roles: ["FULLSTACK"],
      region: "SAN_FRANCISCO",
    });
  });
});

describe("PUT /me/hacker-profile", () => {
  it("must create a hacker profile when the user does not have one yet", async () => {
    vi.mocked(getHackerProfileByUserId).mockResolvedValue(null);
    vi.mocked(createHackerProfile).mockResolvedValue({
      user_id: "user-123",
      school: "SFSU",
      grad_year: 2027,
      level_of_study: null,
      visibility: "RECRUITER_ONLY",
      skills: ["REACT"],
      roles: ["FRONTEND"],
      regions: ["SAN_JOSE"],
    } as never);

    const response = await request(app).put("/me/hacker-profile").send({
      school: "SFSU",
      grad_year: 2027,
      visibility: "RECRUITER_ONLY",
      skills: ["REACT"],
      roles: ["FRONTEND"],
      region: "SAN_JOSE",
      bio: "Frontend builder",
      github: "https://github.com/user",
      linkedin: "https://linkedin.com/in/user",
      location: "San Francisco, CA",
      portfolio: "https://user.dev",
      resume: "https://user.dev/resume.pdf",
    });

    expect(response.status).toBe(200);
    expect(createHackerProfile).toHaveBeenCalledWith("user-123", {
      school: "SFSU",
      grad_year: 2027,
      level_of_study: null,
      visibility: "RECRUITER_ONLY",
      skills: ["REACT"],
      roles: ["FRONTEND"],
      regions: ["SAN_JOSE"],
    });
    expect(updateUserProfileFields).toHaveBeenCalledWith("user-123", {
      bio: "Frontend builder",
      github: "https://github.com/user",
      linkedin: "https://linkedin.com/in/user",
      location: "San Francisco, CA",
      portfolio: "https://user.dev",
      resume: "https://user.dev/resume.pdf",
    });
  });

  it("must reject invalid enum values for hacker profile fields", async () => {
    const response = await request(app).put("/me/hacker-profile").send({
      school: "SFSU",
      grad_year: 2027,
      visibility: "VISIBLE",
      skills: ["REACT"],
      roles: ["FRONTEND"],
      region: "SAN_JOSE",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "visibility contains an invalid value",
    });
  });
});

describe("GET /me/portfolio/projects", () => {
  it("must return recruiter-facing portfolio project data for the signed-in hacker", async () => {
    vi.mocked(getHackerProfileByUserId).mockResolvedValue({
      hacker_id: "hacker-123",
    } as never);
    vi.mocked(listPortfolioProjectsByHackerId).mockResolvedValue([
      {
        project_id: "project-123",
        title: "Ignition",
        description: "Hackathon platform",
        contribution_type: "SOLO",
        visibility: "PUBLIC",
        tech_stack: ["NEXTJS"],
        contributors: [{ roles: ["FULLSTACK"] }],
        evaluations: [{ is_winner: true, average_score: "9.50" }],
        hackathon: {
          hackathon_id: "hackathon-123",
          name: "Launch Weekend",
          organization: {
            name: "Ignition Org",
          },
        },
        github_url: null,
        demo_url: null,
        presentation_url: null,
        submitted_at: "2026-05-01T00:00:00.000Z",
        created_at: "2026-05-01T00:00:00.000Z",
        updated_at: null,
      },
    ] as never);

    const response = await request(app).get("/me/portfolio/projects");

    expect(response.status).toBe(200);
    expect(response.body[0]).toMatchObject({
      project_id: "project-123",
      title: "Ignition",
      roles: ["FULLSTACK"],
      tech_stack: ["NEXTJS"],
      visibility: "PUBLIC",
      is_winner: true,
      average_score: 9.5,
    });
  });
});

describe("PATCH /me/portfolio/projects/:projectId", () => {
  it("must update editable portfolio fields for the signed-in hacker", async () => {
    vi.mocked(getHackerProfileByUserId).mockResolvedValue({
      hacker_id: "hacker-123",
    } as never);
    vi.mocked(updatePortfolioProjectForHacker).mockResolvedValue({
      project_id: "project-123",
      title: "Ignition",
      description: "Hackathon platform",
      contribution_type: "SOLO",
      visibility: "RECRUITER_ONLY",
      tech_stack: ["NEXTJS", "AWS_STACK"],
      contributors: [{ roles: ["FULLSTACK"] }],
      evaluations: [],
      hackathon: {
        hackathon_id: "hackathon-123",
        name: "Launch Weekend",
        organization: {
          name: "Ignition Org",
        },
      },
      github_url: null,
      demo_url: null,
      presentation_url: null,
      submitted_at: "2026-05-01T00:00:00.000Z",
      created_at: "2026-05-01T00:00:00.000Z",
      updated_at: null,
    } as never);

    const response = await request(app)
      .patch("/me/portfolio/projects/project-123")
      .send({
        visibility: "RECRUITER_ONLY",
        tech_stack: ["NEXTJS", "AWS_STACK"],
        roles: ["FULLSTACK"],
      });

    expect(response.status).toBe(200);
    expect(updatePortfolioProjectForHacker).toHaveBeenCalledWith(
      "hacker-123",
      "project-123",
      {
        visibility: "RECRUITER_ONLY",
        tech_stack: ["NEXTJS", "AWS_STACK"],
        roles: ["FULLSTACK"],
      },
    );
  });
});
