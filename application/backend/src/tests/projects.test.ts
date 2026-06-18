import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import express from "express";
import { ContributionType } from "../generated/prisma/client.js";

vi.mock("@clerk/express", () => ({
  requireAuth: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

vi.mock("../db/dbInteractors/projects.js", () => ({
  createProject: vi.fn(),
  getProjectById: vi.fn(),
  updateProject: vi.fn(),
  deleteProjectById: vi.fn(),
  createProjectEvaluation: vi.fn(),
  getProjectEvaluationById: vi.fn(),
  updateProjectEvaluation: vi.fn(),
}));

import projectRouter from "../routes/projects.js";
import {
  createProject,
  getProjectById,
  updateProject,
  deleteProjectById,
  createProjectEvaluation,
  getProjectEvaluationById,
  updateProjectEvaluation,
} from "../db/dbInteractors/projects.js";


const app = express();
app.use(express.json());
app.use("/hackathons/:hackathonId/projects", projectRouter);

const mockProject = {
  project_id: "project-123",
  hackathon_id: "hackathon-123",
  application_id: "app-123",
  team_id: null,
  hacker_id: "hacker-123",
  contribution_type: ContributionType.SOLO,
  contribution_breakdown: null,
  title: "Test Project",
  description: "A test project",
  github_url: "https://github.com/test/repo",
  demo_url: null,
  presentation_url: null,
  submitted_at: "2026-01-01T00:00:00.000Z",
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: null,
};

const mockEvaluation = {
  project_evaluation_id: "eval-123",
  project_id: "project-123",
  judge_id: "user-123",
  score: 85,
  feedback: "Great project",
  is_winner: false,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /hackathons/:hackathonId/projects/:projectId", () => {
  it("returns the requested project", async () => {
    vi.mocked(getProjectById).mockResolvedValue(mockProject as any);

    const res = await request(app).get(
      "/hackathons/hackathon-123/projects/project-123",
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockProject);
    expect(getProjectById).toHaveBeenCalledWith("project-123");
  });

  it("returns 404 when project does not exist", async () => {
    vi.mocked(getProjectById).mockResolvedValue(null as any);

    const res = await request(app).get(
      "/hackathons/hackathon-123/projects/nonexistent",
    );

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Project not found" });
    expect(getProjectById).toHaveBeenCalledWith("nonexistent");
  });
});

describe("POST /hackathons/:hackathonId/projects", () => {
  it("creates a SOLO project with hackathon_id injected from URL", async () => {
    vi.mocked(createProject).mockResolvedValue(mockProject as any);

    const res = await request(app)
      .post("/hackathons/hackathon-123/projects")
      .send({
        application_id: "app-123",
        hacker_id: "hacker-123",
        contribution_type: ContributionType.SOLO,
        title: "Test Project",
        description: "A test project",
        github_url: "https://github.com/test/repo",
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(mockProject);
    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        hackathon_id: "hackathon-123", 
        hacker_id: "hacker-123",
        contribution_type: ContributionType.SOLO,
      }),
    );
  });

  it("returns 400 for invalid contribution_type", async () => {
    const res = await request(app)
      .post("/hackathons/hackathon-123/projects")
      .send({
        contribution_type: "INVALID",
        title: "Test Project",
      });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid contribution_type" });
    expect(createProject).not.toHaveBeenCalled();
  });

  it("URL hackathon_id overwrites any hackathon_id in body", async () => {
    vi.mocked(createProject).mockResolvedValue(mockProject as any);

    await request(app)
      .post("/hackathons/hackathon-123/projects")
      .send({
        hackathon_id: "attacker-999", 
        contribution_type: ContributionType.SOLO,
        title: "Test Project",
        description: "A test project",
      });

    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({ hackathon_id: "hackathon-123" }),
    );
  });
});

describe("PATCH /hackathons/:hackathonId/projects/:projectId", () => {
  it("updates a project", async () => {
    vi.mocked(updateProject).mockResolvedValue(mockProject as any);

    const res = await request(app)
      .patch("/hackathons/hackathon-123/projects/project-123")
      .send({
        title: "Updated Title",
        contribution_type: ContributionType.SOLO,
        hacker_id: "hacker-123",
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockProject);
    expect(updateProject).toHaveBeenCalledWith(
      "project-123",
      expect.objectContaining({
        hackathon_id: "hackathon-123",
        title: "Updated Title",
      }),
    );
  });

  it("returns 400 for invalid contribution_type", async () => {
    const res = await request(app)
      .patch("/hackathons/hackathon-123/projects/project-123")
      .send({ contribution_type: "INVALID" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid contribution_type" });
    expect(updateProject).not.toHaveBeenCalled();
  });
});

describe("DELETE /hackathons/:hackathonId/projects/:projectId", () => {
  it("deletes a project and returns 204", async () => {
    vi.mocked(deleteProjectById).mockResolvedValue(mockProject as any);

    const res = await request(app).delete(
      "/hackathons/hackathon-123/projects/project-123",
    );

    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
    expect(deleteProjectById).toHaveBeenCalledWith("project-123");
  });
});

describe("POST /hackathons/:hackathonId/projects/:projectId/evaluations", () => {
  it("creates an evaluation with project_id injected from URL", async () => {
    vi.mocked(createProjectEvaluation).mockResolvedValue(mockEvaluation as any);

    const res = await request(app)
      .post("/hackathons/hackathon-123/projects/project-123/evaluations")
      .send({
        judge_id: "user-123",
        score: 85,
        feedback: "Great project",
      });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(mockEvaluation);
    expect(createProjectEvaluation).toHaveBeenCalledWith(
      expect.objectContaining({
        project_id: "project-123",
        judge_id: "user-123",
        score: 85,
      }),
    );
  });
});

describe("GET /hackathons/:hackathonId/projects/:projectId/evaluations", () => {
  it("returns all evaluations for a project", async () => {
    vi.mocked(getProjectEvaluationById).mockResolvedValue([mockEvaluation] as any);

    const res = await request(app).get(
      "/hackathons/hackathon-123/projects/project-123/evaluations",
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual([mockEvaluation]);
    expect(getProjectEvaluationById).toHaveBeenCalledWith("project-123");
  });
});

describe("PATCH /hackathons/:hackathonId/projects/:projectId/evaluations", () => {
  it("updates an evaluation by project and judge", async () => {
    vi.mocked(updateProjectEvaluation).mockResolvedValue(mockEvaluation as any);

    const res = await request(app)
      .patch("/hackathons/hackathon-123/projects/project-123/evaluations")
      .send({
        judge_id: "user-123",
        score: 90,
        feedback: "Excellent project",
        is_winner: true,
      });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockEvaluation);
    expect(updateProjectEvaluation).toHaveBeenCalledWith(
      "project-123",
      "user-123",
      expect.objectContaining({ score: 90, is_winner: true }),
    );
  });

  it("returns 400 when judge_id is missing", async () => {
    const res = await request(app)
      .patch("/hackathons/hackathon-123/projects/project-123/evaluations")
      .send({ score: 90 });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "judge_id is required" });
    expect(updateProjectEvaluation).not.toHaveBeenCalled();
  });
});