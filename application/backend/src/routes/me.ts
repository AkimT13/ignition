import { Router, type Request, type Response } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import {
  createHackerProfile,
  getHackerProfileByUserId,
  getUserByClerkId,
  syncUserFromClerk,
  getOrganizationsByOwner,
  getOrganizationsByMember,
  listMyHackathonParticipations,
  createRecruiterPreference,
  getRecruiterPreferenceByUserId,
  updateRecruiterPreference,
  listPortfolioProjectsByHackerId,
  updateHackerProfile,
  updateUserProfileFields,
  updatePortfolioProjectForHacker,
  type HackerProfileInput,
  type UpdateUserProfileInput,
  type UpdatePortfolioProjectInput,
} from "../db/dbInteractors/index.js";
import { requireAppUser, type AppUserRequest } from "../auth/appUser.js";
import {
  HackerRole,
  Region,
  Skill,
  TechStack,
  Visibility,
} from "../generated/prisma/client.js";

/**
 * The /me routes centralize account-scoped reads and writes so frontend pages
 * can manage the signed-in user's profile and portfolio without user-id routing.
 */
const router = Router();

type RecruiterPreferencePayload = {
  target_skills: Skill[];
  target_tech_stack: TechStack[];
  target_roles: HackerRole[];
  target_locations: Region[];
  remote_ok: boolean;
  grad_year_min: number | null;
  grad_year_max: number | null;
  prioritize_winners: boolean;
  min_average_score: number | null;
};

type ParseResult =
  | { ok: true; value: RecruiterPreferencePayload }
  | { ok: false; error: string };

interface UpsertHackerProfileBody {
  bio?: unknown;
  grad_year?: unknown;
  github?: unknown;
  level_of_study?: unknown;
  linkedin?: unknown;
  location?: unknown;
  portfolio?: unknown;
  region?: unknown;
  resume?: unknown;
  roles?: unknown;
  school?: unknown;
  skills?: unknown;
  visibility?: unknown;
}

interface UpsertHackerProfilePayload {
  hackerProfile: HackerProfileInput;
  userProfile: UpdateUserProfileInput;
}

interface UpdatePortfolioProjectBody {
  roles?: unknown;
  tech_stack?: unknown;
  visibility?: unknown;
}

interface MeHackerProfileResponse {
  grad_year: number;
  level_of_study: string | null;
  region: Region | null;
  roles: HackerRole[];
  school: string;
  skills: Skill[];
  user_id: string;
  visibility: Visibility;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRecruiterEnumArray<T extends string>(
  value: unknown,
  field: string,
  enumValues: Record<string, T>,
): { ok: true; value: T[] } | { ok: false; error: string } {
  if (value === undefined) {
    return { ok: true, value: [] };
  }

  if (!Array.isArray(value)) {
    return { ok: false, error: `${field} must be an array` };
  }

  const allowedValues = new Set(Object.values(enumValues));
  const parsed: T[] = [];
  for (const entry of value) {
    if (typeof entry !== "string" || !allowedValues.has(entry as T)) {
      return { ok: false, error: `${field} contains an invalid value` };
    }
    parsed.push(entry as T);
  }

  return { ok: true, value: parsed };
}

function parseOptionalInteger(
  value: unknown,
  field: string,
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (value === undefined || value === null || value === "") {
    return { ok: true, value: null };
  }

  if (typeof value !== "number" || !Number.isInteger(value)) {
    return { ok: false, error: `${field} must be a whole number` };
  }

  return { ok: true, value };
}

function parseOptionalScore(
  value: unknown,
): { ok: true; value: number | null } | { ok: false; error: string } {
  if (value === undefined || value === null || value === "") {
    return { ok: true, value: null };
  }

  if (
    typeof value !== "number" ||
    Number.isNaN(value) ||
    value < 0 ||
    value > 10
  ) {
    return { ok: false, error: "min_average_score must be between 0 and 10" };
  }

  return { ok: true, value };
}

function parseOptionalBoolean(
  value: unknown,
  field: string,
): { ok: true; value: boolean } | { ok: false; error: string } {
  if (value === undefined) {
    return { ok: true, value: false };
  }

  if (typeof value !== "boolean") {
    return { ok: false, error: `${field} must be true or false` };
  }

  return { ok: true, value };
}

function parseRecruiterPreferences(value: unknown): ParseResult {
  if (!isRecord(value)) {
    return { ok: false, error: "recruiter_preferences is required" };
  }

  const skills = parseRecruiterEnumArray(
    value["target_skills"],
    "target_skills",
    Skill,
  );
  if (!skills.ok) return skills;

  const techStack = parseRecruiterEnumArray(
    value["target_tech_stack"],
    "target_tech_stack",
    TechStack,
  );
  if (!techStack.ok) return techStack;

  const roles = parseRecruiterEnumArray(
    value["target_roles"],
    "target_roles",
    HackerRole,
  );
  if (!roles.ok) return roles;

  const locations = parseRecruiterEnumArray(
    value["target_locations"],
    "target_locations",
    Region,
  );
  if (!locations.ok) return locations;

  const remoteOk = parseOptionalBoolean(value["remote_ok"], "remote_ok");
  if (!remoteOk.ok) return remoteOk;

  const gradYearMin = parseOptionalInteger(value["grad_year_min"], "grad_year_min");
  if (!gradYearMin.ok) return gradYearMin;

  const gradYearMax = parseOptionalInteger(value["grad_year_max"], "grad_year_max");
  if (!gradYearMax.ok) return gradYearMax;

  if (
    gradYearMin.value !== null &&
    gradYearMax.value !== null &&
    gradYearMin.value > gradYearMax.value
  ) {
    return { ok: false, error: "grad_year_min cannot be greater than grad_year_max" };
  }

  const prioritizeWinners = parseOptionalBoolean(
    value["prioritize_winners"],
    "prioritize_winners",
  );
  if (!prioritizeWinners.ok) return prioritizeWinners;

  const minAverageScore = parseOptionalScore(value["min_average_score"]);
  if (!minAverageScore.ok) return minAverageScore;

  return {
    ok: true,
    value: {
      target_skills: skills.value,
      target_tech_stack: techStack.value,
      target_roles: roles.value,
      target_locations: locations.value,
      remote_ok: remoteOk.value,
      grad_year_min: gradYearMin.value,
      grad_year_max: gradYearMax.value,
      prioritize_winners: prioritizeWinners.value,
      min_average_score: minAverageScore.value,
    },
  };
}

function parseRequiredString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${fieldName} is required`);
  }

  return value.trim();
}

function parseOptionalString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmedValue = value.trim();
  return trimmedValue === "" ? null : trimmedValue;
}

function parseOptionalProfileString(value: unknown): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  return parseOptionalString(value);
}

function parseRequiredInteger(value: unknown, fieldName: string): number {
  const parsedValue =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseInt(value, 10)
        : Number.NaN;

  if (!Number.isInteger(parsedValue)) {
    throw new Error(`${fieldName} must be a valid integer`);
  }

  return parsedValue;
}

function parseRequiredEnumArray<T extends string>(
  value: unknown,
  enumValues: Record<string, T>,
  fieldName: string,
): T[] {
  if (!Array.isArray(value)) {
    throw new Error(`${fieldName} must be an array`);
  }

  const validValues = new Set(Object.values(enumValues));
  const parsedValues = value.map((entry) => {
    if (typeof entry !== "string" || !validValues.has(entry as T)) {
      throw new Error(`${fieldName} contains an invalid value`);
    }

    return entry as T;
  });

  return [...new Set(parsedValues)];
}

function parseOptionalEnum<T extends string>(
  value: unknown,
  enumValues: Record<string, T>,
  fieldName: string,
): T | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (
    typeof value !== "string" ||
    !Object.values(enumValues).includes(value as T)
  ) {
    throw new Error(`${fieldName} contains an invalid value`);
  }

  return value as T;
}

function parseUpsertHackerProfileBody(
  body: unknown,
): UpsertHackerProfilePayload {
  if (!isRecord(body)) {
    throw new Error("Request body must be an object");
  }

  const requestBody = body as UpsertHackerProfileBody;
  const region = parseOptionalEnum(requestBody.region, Region, "region");

  return {
    hackerProfile: {
      grad_year: parseRequiredInteger(requestBody.grad_year, "grad_year"),
      level_of_study: parseOptionalString(requestBody.level_of_study),
      regions: region ? [region] : [],
      roles: parseRequiredEnumArray(requestBody.roles, HackerRole, "roles"),
      school: parseRequiredString(requestBody.school, "school"),
      skills: parseRequiredEnumArray(requestBody.skills, Skill, "skills"),
      visibility:
        parseOptionalEnum(requestBody.visibility, Visibility, "visibility") ??
        Visibility.PRIVATE,
    },
    userProfile: {
      bio: parseOptionalProfileString(requestBody.bio),
      github: parseOptionalProfileString(requestBody.github),
      linkedin: parseOptionalProfileString(requestBody.linkedin),
      location: parseOptionalProfileString(requestBody.location),
      portfolio: parseOptionalProfileString(requestBody.portfolio),
      resume: parseOptionalProfileString(requestBody.resume),
    },
  };
}

function parsePortfolioProjectBody(
  body: unknown,
): UpdatePortfolioProjectInput {
  if (!isRecord(body)) {
    throw new Error("Request body must be an object");
  }

  const requestBody = body as UpdatePortfolioProjectBody;
  const parsedInput: UpdatePortfolioProjectInput = {};

  if (requestBody.visibility !== undefined) {
    parsedInput.visibility = parseOptionalEnum(
      requestBody.visibility,
      Visibility,
      "visibility",
    ) ?? undefined;
  }

  if (requestBody.tech_stack !== undefined) {
    parsedInput.tech_stack = parseRequiredEnumArray(
      requestBody.tech_stack,
      TechStack,
      "tech_stack",
    );
  }

  if (requestBody.roles !== undefined) {
    parsedInput.roles = parseRequiredEnumArray(
      requestBody.roles,
      HackerRole,
      "roles",
    );
  }

  return parsedInput;
}

function toMeHackerProfileResponse(
  profile: Awaited<ReturnType<typeof getHackerProfileByUserId>>,
): MeHackerProfileResponse | null {
  if (!profile) {
    return null;
  }

  return {
    grad_year: profile.grad_year,
    level_of_study: profile.level_of_study,
    region: profile.regions[0] ?? null,
    roles: profile.roles,
    school: profile.school,
    skills: profile.skills,
    user_id: profile.user_id,
    visibility: profile.visibility,
  };
}

function toPortfolioProjectResponse(
  project: Awaited<ReturnType<typeof listPortfolioProjectsByHackerId>>[number],
) {
  const currentContribution = project.contributors[0] ?? null;
  const projectScores = project.evaluations
    .map((evaluation) =>
      evaluation.average_score !== null
        ? Number(evaluation.average_score)
        : evaluation.score,
    )
    .filter((score): score is number => score !== null && score !== undefined);

  const averageScore =
    projectScores.length > 0
      ? Number(
          (
            projectScores.reduce((sum, score) => sum + score, 0) /
            projectScores.length
          ).toFixed(2),
        )
      : null;

  return {
    average_score: averageScore,
    contribution_type: project.contribution_type,
    created_at: project.created_at,
    demo_url: project.demo_url,
    description: project.description,
    github_url: project.github_url,
    hackathon: {
      hackathon_id: project.hackathon.hackathon_id,
      name: project.hackathon.name,
      organization_name: project.hackathon.organization?.name ?? null,
    },
    is_winner: project.evaluations.some((evaluation) => evaluation.is_winner),
    presentation_url: project.presentation_url,
    project_id: project.project_id,
    roles: currentContribution?.roles ?? [],
    submitted_at: project.submitted_at,
    tech_stack: project.tech_stack,
    title: project.title,
    updated_at: project.updated_at,
    visibility: project.visibility,
  };
}

router.get("/me", ...requireAppUser(), async (req: Request, res: Response) => {
  res.json((req as AppUserRequest).appUser);
});

async function bootstrapAppUser(req: Request, res: Response) {
  try {
    const { userId: clerkId } = getAuth(req);
    if (!clerkId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const {
      email,
      username,
      first_name,
      last_name,
      telephone,
      is_recruiter,
      recruiter_preferences,
    } = req.body;

    if (!email || !username || !first_name || !last_name || !telephone) {
      res.status(400).json({ error: "email, username, first_name, last_name, and telephone are required" });
      return;
    }

    if (is_recruiter !== undefined && typeof is_recruiter !== "boolean") {
      res.status(400).json({ error: "is_recruiter must be true or false" });
      return;
    }

    const recruiterPreferences = is_recruiter
      ? parseRecruiterPreferences(recruiter_preferences)
      : null;

    if (recruiterPreferences && !recruiterPreferences.ok) {
      res.status(400).json({ error: recruiterPreferences.error });
      return;
    }

    const user = await syncUserFromClerk(clerkId, {
      email,
      username,
      first_name,
      last_name,
      telephone,
      is_recruiter,
    });

    if (recruiterPreferences?.ok) {
      const existingPreference = await getRecruiterPreferenceByUserId(user.user_id);
      if (existingPreference) {
        await updateRecruiterPreference(user.user_id, recruiterPreferences.value);
      } else {
        await createRecruiterPreference(user.user_id, recruiterPreferences.value);
      }
    }

    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: "Failed to sync user" });
  }
}

router.post("/me/bootstrap", requireAuth(), bootstrapAppUser);
router.post("/auth/sync", requireAuth(), bootstrapAppUser);

router.get("/me/organizations", ...requireAppUser(), async (req: Request, res: Response) => {
  try {
    const { appUser } = req as AppUserRequest;
    const owned = await getOrganizationsByOwner(appUser.user_id);
    const memberOf = await getOrganizationsByMember(appUser.user_id);
    // Combine owned (with OWNER role) and memberOf, avoiding duplicates
    const ownedWithRole = owned.map((org) => ({ ...org, role: "OWNER" as const }));
    const memberOrgIds = new Set(memberOf.map((o) => o.organization_id));
    const combined = [
      ...ownedWithRole.filter((o) => !memberOrgIds.has(o.organization_id)),
      ...memberOf,
    ];
    res.json(combined);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch organizations" });
  }
});

router.get("/me/participations", ...requireAppUser(), async (req: Request, res: Response) => {
  try {
    const { appUser } = req as AppUserRequest;
    const participations = await listMyHackathonParticipations(appUser.user_id);
    res.json(participations);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch participations" });
  }
});

router.get("/me/hacker-profile", ...requireAppUser(), async (req: Request, res: Response) => {
  try {
    const { appUser } = req as AppUserRequest;
    const profile = await getHackerProfileByUserId(appUser.user_id);
    res.json(toMeHackerProfileResponse(profile));
  } catch (error) {
    console.error("Failed to fetch hacker profile", error);
    res.status(500).json({ error: "Failed to fetch hacker profile" });
  }
});

router.put("/me/hacker-profile", ...requireAppUser(), async (req: Request, res: Response) => {
  try {
    const { appUser } = req as AppUserRequest;
    const input = parseUpsertHackerProfileBody(req.body);
    const existingProfile = await getHackerProfileByUserId(appUser.user_id);
    const profile = existingProfile
      ? await updateHackerProfile(appUser.user_id, input.hackerProfile)
      : await createHackerProfile(appUser.user_id, input.hackerProfile);

    await updateUserProfileFields(appUser.user_id, input.userProfile);

    res.json(toMeHackerProfileResponse(profile));
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : "Failed to save hacker profile",
    });
  }
});

router.get("/me/portfolio/projects", ...requireAppUser(), async (req: Request, res: Response) => {
  try {
    const { appUser } = req as AppUserRequest;
    const profile = await getHackerProfileByUserId(appUser.user_id);

    if (!profile) {
      res.json([]);
      return;
    }

    const projects = await listPortfolioProjectsByHackerId(profile.hacker_id);
    res.json(projects.map(toPortfolioProjectResponse));
  } catch (error) {
    console.error("Failed to fetch portfolio projects", error);
    res.status(500).json({ error: "Failed to fetch portfolio projects" });
  }
});

router.patch("/me/portfolio/projects/:projectId", ...requireAppUser(), async (req: Request, res: Response) => {
  try {
    const { appUser } = req as AppUserRequest;
    const profile = await getHackerProfileByUserId(appUser.user_id);

    if (!profile) {
      res.status(404).json({ error: "Hacker profile not found" });
      return;
    }

    const input = parsePortfolioProjectBody(req.body);
    const project = await updatePortfolioProjectForHacker(
      profile.hacker_id,
      req.params.projectId!,
      input,
    );

    if (!project) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    res.json(toPortfolioProjectResponse(project));
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : "Failed to update portfolio project",
    });
  }
});

export default router;
