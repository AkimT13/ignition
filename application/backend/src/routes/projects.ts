import { Router, type Request, type Response } from "express";
import { requireAuth } from "@clerk/express";
import {
  createProject,
  getProjectById,
  updateProject,
  deleteProjectById,
  createProjectEvaluation,
  getProjectEvaluationById,
  updateProjectEvaluation,
} from "../db/dbInteractors/projects.js";
import { ContributionType } from "../generated/prisma/client.js";

const router = Router({ mergeParams: true });


router.get("/:projectId", async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const project = await getProjectById(projectId);
    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }
    res.status(200).json(project);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch project" });
  }
});


router.post("/", requireAuth(), async (req: Request, res: Response) => {
  try {
    const { hackathonId } = req.params;
    const { contribution_type } = req.body;

    if (
      typeof contribution_type === "string" &&
      !Object.values(ContributionType).includes(
        contribution_type as ContributionType,
      )
    ) {
      res.status(400).json({ error: "Invalid contribution_type" });
      return;
    }

    const project = await createProject({
      ...req.body,
      hackathon_id: hackathonId,
    });
    res.status(201).json(project);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});


router.patch(
  "/:projectId",
  requireAuth(),
  async (req: Request, res: Response) => {
    try {
      const { projectId, hackathonId } = req.params;
      const { contribution_type } = req.body;

      if (
        typeof contribution_type === "string" &&
        !Object.values(ContributionType).includes(
          contribution_type as ContributionType,
        )
      ) {
        res.status(400).json({ error: "Invalid contribution_type" });
        return;
      }

      const project = await updateProject(projectId, {
        ...req.body,
        hackathon_id: hackathonId,
      });
      res.status(200).json(project);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  },
);


router.delete(
  "/:projectId",
  requireAuth(),
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      await deleteProjectById(projectId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete project" });
    }
  },
);

// POST /hackathons/:hackathonId/projects/:projectId/evaluations
router.post(
  "/:projectId/evaluations",
  requireAuth(),
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const evaluation = await createProjectEvaluation({
        ...req.body,
        project_id: projectId,
      });
      res.status(201).json(evaluation);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  },
);

// GET /hackathons/:hackathonId/projects/:projectId/evaluations
router.get(
  "/:projectId/evaluations",
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const evaluations = await getProjectEvaluationById(projectId);
      res.status(200).json(evaluations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch evaluations" });
    }
  },
);

// PATCH /hackathons/:hackathonId/projects/:projectId/evaluations
router.patch(
  "/:projectId/evaluations",
  requireAuth(),
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const { judge_id } = req.body;

      if (!judge_id) {
        res.status(400).json({ error: "judge_id is required" });
        return;
      }

      const evaluation = await updateProjectEvaluation(
        projectId,
        judge_id,
        req.body,
      );
      res.status(200).json(evaluation);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  },
);

export default router;