import { Router, type Request, type Response } from "express";
import { requireAuth } from "@clerk/express";
import { requireAppUser, type AppUserRequest } from "../auth/appUser.js";
import {
  listHackathons,
  getHackathonById,
  createHackathon,
  updateHackathon,
  listProjectSubmissionsByHackathonId,
  getProjectSubmissionById,
  upsertProjectEvaluationForJudge,
  listEligibleWinnerProjectsByHackathonId,
  listWinningProjectsByHackathonId,
  replaceHackathonWinners,
  getOrganizationRoleForUser,
  listHackathonParticipants,
  ParticipationError,
} from "../db/dbInteractors/index.js";
import {
  HackathonStatus,
  HackathonType,
  OrganizationMemberRole,
  ParticipationType,
} from "../generated/prisma/client.js";

const router = Router();

async function requireHackathonRole(
  hackathonId: string,
  userId: string,
  allowedRoles: Array<"OWNER" | OrganizationMemberRole>,
) {
  const hackathon = await getHackathonById(hackathonId);

  if (!hackathon) {
    return { ok: false as const, status: 404, error: "Hackathon not found" };
  }

  const role = await getOrganizationRoleForUser(
    hackathon.organization_id,
    userId,
  );

  if (!role || !allowedRoles.includes(role)) {
    return { ok: false as const, status: 403, error: "Forbidden" };
  }

  return { ok: true as const, hackathon, role };
}

router.get("/hackathons", async (req: Request, res: Response) => {
  try {
    const {
      organizationId,
      status,
      type,
      participationType,
      isPublished,
      startsAfter,
      startsBefore,
      limit,
    } = req.query;

    // Validate Filters
    if (
      typeof status === "string" &&
      !Object.values(HackathonStatus).includes(status as HackathonStatus)
    ) {
      res.status(400).json({ error: "Invalid status filter" });
      return;
    }

    if (
      typeof type === "string" &&
      !Object.values(HackathonType).includes(type as HackathonType)
    ) {
      res.status(400).json({ error: "Invalid type filter" });
      return;
    }

    if (
      typeof participationType === "string" &&
      !Object.values(ParticipationType).includes(
        participationType as ParticipationType,
      )
    ) {
      res.status(400).json({ error: "Invalid participationType filter" });
      return;
    }

    if (
      typeof isPublished === "string" &&
      !["true", "false"].includes(isPublished.toLowerCase())
    ) {
      res.status(400).json({ error: "Invalid isPublished filter" });
      return;
    }

    const parsedStartsAfter =
      typeof startsAfter === "string" &&
      !Number.isNaN(new Date(startsAfter).valueOf())
        ? new Date(startsAfter)
        : undefined;

    if (typeof startsAfter === "string" && !parsedStartsAfter) {
      res.status(400).json({ error: "Invalid startsAfter filter" });
      return;
    }

    const parsedStartsBefore =
      typeof startsBefore === "string" &&
      !Number.isNaN(new Date(startsBefore).valueOf())
        ? new Date(startsBefore)
        : undefined;

    if (typeof startsBefore === "string" && !parsedStartsBefore) {
      res.status(400).json({ error: "Invalid startsBefore filter" });
      return;
    }

    const parsedLimit =
      typeof limit === "string" && Number.isInteger(Number.parseInt(limit, 10))
        ? Number.parseInt(limit, 10)
        : undefined;

    if (
      typeof limit === "string" &&
      (parsedLimit === undefined || parsedLimit < 0)
    ) {
      res.status(400).json({ error: "Invalid limit filter" });
      return;
    }

    const hackathons = await listHackathons({
      organizationId:
        typeof organizationId === "string" ? organizationId : undefined,
      status:
        typeof status === "string" ? (status as HackathonStatus) : undefined,
      type: typeof type === "string" ? (type as HackathonType) : undefined,
      participationType:
        typeof participationType === "string"
          ? (participationType as ParticipationType)
          : undefined,
      isPublished:
        typeof isPublished === "string"
          ? isPublished.toLowerCase() === "true"
          : undefined,
      startsAfter: parsedStartsAfter,
      startsBefore: parsedStartsBefore,
      limit: parsedLimit,
    });

    res.json(hackathons);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch hackathons" });
  }
});

router.get("/hackathons/:id", async (_req: Request, res: Response) => {
  try {
    const { id } = _req.params;
    const hackathon = await getHackathonById(id);

    if (!hackathon) {
      return res.status(404).json({
        message: "Hackathon not found",
      });
    }
    return res.status(200).json(hackathon);
  } catch (error) {
    return res.status(500).json({
      message: "Error fetching hackathon:",
      error,
    });
  }
});

router.get(
  "/hackathons/:id/submissions",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { appUser } = req as AppUserRequest;
      const access = await requireHackathonRole(id, appUser.user_id, [
        "OWNER",
        OrganizationMemberRole.ADMIN,
        OrganizationMemberRole.JUDGE,
      ]);

      if (!access.ok) {
        res.status(access.status).json({ error: access.error });
        return;
      }

      const submissions = await listProjectSubmissionsByHackathonId(id);
      res.json(submissions);
    } catch {
      res.status(500).json({ error: "Failed to fetch submissions" });
    }
  },
);

router.get(
  "/hackathons/:id/submissions/:submissionId",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id, submissionId } = req.params;
      const { appUser } = req as AppUserRequest;
      const access = await requireHackathonRole(id, appUser.user_id, [
        "OWNER",
        OrganizationMemberRole.ADMIN,
        OrganizationMemberRole.JUDGE,
      ]);

      if (!access.ok) {
        res.status(access.status).json({ error: access.error });
        return;
      }

      const submission = await getProjectSubmissionById(submissionId);

      if (!submission || submission.hackathon_id !== id) {
        res.status(404).json({ error: "Submission not found" });
        return;
      }

      res.json(submission);
    } catch {
      res.status(500).json({ error: "Failed to fetch submission" });
    }
  },
);

router.put(
  "/hackathons/:id/submissions/:submissionId/score",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id, submissionId } = req.params;
      const { score, feedback } = req.body;
      const { appUser } = req as AppUserRequest;
      const access = await requireHackathonRole(id, appUser.user_id, [
        "OWNER",
        OrganizationMemberRole.ADMIN,
        OrganizationMemberRole.JUDGE,
      ]);

      if (!access.ok) {
        res.status(access.status).json({ error: access.error });
        return;
      }

      if (typeof score !== "number" || Number.isNaN(score)) {
        res.status(400).json({ error: "score must be a valid number" });
        return;
      }

      if (feedback !== undefined && feedback !== null && typeof feedback !== "string") {
        res.status(400).json({ error: "feedback must be a string" });
        return;
      }

      const submission = await getProjectSubmissionById(submissionId);
      if (!submission || submission.hackathon_id !== id) {
        res.status(404).json({ error: "Submission not found" });
        return;
      }

      const evaluation = await upsertProjectEvaluationForJudge(
        submissionId,
        appUser.user_id,
        {
          score,
          feedback,
        },
      );

      res.json(evaluation);
    } catch {
      res.status(500).json({ error: "Failed to save score" });
    }
  },
);

router.get(
  "/hackathons/:id/participants",
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const participants = await listHackathonParticipants(id);
      res.json(participants);
    } catch (error) {
      if (error instanceof ParticipationError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: "Failed to fetch participants" });
    }
  },
);

router.get("/hackathons/:id/winners", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const hackathon = await getHackathonById(id);

    if (!hackathon) {
      res.status(404).json({ error: "Hackathon not found" });
      return;
    }

    const winners = await listWinningProjectsByHackathonId(id);
    res.json(winners);
  } catch {
    res.status(500).json({ error: "Failed to fetch winners" });
  }
});

router.get(
  "/hackathons/:id/winner-candidates",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { appUser } = req as AppUserRequest;
      const access = await requireHackathonRole(id, appUser.user_id, [
        "OWNER",
        OrganizationMemberRole.ADMIN,
      ]);

      if (!access.ok) {
        res.status(access.status).json({ error: access.error });
        return;
      }

      const candidates = await listEligibleWinnerProjectsByHackathonId(id);
      res.json(candidates);
    } catch {
      res.status(500).json({ error: "Failed to fetch winner candidates" });
    }
  },
);

router.put(
  "/hackathons/:id/winners",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { projectIds } = req.body;
      const { appUser } = req as AppUserRequest;
      const access = await requireHackathonRole(id, appUser.user_id, [
        "OWNER",
        OrganizationMemberRole.ADMIN,
      ]);

      if (!access.ok) {
        res.status(access.status).json({ error: access.error });
        return;
      }

      if (!Array.isArray(projectIds) || projectIds.some((projectId) => typeof projectId !== "string")) {
        res.status(400).json({ error: "projectIds must be an array of submission IDs" });
        return;
      }

      const winners = await replaceHackathonWinners(id, projectIds);
      res.json(winners);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update winners";
      res.status(500).json({ error: message });
    }
  },
);

router.post(
  "/hackathons",
  requireAuth(),
  async (req: Request, res: Response) => {
    try {
      const { organizationId, ...hackathonData } = req.body;
      if (!organizationId) {
        res.status(400).json({ error: "organizationId is required" });
        return;
      }
      const hackathon = await createHackathon(organizationId, hackathonData);
      res.status(201).json(hackathon);
    } catch (error) {
      res.status(500).json({ error: "Failed to create hackathon" });
    }
  },
);

router.patch(
  "/hackathons/:id",
  requireAuth(),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status, is_published, ...hackathonData } = req.body;
      const hackathon = await updateHackathon(
        id,
        hackathonData,
        status || HackathonStatus.OPEN,
        typeof is_published === "boolean" ? is_published : true,
      );
      res.json(hackathon);
    } catch (error) {
      res.status(500).json({ error: "Failed to update hackathon" });
    }
  },
);

export default router;
