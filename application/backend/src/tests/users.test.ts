// src/tests/users.test.ts

import { describe, it, expect, afterAll } from "vitest";

import prisma from "../db/prisma.js";

import {
  createUserAndCredential,
  getUserById,
  getUserByClerkId,
  syncUserFromClerk,
  getAllUsers,
  findUserByEmailOrUsername,
  updateUser,
  createHackerProfile,
  getHackerProfileByUserId,
  updateHackerProfile,
  updateHackerProfileVisibility,
  updateHackerProfileSkills,
  updateHackerProfileRoles,
  updateHackerProfileRegions,
  getAllPublicHackers,
  getRecruiterVisibleHackers,
} from "../db/dbInteractors/users.js";

import {
  UserStatus,
  Visibility,
  Skill,
  HackerRole,
  Region,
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

describe("User and HackerProfile Interactors", () => {
  const unique = Date.now();

  let userID: string;
  let recruiterVisibleUserID: string;

  it("creates user with credential", async () => {
    const user = await createUserAndCredential(
      {
        username: `user_${unique}`,
        email: `user_${unique}@example.com`,
        avatar: null,
        first_name: "Test",
        middle_name: null,
        last_name: "User",
        bio: "Testing user",
        resume: null,
        linkedin: null,
        github: null,
        portfolio: null,
        location: "San Francisco",
        telephone: "1234567890",
        status: UserStatus.ACTIVE,
        is_recruiter: false,
      },
      {
        clerk_id: `clerk_${unique}`,
      },
    );

    userID = user.user_id;

    expect(user).toBeTruthy();
    expect(user.username).toBe(`user_${unique}`);
    expect(user.email).toBe(`user_${unique}@example.com`);
  });

  it("gets user by id", async () => {
    const user = await getUserById(userID);

    expect(user).toBeTruthy();
    expect(user?.user_id).toBe(userID);
  });

  it("gets user by clerk id", async () => {
    const user = await getUserByClerkId(`clerk_${unique}`);

    expect(user).toBeTruthy();
    expect(user?.user_id).toBe(userID);
  });

  it("finds user by email", async () => {
    const user = await findUserByEmailOrUsername(`user_${unique}@example.com`);

    expect(user).toBeTruthy();
    expect(user?.user_id).toBe(userID);
  });

  it("finds user by username", async () => {
    const user = await findUserByEmailOrUsername(`user_${unique}`);

    expect(user).toBeTruthy();
    expect(user?.user_id).toBe(userID);
  });

  it("updates user", async () => {
    const updatedUser = await updateUser(
      userID,
      {
        username: `updated_user_${unique}`,
        email: `updated_user_${unique}@example.com`,
        avatar: null,
        first_name: "Updated",
        middle_name: null,
        last_name: "User",
        bio: "Updated bio",
        resume: null,
        linkedin: null,
        github: "https://github.com/test",
        portfolio: null,
        location: "San Jose",
        telephone: "9999999999",
        status: UserStatus.ACTIVE,
        is_recruiter: false,
      },
      UserStatus.ACTIVE,
    );

    expect(updatedUser.username).toBe(`updated_user_${unique}`);
    expect(updatedUser.email).toBe(`updated_user_${unique}@example.com`);
    expect(updatedUser.location).toBe("San Jose");
  });

  it("creates hacker profile", async () => {
    const hacker = await createHackerProfile(userID, {
      school: "SFSU",
      grad_year: 2026,
      level_of_study: "Senior",
      skills: [Skill.JAVASCRIPT, Skill.TYPESCRIPT],
      roles: [HackerRole.FRONTEND],
      regions: [Region.SAN_FRANCISCO],
    });

    expect(hacker).toBeTruthy();
    expect(hacker.user_id).toBe(userID);
    expect(hacker.school).toBe("SFSU");
    expect(hacker.skills).toContain(Skill.JAVASCRIPT);
  });

  it("gets hacker profile by user id", async () => {
    const hacker = await getHackerProfileByUserId(userID);

    expect(hacker).toBeTruthy();
    expect(hacker?.user_id).toBe(userID);
  });

  it("updates hacker profile", async () => {
    const hacker = await updateHackerProfile(userID, {
      school: "San Francisco State University",
      grad_year: 2027,
      level_of_study: "Graduate",
      skills: [Skill.REACT, Skill.NODEJS],
      roles: [HackerRole.FULLSTACK],
      regions: [Region.SAN_JOSE],
    });

    expect(hacker.school).toBe("San Francisco State University");
    expect(hacker.grad_year).toBe(2027);
    expect(hacker.skills).toContain(Skill.REACT);
    expect(hacker.roles).toContain(HackerRole.FULLSTACK);
    expect(hacker.regions).toContain(Region.SAN_JOSE);
  });

  it("updates hacker visibility", async () => {
    const hacker = await updateHackerProfileVisibility(
      userID,
      Visibility.PUBLIC,
    );

    expect(hacker.visibility).toBe(Visibility.PUBLIC);
  });

  it("updates hacker skills", async () => {
    const hacker = await updateHackerProfileSkills(userID, [
      Skill.PYTHON,
      Skill.AWS,
      Skill.POSTGRES,
    ]);

    expect(hacker.skills).toEqual([Skill.PYTHON, Skill.AWS, Skill.POSTGRES]);
  });

  it("updates hacker roles", async () => {
    const hacker = await updateHackerProfileRoles(userID, [
      HackerRole.BACKEND,
      HackerRole.DEVOPS,
    ]);

    expect(hacker.roles).toEqual([HackerRole.BACKEND, HackerRole.DEVOPS]);
  });

  it("updates hacker regions", async () => {
    const hacker = await updateHackerProfileRegions(userID, [
      Region.PALO_ALTO,
      Region.MOUNTAIN_VIEW,
    ]);

    expect(hacker.regions).toEqual([Region.PALO_ALTO, Region.MOUNTAIN_VIEW]);
  });

  it("creates recruiter-only hacker for visibility test", async () => {
    const recruiterVisibleUser = await createUserAndCredential(
      {
        username: `recruiter_visible_${unique}`,
        email: `recruiter_visible_${unique}@example.com`,
        avatar: null,
        first_name: "Recruiter",
        middle_name: null,
        last_name: "Visible",
        bio: null,
        resume: null,
        linkedin: null,
        github: null,
        portfolio: null,
        location: "San Mateo",
        telephone: "2222222222",
        status: UserStatus.ACTIVE,
        is_recruiter: false,
      },
      {
        clerk_id: `clerk_recruiter_visible_${unique}`,
      },
    );

    recruiterVisibleUserID = recruiterVisibleUser.user_id;

    await createHackerProfile(recruiterVisibleUserID, {
      school: "SJSU",
      grad_year: 2026,
      level_of_study: "Junior",
      skills: [Skill.JAVA],
      roles: [HackerRole.BACKEND],
      regions: [Region.SAN_MATEO],
    });

    const hacker = await updateHackerProfileVisibility(
      recruiterVisibleUserID,
      Visibility.RECRUITER_ONLY,
    );

    expect(hacker.visibility).toBe(Visibility.RECRUITER_ONLY);
  });

  it("gets all public hackers", async () => {
    const hackers = await getAllPublicHackers();

    expect(Array.isArray(hackers)).toBe(true);
    expect(
      hackers.every((hacker) => hacker.visibility === Visibility.PUBLIC),
    ).toBe(true);
  });

  it("gets recruiter visible hackers", async () => {
    const hackers = await getRecruiterVisibleHackers();

    expect(Array.isArray(hackers)).toBe(true);
    expect(
      hackers.every(
        (hacker) =>
          hacker.visibility === Visibility.PUBLIC ||
          hacker.visibility === Visibility.RECRUITER_ONLY,
      ),
    ).toBe(true);
  });

  it("syncs existing user from Clerk", async () => {
    const syncedUser = await syncUserFromClerk(`clerk_${unique}`, {
      email: `updated_user_${unique}@example.com`,
      username: `updated_user_${unique}`,
      first_name: "Updated",
      last_name: "User",
      telephone: "9999999999",
    });

    expect(syncedUser.user_id).toBe(userID);
  });

  it("syncs new user from Clerk", async () => {
    const syncedUser = await syncUserFromClerk(`clerk_sync_${unique}`, {
      email: `sync_${unique}@example.com`,
      username: `sync_${unique}`,
      first_name: "Sync",
      last_name: "User",
      telephone: "3333333333",
    });

    expect(syncedUser).toBeTruthy();
    expect(syncedUser.username).toBe(`sync_${unique}`);
  });

  it("gets all users", async () => {
    const users = await getAllUsers();

    expect(Array.isArray(users)).toBe(true);
    expect(users.length).toBeGreaterThan(0);
  });
});
