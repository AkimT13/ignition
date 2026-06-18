import {
  UserStatus,
  Visibility,
  Skill,
  HackerRole,
  Region,
} from "../../generated/prisma/client.js";

import prisma from "../../db/prisma.js";

// users, userAuth and roles interactors

export interface CreateUserInput {
  avatar?: string | null;
  bio?: string | null;
  email: string;
  first_name: string;
  github?: string | null;
  is_recruiter?: boolean;
  last_name: string;
  linkedin?: string | null;
  location?: string | null;
  middle_name?: string | null;
  portfolio?: string | null;
  resume?: string | null;
  status?: UserStatus;
  telephone: string;
  username: string;
}

export interface CreateCredentialInput {
  clerk_id: string;
}

export interface SyncUserFromClerkInput {
  email: string;
  first_name: string;
  is_recruiter?: boolean;
  last_name: string;
  telephone: string;
  username: string;
}

export interface UpdateUserInput {
  avatar?: string | null;
  bio?: string | null;
  email: string;
  first_name: string;
  github?: string | null;
  is_recruiter?: boolean;
  last_name: string;
  linkedin?: string | null;
  location?: string | null;
  middle_name?: string | null;
  portfolio?: string | null;
  resume?: string | null;
  status?: UserStatus;
  telephone: string;
  username: string;
}

export interface UpdateUserProfileInput {
  bio?: string | null;
  github?: string | null;
  linkedin?: string | null;
  location?: string | null;
  portfolio?: string | null;
  resume?: string | null;
}

export interface HackerProfileInput {
  grad_year: number;
  level_of_study?: string | null;
  regions?: Region[];
  roles?: HackerRole[];
  school: string;
  skills?: Skill[];
  visibility?: Visibility;
}

// create user + credential
export async function createUserAndCredential(
  userJson: CreateUserInput,
  credentialJson: CreateCredentialInput,
) {
  const user = await prisma.user.create({
    data: {
      username: userJson.username,
      email: userJson.email,
      avatar: userJson.avatar,
      first_name: userJson.first_name,
      middle_name: userJson.middle_name,
      last_name: userJson.last_name,
      bio: userJson.bio,
      resume: userJson.resume,
      linkedin: userJson.linkedin,
      github: userJson.github,
      portfolio: userJson.portfolio,
      location: userJson.location,
      telephone: userJson.telephone,
      status: userJson.status,
      is_recruiter: userJson.is_recruiter,
      credential: {
        create: {
          clerk_id: credentialJson.clerk_id,
        },
      },
    },
  });

  return user;
}

// get user by id
export async function getUserById(userID: string) {
  return await prisma.user.findUnique({
    where: { user_id: userID },
  });
}

// get user by clerk_id
export async function getUserByClerkId(clerkId: string) {
  const credential = await prisma.userCredential.findUnique({
    where: { clerk_id: clerkId },
    include: { user: true },
  });
  return credential?.user ?? null;
}

// sync user from Clerk
export async function syncUserFromClerk(
  clerkId: string,
  userData: SyncUserFromClerkInput,
) {
  const existing = await prisma.userCredential.findUnique({
    where: { clerk_id: clerkId },
    include: { user: true },
  });

  if (existing) {
    if (userData.is_recruiter && !existing.user.is_recruiter) {
      return prisma.user.update({
        where: { user_id: existing.user.user_id },
        data: {
          is_recruiter: true,
          updated_at: new Date(),
        },
      });
    }

    return existing.user;
  }

  const user = await prisma.user.create({
    data: {
      username: userData.username,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      telephone: userData.telephone,
      is_recruiter: userData.is_recruiter ?? false,
      credential: {
        create: { clerk_id: clerkId },
      },
    },
  });

  return user;
}

// get all users
export async function getAllUsers() {
  return await prisma.user.findMany();
}

export async function findUserByEmailOrUsername(identifier: string) {
  const trimmed = identifier.trim();
  if (trimmed === "") {
    return null;
  }

  const filter = trimmed.includes("@")
    ? { email: { equals: trimmed, mode: "insensitive" as const } }
    : { username: { equals: trimmed, mode: "insensitive" as const } };

  return prisma.user.findFirst({ where: filter });
}

// update user
export async function updateUser(
  userID: string,
  userJson: UpdateUserInput,
  userStatus: UserStatus,
) {
  const user = await prisma.user.update({
    where: { user_id: userID },
    data: {
      username: userJson.username,
      email: userJson.email,
      avatar: userJson.avatar ?? null,
      first_name: userJson.first_name,
      middle_name: userJson.middle_name ?? null,
      last_name: userJson.last_name,
      bio: userJson.bio ?? null,
      resume: userJson.resume ?? null,
      linkedin: userJson.linkedin ?? null,
      github: userJson.github ?? null,
      portfolio: userJson.portfolio ?? null,
      location: userJson.location ?? null,
      telephone: userJson.telephone,
      status: userJson.status ?? userStatus ?? "ACTIVE",
      is_recruiter: userJson.is_recruiter ?? false,
    },
  });

  return user;
}

export async function updateUserProfileFields(
  userID: string,
  userJson: UpdateUserProfileInput,
) {
  return await prisma.user.update({
    where: { user_id: userID },
    data: {
      bio: userJson.bio === undefined ? undefined : userJson.bio,
      github: userJson.github === undefined ? undefined : userJson.github,
      linkedin:
        userJson.linkedin === undefined ? undefined : userJson.linkedin,
      location:
        userJson.location === undefined ? undefined : userJson.location,
      portfolio:
        userJson.portfolio === undefined ? undefined : userJson.portfolio,
      resume: userJson.resume === undefined ? undefined : userJson.resume,
      updated_at: new Date(),
    },
  });
}

// delete user
export async function deleteUser(userID: string) {
  const user = await prisma.user.delete({
    where: { user_id: userID },
  });
  return user;
}

// create hacker profile
export async function createHackerProfile(
  userID: string,
  hackerJson: HackerProfileInput,
) {
  const hacker = await prisma.hackerProfile.create({
    data: {
      user_id: userID,
      school: hackerJson.school,
      grad_year: hackerJson.grad_year,
      level_of_study: hackerJson.level_of_study ?? null,
      visibility: hackerJson.visibility ?? Visibility.PRIVATE,
      skills: hackerJson.skills ?? [],
      roles: hackerJson.roles ?? [],
      regions: hackerJson.regions ?? [],
    },
  });

  return hacker;
}

// get hacker profile by user id
export async function getHackerProfileByUserId(userID: string) {
  const hacker = await prisma.hackerProfile.findUnique({
    where: {
      user_id: userID,
    },
  });

  return hacker;
}

// update hacker profile
export async function updateHackerProfile(
  userID: string,
  hackerJson: HackerProfileInput,
) {
  const hacker = await prisma.hackerProfile.update({
    where: { user_id: userID },
    data: {
      school: hackerJson.school,
      grad_year: hackerJson.grad_year,
      level_of_study: hackerJson.level_of_study ?? null,
      visibility: hackerJson.visibility ?? undefined,
      skills: hackerJson.skills ?? undefined,
      roles: hackerJson.roles ?? undefined,
      regions: hackerJson.regions ?? undefined,
    },
  });

  return hacker;
}

// delete hacker profile
export async function deleteHackerProfile(userID: string) {
  const hacker = await prisma.hackerProfile.delete({
    where: { user_id: userID },
  });
  return hacker;
}

// M4 changes
// change hacker visibility
export async function updateHackerProfileVisibility(
  userID: string,
  visibility: Visibility,
) {
  const hacker = await prisma.hackerProfile.update({
    where: { user_id: userID },
    data: {
      visibility: visibility,
      updated_at: new Date(),
    },
  });

  return hacker;
}
// update hacker skills
export async function updateHackerProfileSkills(
  userID: string,
  skills: Skill[],
) {
  const hacker = await prisma.hackerProfile.update({
    where: { user_id: userID },
    data: {
      skills: skills,
      updated_at: new Date(),
    },
  });

  return hacker;
}

// update roles
export async function updateHackerProfileRoles(
  userID: string,
  roles: HackerRole[],
) {
  const hacker = await prisma.hackerProfile.update({
    where: { user_id: userID },
    data: {
      roles: roles,
      updated_at: new Date(),
    },
  });

  return hacker;
}
// update preferred regions
export async function updateHackerProfileRegions(
  userID: string,
  regions: Region[],
) {
  const hacker = await prisma.hackerProfile.update({
    where: { user_id: userID },
    data: {
      regions: regions,
      updated_at: new Date(),
    },
  });

  return hacker;
}
// get all public hackers
export async function getAllPublicHackers() {
  const hackers = await prisma.hackerProfile.findMany({
    where: {
      visibility: Visibility.PUBLIC,
    },
  });

  return hackers;
}
// get all hacker for recruiter view
export async function getRecruiterVisibleHackers() {
  const hackers = await prisma.hackerProfile.findMany({
    where: {
      visibility: {
        in: [Visibility.PUBLIC, Visibility.RECRUITER_ONLY],
      },
    },
  });

  return hackers;
}
