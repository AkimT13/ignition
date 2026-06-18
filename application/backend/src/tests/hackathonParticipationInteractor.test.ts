import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  firstTransactionClient,
  secondTransactionClient,
  prismaMock,
} = vi.hoisted(() => {
  const firstTx = {
    hackathon: {
      findUnique: vi.fn(),
    },
    hackerProfile: {
      findUnique: vi.fn(),
    },
    hackathonApplication: {
      findFirst: vi.fn(),
      deleteMany: vi.fn(),
    },
    team: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    teamMember: {
      update: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  const secondTx = {
    hackathon: {
      findUnique: vi.fn(),
    },
    hackerProfile: {
      findUnique: vi.fn(),
    },
    hackathonApplication: {
      count: vi.fn(),
      findFirst: vi.fn(),
    },
    team: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    project: {
      findUnique: vi.fn(),
    },
  };

  return {
    firstTransactionClient: firstTx,
    secondTransactionClient: secondTx,
    prismaMock: {
      $transaction: vi.fn(),
    },
  };
});

vi.mock("../db/prisma.js", () => ({
  default: prismaMock,
}));

import { leaveHackathonTeamForUser } from "../db/dbInteractors/hackathonParticipation.js";

beforeEach(() => {
  vi.clearAllMocks();

  const futureDate = new Date("2026-12-31T00:00:00.000Z");
  const joinedAt = new Date("2026-04-19T00:00:00.000Z");
  const appliedAt = new Date("2026-04-19T00:00:00.000Z");

  firstTransactionClient.hackathon.findUnique.mockResolvedValue({
    hackathon_id: "hackathon-123",
    organization_id: "org-123",
    participation_type: "TEAM",
    status: "OPEN",
    is_published: true,
    capacity: 100,
    end_date: futureDate,
  });

  firstTransactionClient.hackerProfile.findUnique.mockResolvedValue({
    hacker_id: "hacker-123",
    user_id: "user-123",
    school: "SFSU",
    grad_year: 2027,
    level_of_study: null,
    skills: [],
  });

  firstTransactionClient.hackathonApplication.findFirst.mockResolvedValue({
    hackathon_application_id: "solo-application-123",
    application_type: "SOLO",
    status: "ACCEPTED",
    answers: null,
    applied_at: appliedAt,
    updated_at: null,
  });

  firstTransactionClient.team.findFirst.mockResolvedValue({
    team_id: "team-123",
    hackathon_id: "hackathon-123",
    name: "Builders",
    team_code: "ABC123",
    capacity: 4,
    status: "ACCEPTING",
    team_lead: "hacker-123",
    created_by: "hacker-123",
    members: [
      {
        joined_at: joinedAt,
        hacker_id: "hacker-123",
        hacker: {
          hacker_id: "hacker-123",
          user_id: "user-123",
          user: {
            first_name: "Aneesh",
            last_name: "Patel",
            email: "aneesh@example.com",
          },
        },
      },
    ],
  });

  firstTransactionClient.teamMember.update.mockResolvedValue({
    team_id: "team-123",
    hacker_id: "hacker-123",
  });

  firstTransactionClient.team.findUnique.mockResolvedValue({
    team_id: "team-123",
    created_by: "hacker-123",
    team_lead: "hacker-123",
    capacity: 4,
    status: "ACCEPTING",
    members: [],
  });

  firstTransactionClient.hackathonApplication.deleteMany.mockResolvedValue({
    count: 1,
  });
  firstTransactionClient.teamMember.deleteMany.mockResolvedValue({ count: 1 });
  firstTransactionClient.team.delete.mockResolvedValue({
    team_id: "team-123",
  });

  secondTransactionClient.hackathon.findUnique.mockResolvedValue({
    hackathon_id: "hackathon-123",
    organization_id: "org-123",
    participation_type: "TEAM",
    status: "OPEN",
    is_published: true,
    capacity: 100,
    end_date: futureDate,
  });

  secondTransactionClient.hackerProfile.findUnique.mockResolvedValue({
    hacker_id: "hacker-123",
    user_id: "user-123",
    school: "SFSU",
    grad_year: 2027,
    level_of_study: null,
    skills: [],
  });

  secondTransactionClient.hackathonApplication.count.mockResolvedValue(1);
  secondTransactionClient.hackathonApplication.findFirst.mockResolvedValue({
    hackathon_application_id: "solo-application-123",
    application_type: "SOLO",
    status: "ACCEPTED",
    answers: null,
    applied_at: appliedAt,
    updated_at: null,
  });
  secondTransactionClient.team.findFirst.mockResolvedValue(null);
  secondTransactionClient.team.findMany.mockResolvedValue([]);
  secondTransactionClient.project.findUnique.mockResolvedValue(null);

  let transactionCallCount = 0;

  prismaMock.$transaction.mockImplementation(
    async (callback: (tx: unknown) => Promise<unknown>) => {
      transactionCallCount += 1;

      if (transactionCallCount === 1) {
        return callback(firstTransactionClient);
      }

      return callback(secondTransactionClient);
    },
  );
});

describe("leaveHackathonTeamForUser", () => {
  it("deletes the team application before deleting an empty team", async () => {
    const state = await leaveHackathonTeamForUser(
      "hackathon-123",
      "team-123",
      "user-123",
    );

    expect(firstTransactionClient.hackathonApplication.deleteMany).toHaveBeenCalledWith({
      where: {
        team_id: "team-123",
        application_type: "TEAM",
      },
    });
    expect(firstTransactionClient.teamMember.deleteMany).toHaveBeenCalledWith({
      where: {
        team_id: "team-123",
      },
    });
    expect(firstTransactionClient.team.delete).toHaveBeenCalledWith({
      where: {
        team_id: "team-123",
      },
    });
    expect(state.current_team).toBeNull();
    expect(state.is_registered).toBe(true);
  });
});
