import { Router, type Request, type Response } from "express";
import {
  HackerRole,
  Region,
  Skill,
  TechStack,
} from "../generated/prisma/client.js";
import { requireAppUser, type AppUserRequest } from "../auth/appUser.js";
import {
  getRecruiterPreferenceByUserId,
  listRecommendedCandidates,
  searchRecruiterCandidates,
  type RecruiterCandidateSearchFilters,
} from "../db/dbInteractors/index.js";

const router = Router();
const DEFAULT_RECOMMENDATION_LIMIT = 10;
const DEFAULT_SEARCH_LIMIT = 25;
const MAX_LIMIT = 50;

type QueryValue = string | string[] | undefined;

function parseLimit(value: QueryValue, defaultValue: number): number {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const parsed = rawValue === undefined ? defaultValue : Number(rawValue);

  if (!Number.isInteger(parsed) || parsed < 1) {
    return defaultValue;
  }

  return Math.min(parsed, MAX_LIMIT);
}

function queryParts(value: QueryValue): string[] {
  if (value === undefined) return [];

  const values = Array.isArray(value) ? value : [value];
  return values
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseEnumArray<T extends string>(
  value: QueryValue,
  enumValues: Record<string, T>,
  field: string,
): T[] {
  const allowedValues = new Set(Object.values(enumValues));
  return queryParts(value).map((entry) => {
    if (!allowedValues.has(entry as T)) {
      throw new Error(`${field} contains an invalid value`);
    }
    return entry as T;
  });
}

function parseOptionalInteger(
  value: QueryValue,
  field: string,
): number | undefined {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (rawValue === undefined || rawValue.trim() === "") return undefined;

  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed)) {
    throw new Error(`${field} must be a whole number`);
  }

  return parsed;
}

function parseOptionalScore(value: QueryValue): number | undefined {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (rawValue === undefined || rawValue.trim() === "") return undefined;

  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10) {
    throw new Error("min_average_score must be between 0 and 10");
  }

  return parsed;
}

function parseOptionalBoolean(
  value: QueryValue,
  field: string,
): boolean | undefined {
  const rawValue = Array.isArray(value) ? value[0] : value;
  if (rawValue === undefined || rawValue.trim() === "") return undefined;

  if (rawValue === "true") return true;
  if (rawValue === "false") return false;

  throw new Error(`${field} must be true or false`);
}

function parseSearchFilters(req: Request): RecruiterCandidateSearchFilters {
  const gradYearMin = parseOptionalInteger(
    req.query["grad_year_min"] as QueryValue,
    "grad_year_min",
  );
  const gradYearMax = parseOptionalInteger(
    req.query["grad_year_max"] as QueryValue,
    "grad_year_max",
  );

  if (
    gradYearMin !== undefined &&
    gradYearMax !== undefined &&
    gradYearMin > gradYearMax
  ) {
    throw new Error("grad_year_min cannot be greater than grad_year_max");
  }

  const keywordValue = Array.isArray(req.query["keyword"])
    ? req.query["keyword"][0]
    : req.query["keyword"];
  const keyword =
    typeof keywordValue === "string" && keywordValue.trim() !== ""
      ? keywordValue.trim()
      : undefined;

  return {
    grad_year_max: gradYearMax,
    grad_year_min: gradYearMin,
    keyword,
    limit: parseLimit(req.query["limit"] as QueryValue, DEFAULT_SEARCH_LIMIT),
    locations: parseEnumArray(
      req.query["locations"] as QueryValue,
      Region,
      "locations",
    ),
    min_average_score: parseOptionalScore(
      req.query["min_average_score"] as QueryValue,
    ),
    roles: parseEnumArray(req.query["roles"] as QueryValue, HackerRole, "roles"),
    skills: parseEnumArray(req.query["skills"] as QueryValue, Skill, "skills"),
    tech_stack: parseEnumArray(
      req.query["tech_stack"] as QueryValue,
      TechStack,
      "tech_stack",
    ),
    winner_only: parseOptionalBoolean(
      req.query["winner_only"] as QueryValue,
      "winner_only",
    ),
  };
}

function ensureRecruiter(req: Request, res: Response): boolean {
  const { appUser } = req as AppUserRequest;
  if (!appUser.is_recruiter) {
    res.status(403).json({ error: "Recruiter access required" });
    return false;
  }

  return true;
}

router.get(
  "/recruiter/candidates/recommendations",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      if (!ensureRecruiter(req, res)) return;

      const { appUser } = req as AppUserRequest;
      const preferences = await getRecruiterPreferenceByUserId(appUser.user_id);

      if (!preferences) {
        res.status(400).json({ error: "Recruiter preferences not found" });
        return;
      }

      const limit = parseLimit(
        req.query["limit"] as QueryValue,
        DEFAULT_RECOMMENDATION_LIMIT,
      );
      const candidates = await listRecommendedCandidates(preferences, limit);
      res.json(candidates);
    } catch (error) {
      res.status(400).json({
        error:
          error instanceof Error
            ? error.message
            : "Failed to load candidate recommendations",
      });
    }
  },
);

router.get(
  "/recruiter/candidates/search",
  ...requireAppUser(),
  async (req: Request, res: Response) => {
    try {
      if (!ensureRecruiter(req, res)) return;

      const filters = parseSearchFilters(req);
      const candidates = await searchRecruiterCandidates(filters);
      res.json(candidates);
    } catch (error) {
      res.status(400).json({
        error:
          error instanceof Error
            ? error.message
            : "Failed to search candidates",
      });
    }
  },
);

export default router;
