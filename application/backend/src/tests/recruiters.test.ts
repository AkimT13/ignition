// src/tests/recruiters.test.ts

import { describe, it, expect, afterAll } from "vitest";

import prisma from "../db/prisma.js";

import { createUserAndCredential } from "../db/dbInteractors/users.js";

import {
  createRecruiterPreference,
  getRecruiterPreferenceByUserId,
  updateRecruiterPreference,
} from "../db/dbInteractors/recruiters.js";

import {
  UserStatus,
  Skill,
  HackerRole,
  Region,
  TechStack,
} from "../generated/prisma/client.js";

afterAll(async () => {
  await prisma.projectContributor.deleteMany();
  await prisma.projectEvaluation.deleteMany();
  await prisma.project.deleteMany();
  await prisma.hackathonApplication.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.team.deleteMany();
  await prisma.hackathon.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.recruiterPreference.deleteMany();
  await prisma.hackerProfile.deleteMany();
  await prisma.userCredential.deleteMany();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

describe("Recruiter Preference Interactors", () => {
  const unique = Date.now();

  let recruiterUserID: string;

  it("creates a recruiter user", async () => {
    const recruiter = await createUserAndCredential(
      {
        username: `recruiter_${unique}`,
        email: `recruiter_${unique}@example.com`,
        first_name: "Recruiter",
        last_name: "User",
        telephone: "1111111111",
        status: UserStatus.ACTIVE,
        is_recruiter: true,
      },
      {
        clerk_id: `clerk_recruiter_${unique}`,
      },
    );

    recruiterUserID = recruiter.user_id;

    expect(recruiter).toBeTruthy();
    expect(recruiter.is_recruiter).toBe(true);
  });

  it("creates recruiter preferences", async () => {
    const preference = await createRecruiterPreference(recruiterUserID, {
      target_skills: [Skill.REACT, Skill.TYPESCRIPT],
      target_tech_stack: [TechStack.MERN],
      target_roles: [HackerRole.FRONTEND],
      target_locations: [Region.SAN_FRANCISCO],
      remote_ok: true,
      grad_year_min: 2025,
      grad_year_max: 2027,
      prioritize_winners: true,
      min_average_score: 80,
    });

    expect(preference.user_id).toBe(recruiterUserID);
    expect(preference.target_skills).toContain(Skill.REACT);
    expect(preference.target_tech_stack).toContain(TechStack.MERN);
  });

  it("gets recruiter preferences by user id", async () => {
    const preference = await getRecruiterPreferenceByUserId(recruiterUserID);

    expect(preference).toBeTruthy();
    expect(preference?.user_id).toBe(recruiterUserID);
  });

  it("updates recruiter preferences", async () => {
    const preference = await updateRecruiterPreference(recruiterUserID, {
      target_skills: [Skill.REACT, Skill.NODEJS],
      target_tech_stack: [TechStack.NEXTJS],
      target_roles: [HackerRole.FULLSTACK],
      target_locations: [Region.SAN_JOSE],
      remote_ok: false,
      grad_year_min: 2024,
      grad_year_max: 2028,
      prioritize_winners: false,
      min_average_score: 70,
    });

    expect(preference.target_skills).toContain(Skill.NODEJS);
    expect(preference.target_tech_stack).toContain(TechStack.NEXTJS);
    expect(preference.target_roles).toContain(HackerRole.FULLSTACK);
    expect(preference.target_locations).toContain(Region.SAN_JOSE);
    expect(preference.remote_ok).toBe(false);
  });
});
