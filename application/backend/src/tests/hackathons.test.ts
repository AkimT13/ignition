import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import express from "express";
import {
  HackathonStatus,
  HackathonType,
  ParticipationType,
} from "../generated/prisma/client.js";

vi.mock("@clerk/express", () => ({
  requireAuth: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

vi.mock("../db/dbInteractors/index.js", () => ({
  listHackathons: vi.fn(),
  getHackathonById: vi.fn(),
  createHackathon: vi.fn(),
  updateHackathon: vi.fn(),
}));

import router from "../routes/hackathons.js";
import {
  createHackathon,
  getHackathonById,
  listHackathons,
  updateHackathon,
} from "../db/dbInteractors/index.js";

const app = express();
app.use(express.json());
app.use(router);

const mockHackathon = {
  hackathon_id: "hackathon-123",
  organization_id: "org-123",
  name: "Test Hackathon",
  description: "A test hackathon",
  theme: "AI",
  tracks: ["ML"],
  start_date: "2026-06-01T00:00:00.000Z",
  end_date: "2026-06-02T00:00:00.000Z",
  location: "San Francisco",
  type: HackathonType.HYBRID,
  rules: null,
  prizes: null,
  capacity: 100,
  status: HackathonStatus.OPEN,
  is_published: true,
  participation_type: ParticipationType.TEAM,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /hackathons", () => {
  it("returns all hackathons with no filters", async () => {
    vi.mocked(listHackathons).mockResolvedValue([mockHackathon] as any);

    const res = await request(app).get("/hackathons");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([mockHackathon]);
    expect(listHackathons).toHaveBeenCalledWith({
      organizationId: undefined,
      status: undefined,
      type: undefined,
      participationType: undefined,
      isPublished: undefined,
      startsAfter: undefined,
      startsBefore: undefined,
      limit: undefined,
    });
  });

  it("applies minimal filters", async () => {
    vi.mocked(listHackathons).mockResolvedValue([mockHackathon] as any);

    const res = await request(app).get(
      "/hackathons?organizationId=org-123&status=OPEN&type=HYBRID&participationType=TEAM&isPublished=true&startsAfter=2026-05-01&startsBefore=2026-12-31&limit=5",
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual([mockHackathon]);
    expect(listHackathons).toHaveBeenCalledWith({
      organizationId: "org-123",
      status: HackathonStatus.OPEN,
      type: HackathonType.HYBRID,
      participationType: ParticipationType.TEAM,
      isPublished: true,
      startsAfter: new Date("2026-05-01"),
      startsBefore: new Date("2026-12-31"),
      limit: 5,
    });
  });

  it("returns 400 for invalid status", async () => {
    const res = await request(app).get("/hackathons?status=BAD_STATUS");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid status filter" });
    expect(listHackathons).not.toHaveBeenCalled();
  });
});

describe("GET /hackathons/:id", () => {
  it("returns the requested hackathon", async () => {
    vi.mocked(getHackathonById).mockResolvedValue(mockHackathon as any);

    const res = await request(app).get("/hackathons/hackathon-123");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockHackathon);
    expect(getHackathonById).toHaveBeenCalledWith("hackathon-123");
  });
});

describe("POST /hackathons", () => {
  it("creates a hackathon using organizationId from the request body", async () => {
    vi.mocked(createHackathon).mockResolvedValue(mockHackathon as any);

    const res = await request(app).post("/hackathons").send({
      organizationId: "org-123",
      name: "Test Hackathon",
      type: HackathonType.HYBRID,
    });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(mockHackathon);
    expect(createHackathon).toHaveBeenCalledWith("org-123", {
      name: "Test Hackathon",
      type: HackathonType.HYBRID,
    });
  });
});

describe("PATCH /hackathons/:id", () => {
  it("updates a hackathon using hackathon enums and publish flag", async () => {
    vi.mocked(updateHackathon).mockResolvedValue(mockHackathon as any);

    const res = await request(app).patch("/hackathons/hackathon-123").send({
      name: "Updated Hackathon",
      status: HackathonStatus.LIVE,
      is_published: false,
    });

    expect(res.status).toBe(200);
    expect(res.body).toEqual(mockHackathon);
    expect(updateHackathon).toHaveBeenCalledWith(
      "hackathon-123",
      { name: "Updated Hackathon" },
      HackathonStatus.LIVE,
      false,
    );
  });
});
