import { Router, type Request, type Response } from "express";

import {
  ParticipationError,
  createHackathonTeamForUser,
  getHackathonParticipationState,
  joinHackathonTeamForUser,
  leaveHackathonTeamForUser,
  registerForHackathon,
  removeHackathonTeamMemberForUser,
  withdrawFromHackathon,
  type CreateHackathonTeamInput,
  type ParticipantProfileInput,
  type RegisterForHackathonInput,
} from "../db/dbInteractors/index.js";
import { requireAppUser, type AppUserRequest } from "../auth/appUser.js";
import { Skill } from "../generated/prisma/client.js";

const router = Router();

const SKILL_ALIASES = new Map<string, Skill>([
  ...Object.values(Skill).map((skill) => [skill, skill] as [string, Skill]),
  ["JS", Skill.JAVASCRIPT],
  ["TS", Skill.TYPESCRIPT],
  ["NODE", Skill.NODEJS],
  ["POSTGRESQL", Skill.POSTGRES],
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRequiredString(value: unknown, fieldName: string) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ParticipationError(400, `${fieldName} is required`);
  }

  return value.trim();
}

function parseOptionalString(value: unknown) {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmedValue = value.trim();
  return trimmedValue.length > 0 ? trimmedValue : undefined;
}

function parseRequiredInteger(
  value: unknown,
  fieldName: string,
  minimum: number,
) {
  const parsedValue =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseInt(value, 10)
        : Number.NaN;

  if (!Number.isInteger(parsedValue) || parsedValue < minimum) {
    throw new ParticipationError(
      400,
      `${fieldName} must be an integer greater than or equal to ${minimum}`,
    );
  }

  return parsedValue;
}

function normalizeSkill(value: string) {
  return value.trim().toUpperCase().replace(/\./g, "").replace(/[\s-]+/g, "_");
}

function parseSkills(value: unknown): Skill[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new ParticipationError(400, "profile.skills must be an array of strings");
  }

  const parsedSkills: Skill[] = [];

  for (const skill of value) {
    if (typeof skill !== "string") {
      throw new ParticipationError(400, "profile.skills must only contain strings");
    }

    const normalizedSkill = normalizeSkill(skill);
    const parsedSkill = SKILL_ALIASES.get(normalizedSkill);
    if (!parsedSkill) {
      throw new ParticipationError(400, "profile.skills contains an unsupported skill");
    }

    if (!parsedSkills.includes(parsedSkill)) {
      parsedSkills.push(parsedSkill);
    }
  }

  return parsedSkills;
}

function parseParticipantProfileInput(value: unknown): ParticipantProfileInput {
  if (!isRecord(value)) {
    throw new ParticipationError(400, "profile must be an object");
  }

  return {
    school: parseRequiredString(value["school"], "profile.school"),
    grad_year: parseRequiredInteger(value["grad_year"], "profile.grad_year", 1900),
    level_of_study: parseOptionalString(value["level_of_study"]) ?? null,
    skills: parseSkills(value["skills"]),
  };
}

function parseRegistrationInput(body: unknown): RegisterForHackathonInput {
  if (!isRecord(body)) {
    throw new ParticipationError(400, "Request body must be an object");
  }

  const rawAnswers = body["answers"];

  if (!isRecord(rawAnswers)) {
    throw new ParticipationError(400, "answers must be an object");
  }

  return {
    profile:
      body["profile"] === undefined
        ? undefined
        : parseParticipantProfileInput(body["profile"]),
    answers: {
      motivation: parseRequiredString(
        rawAnswers["motivation"],
        "answers.motivation",
      ),
      goals: parseRequiredString(rawAnswers["goals"], "answers.goals"),
      notes: parseOptionalString(rawAnswers["notes"]) ?? null,
    },
  };
}

function parseCreateTeamInput(body: unknown): CreateHackathonTeamInput {
  if (!isRecord(body)) {
    throw new ParticipationError(400, "Request body must be an object");
  }

  return {
    name: parseRequiredString(body["name"], "name"),
    capacity:
      body["capacity"] === undefined
        ? 4
        : parseRequiredInteger(body["capacity"], "capacity", 2),
  };
}

function handleRouteError(
  res: Response,
  error: unknown,
  fallbackMessage: string,
) {
  if (error instanceof ParticipationError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  res.status(500).json({ error: fallbackMessage });
}

router.get(
  "/hackathons/:id/participation",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { appUser } = req as AppUserRequest;
      const state = await getHackathonParticipationState(id!, appUser.user_id);
      res.json(state);
    } catch (error) {
      handleRouteError(
        res,
        error,
        "Failed to fetch hackathon participation state",
      );
    }
  },
);

router.post(
  "/hackathons/:id/participation",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { appUser } = req as AppUserRequest;
      const input = parseRegistrationInput(req.body);
      const state = await registerForHackathon(id!, appUser.user_id, input);
      res.status(201).json(state);
    } catch (error) {
      handleRouteError(res, error, "Failed to register for hackathon");
    }
  },
);

router.delete(
  "/hackathons/:id/participation",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { appUser } = req as AppUserRequest;
      const state = await withdrawFromHackathon(id!, appUser.user_id);
      res.json(state);
    } catch (error) {
      handleRouteError(res, error, "Failed to withdraw from hackathon");
    }
  },
);

router.post(
  "/hackathons/:id/teams",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { appUser } = req as AppUserRequest;
      const input = parseCreateTeamInput(req.body);
      const state = await createHackathonTeamForUser(id!, appUser.user_id, input);
      res.status(201).json(state);
    } catch (error) {
      handleRouteError(res, error, "Failed to create team");
    }
  },
);

router.post(
  "/hackathons/:id/teams/:teamId/join",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id, teamId } = req.params;
      const { appUser } = req as AppUserRequest;
      const state = await joinHackathonTeamForUser(
        id!,
        teamId!,
        appUser.user_id,
      );
      res.json(state);
    } catch (error) {
      handleRouteError(res, error, "Failed to join team");
    }
  },
);

router.post(
  "/hackathons/:id/teams/:teamId/leave",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id, teamId } = req.params;
      const { appUser } = req as AppUserRequest;
      const state = await leaveHackathonTeamForUser(
        id!,
        teamId!,
        appUser.user_id,
      );
      res.json(state);
    } catch (error) {
      handleRouteError(res, error, "Failed to leave team");
    }
  },
);

router.post(
  "/hackathons/:id/teams/:teamId/members/:memberHackerId/remove",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      const { id, teamId, memberHackerId } = req.params;
      const { appUser } = req as AppUserRequest;
      const state = await removeHackathonTeamMemberForUser(
        id!,
        teamId!,
        memberHackerId!,
        appUser.user_id,
      );
      res.json(state);
    } catch (error) {
      handleRouteError(res, error, "Failed to remove team member");
    }
  },
);

export default router;
