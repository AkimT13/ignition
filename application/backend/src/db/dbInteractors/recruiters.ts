// create recruiter preferences
import {
  UserStatus,
  Visibility,
  Skill,
  HackerRole,
  Region,
} from "../../generated/prisma/client.js";

import prisma from "../prisma.js";

export async function createRecruiterPreference(
  userID: string,
  preferenceJson: any,
) {
  const preference = await prisma.recruiterPreference.create({
    data: {
      user_id: userID,
      target_skills: preferenceJson.target_skills ?? [],
      target_tech_stack: preferenceJson.target_tech_stack ?? [],
      target_roles: preferenceJson.target_roles ?? [],
      target_locations: preferenceJson.target_locations ?? [],
      remote_ok: preferenceJson.remote_ok ?? false,
      grad_year_min: preferenceJson.grad_year_min ?? null,
      grad_year_max: preferenceJson.grad_year_max ?? null,
      prioritize_winners: preferenceJson.prioritize_winners ?? false,
      min_average_score: preferenceJson.min_average_score ?? null,
      created_at: new Date(),
      updated_at: new Date(),
    },
  });

  return preference;
}

// get recruiter preferences
export async function getRecruiterPreferenceByUserId(userID: string) {
  const preference = await prisma.recruiterPreference.findUnique({
    where: { user_id: userID },
  });

  return preference;
}
// update recruiter preferences

export async function updateRecruiterPreference(
  userID: string,
  preferenceJson: any,
) {
  const preference = await prisma.recruiterPreference.update({
    where: { user_id: userID },
    data: {
      target_skills: preferenceJson.target_skills ?? undefined,
      target_tech_stack: preferenceJson.target_tech_stack ?? undefined,
      target_roles: preferenceJson.target_roles ?? undefined,
      target_locations: preferenceJson.target_locations ?? undefined,
      remote_ok: preferenceJson.remote_ok ?? undefined,
      grad_year_min: preferenceJson.grad_year_min ?? undefined,
      grad_year_max: preferenceJson.grad_year_max ?? undefined,
      prioritize_winners: preferenceJson.prioritize_winners ?? undefined,
      min_average_score: preferenceJson.min_average_score ?? undefined,
      updated_at: new Date(),
    },
  });

  return preference;
}

// delete recruiter preferences

export async function deleteRecruiterPreference(userID: string) {
  const preference = await prisma.recruiterPreference.delete({
    where: { user_id: userID },
  });

  return preference;
}
