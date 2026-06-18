import { beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";

const { MockParticipationError } = vi.hoisted(() => {
  class HoistedMockParticipationError extends Error {
    readonly statusCode: number;

    constructor(statusCode: number, message: string) {
      super(message);
      this.statusCode = statusCode;
    }
  }

  return {
    MockParticipationError: HoistedMockParticipationError,
  };
});

vi.mock("@clerk/express", () => ({
  requireAuth: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

vi.mock("../auth/appUser.js", () => ({
  requireAppUser: () => [
    (req: { appUser?: { user_id: string } }, _res: unknown, next: () => void) => {
      req.appUser = { user_id: "user-123" };
      next();
    },
  ],
}));

vi.mock("../db/dbInteractors/index.js", () => ({
  ParticipationError: MockParticipationError,
  getHackathonParticipationState: vi.fn(),
  registerForHackathon: vi.fn(),
  withdrawFromHackathon: vi.fn(),
  createHackathonTeamForUser: vi.fn(),
  joinHackathonTeamForUser: vi.fn(),
  leaveHackathonTeamForUser: vi.fn(),
  removeHackathonTeamMemberForUser: vi.fn(),
}));

import router from "../routes/hackathonParticipation.js";
import {
  ParticipationError,
  createHackathonTeamForUser,
  getHackathonParticipationState,
  joinHackathonTeamForUser,
  leaveHackathonTeamForUser,
  registerForHackathon,
  removeHackathonTeamMemberForUser,
  withdrawFromHackathon,
} from "../db/dbInteractors/index.js";

const app = express();
app.use(express.json());
app.use(router);

const mockParticipationState = {
  requires_profile: false,
  is_registered: true,
  can_register: false,
  can_withdraw: true,
  can_create_team: true,
  eligibility_message: null,
  registration: {
    hackathon_application_id: "application-123",
    application_type: "SOLO",
    status: "ACCEPTED",
    answers: {
      motivation: "Build something great",
      goals: "Meet collaborators",
      notes: null,
    },
    applied_at: "2026-04-19T00:00:00.000Z",
    updated_at: null,
  },
  current_team: null,
  available_teams: [],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /hackathons/:id/participation", () => {
  it("returns the participation state for the signed-in user", async () => {
    vi.mocked(getHackathonParticipationState).mockResolvedValue(
      mockParticipationState as never,
    );

    const response = await request(app).get("/hackathons/hackathon-123/participation");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(mockParticipationState);
    expect(getHackathonParticipationState).toHaveBeenCalledWith(
      "hackathon-123",
      "user-123",
    );
  });
});

describe("POST /hackathons/:id/participation", () => {
  it("registers the current user with profile answers", async () => {
    vi.mocked(registerForHackathon).mockResolvedValue(mockParticipationState as never);

    const response = await request(app)
      .post("/hackathons/hackathon-123/participation")
      .send({
        profile: {
          school: "San Francisco State University",
          grad_year: 2027,
          level_of_study: "Undergraduate",
          skills: ["REACT", "TYPESCRIPT"],
        },
        answers: {
          motivation: "I want to build with a team",
          goals: "Ship a polished project",
          notes: "Looking for product-minded teammates",
        },
      });

    expect(response.status).toBe(201);
    expect(registerForHackathon).toHaveBeenCalledWith(
      "hackathon-123",
      "user-123",
      {
        profile: {
          school: "San Francisco State University",
          grad_year: 2027,
          level_of_study: "Undergraduate",
          skills: ["REACT", "TYPESCRIPT"],
        },
        answers: {
          motivation: "I want to build with a team",
          goals: "Ship a polished project",
          notes: "Looking for product-minded teammates",
        },
      },
    );
  });

  it("returns 400 when required answers are missing", async () => {
    const response = await request(app)
      .post("/hackathons/hackathon-123/participation")
      .send({
        answers: {
          motivation: "",
          goals: "Ship a polished project",
        },
      });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: "answers.motivation is required" });
    expect(registerForHackathon).not.toHaveBeenCalled();
  });
});

describe("DELETE /hackathons/:id/participation", () => {
  it("withdraws the current user from a hackathon", async () => {
    vi.mocked(withdrawFromHackathon).mockResolvedValue(mockParticipationState as never);

    const response = await request(app).delete("/hackathons/hackathon-123/participation");

    expect(response.status).toBe(200);
    expect(withdrawFromHackathon).toHaveBeenCalledWith(
      "hackathon-123",
      "user-123",
    );
  });
});

describe("POST /hackathons/:id/teams", () => {
  it("creates a team for the current user", async () => {
    vi.mocked(createHackathonTeamForUser).mockResolvedValue(
      mockParticipationState as never,
    );

    const response = await request(app)
      .post("/hackathons/hackathon-123/teams")
      .send({
        name: "Builder Guild",
        capacity: 5,
      });

    expect(response.status).toBe(201);
    expect(createHackathonTeamForUser).toHaveBeenCalledWith(
      "hackathon-123",
      "user-123",
      {
        name: "Builder Guild",
        capacity: 5,
      },
    );
  });
});

describe("POST /hackathons/:id/teams/:teamId/join", () => {
  it("joins the selected team", async () => {
    vi.mocked(joinHackathonTeamForUser).mockResolvedValue(
      mockParticipationState as never,
    );

    const response = await request(app).post(
      "/hackathons/hackathon-123/teams/team-789/join",
    );

    expect(response.status).toBe(200);
    expect(joinHackathonTeamForUser).toHaveBeenCalledWith(
      "hackathon-123",
      "team-789",
      "user-123",
    );
  });
});

describe("POST /hackathons/:id/teams/:teamId/leave", () => {
  it("leaves the selected team", async () => {
    vi.mocked(leaveHackathonTeamForUser).mockResolvedValue(
      mockParticipationState as never,
    );

    const response = await request(app).post(
      "/hackathons/hackathon-123/teams/team-789/leave",
    );

    expect(response.status).toBe(200);
    expect(leaveHackathonTeamForUser).toHaveBeenCalledWith(
      "hackathon-123",
      "team-789",
      "user-123",
    );
  });
});

describe("POST /hackathons/:id/teams/:teamId/members/:memberHackerId/remove", () => {
  it("removes a team member", async () => {
    vi.mocked(removeHackathonTeamMemberForUser).mockResolvedValue(
      mockParticipationState as never,
    );

    const response = await request(app).post(
      "/hackathons/hackathon-123/teams/team-789/members/hacker-456/remove",
    );

    expect(response.status).toBe(200);
    expect(removeHackathonTeamMemberForUser).toHaveBeenCalledWith(
      "hackathon-123",
      "team-789",
      "hacker-456",
      "user-123",
    );
  });

  it("returns the ParticipationError status code when removal is not allowed", async () => {
    vi.mocked(removeHackathonTeamMemberForUser).mockRejectedValue(
      new ParticipationError(403, "Only the team lead can remove members"),
    );

    const response = await request(app).post(
      "/hackathons/hackathon-123/teams/team-789/members/hacker-456/remove",
    );

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: "Only the team lead can remove members",
    });
  });
});
