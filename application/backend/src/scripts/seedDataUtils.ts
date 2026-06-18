import prisma from "../db/prisma.js";

export const SEED_PREFIX = "seed_v1";

export async function clearSeededData() {
  const seededOrganizations = await prisma.organization.findMany({
    where: {
      name: {
        startsWith: `${SEED_PREFIX}_`,
      },
    },
    select: {
      organization_id: true,
    },
  });

  const organizationIds = seededOrganizations.map((org) => org.organization_id);

  if (organizationIds.length > 0) {
    await prisma.hackathon.deleteMany({
      where: {
        organization_id: {
          in: organizationIds,
        },
      },
    });

    await prisma.organizationMember.deleteMany({
      where: {
        organization_id: {
          in: organizationIds,
        },
      },
    });

    await prisma.organization.deleteMany({
      where: {
        organization_id: {
          in: organizationIds,
        },
      },
    });
  }

  const seededCredentials = await prisma.userCredential.findMany({
    where: {
      clerk_id: {
        startsWith: `${SEED_PREFIX}_`,
      },
    },
    select: {
      user_id: true,
    },
  });

  const seededUsers = await prisma.user.findMany({
    where: {
      username: {
        startsWith: `${SEED_PREFIX}_`,
      },
    },
    select: {
      user_id: true,
    },
  });

  const userIds = Array.from(
    new Set([
      ...seededCredentials.map((credential) => credential.user_id),
      ...seededUsers.map((user) => user.user_id),
    ]),
  );

  if (userIds.length > 0) {
    await prisma.organizationMember.deleteMany({
      where: {
        member_id: {
          in: userIds,
        },
      },
    });

    await prisma.userCredential.deleteMany({
      where: {
        user_id: {
          in: userIds,
        },
      },
    });

    await prisma.user.deleteMany({
      where: {
        user_id: {
          in: userIds,
        },
      },
    });
  }
}
