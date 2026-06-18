import {
  HackathonStatus,
  HackathonType,
  OrganizationMemberRole,
  ParticipationType,
} from "../generated/prisma/client.js";
import prisma from "../db/prisma.js";
import { SEED_PREFIX, clearSeededData } from "./seedDataUtils.js";

async function main() {
  await clearSeededData();

  const owner = await prisma.user.create({
    data: {
      username: `${SEED_PREFIX}_owner`,
      email: `${SEED_PREFIX}_owner@example.com`,
      first_name: "Seed",
      last_name: "Owner",
      telephone: "+14155550100",
      location: "San Francisco, CA",
      credential: {
        create: {
          clerk_id: `${SEED_PREFIX}_owner`,
        },
      },
    },
  });

  const admin = await prisma.user.create({
    data: {
      username: `${SEED_PREFIX}_admin`,
      email: `${SEED_PREFIX}_admin@example.com`,
      first_name: "Seed",
      last_name: "Admin",
      telephone: "+14155550101",
      location: "San Jose, CA",
      credential: {
        create: {
          clerk_id: `${SEED_PREFIX}_admin`,
        },
      },
    },
  });

  const alphaOrg = await prisma.organization.create({
    data: {
      name: `${SEED_PREFIX}_org_alpha`,
      owner_id: owner.user_id,
      website: "https://alpha.example.com",
      contact_email: `${SEED_PREFIX}_alpha_org@example.com`,
      contact_phone: "+14155550110",
      location: "San Francisco, CA",
      description: "Seeded organization alpha",
    },
  });

  const betaOrg = await prisma.organization.create({
    data: {
      name: `${SEED_PREFIX}_org_beta`,
      owner_id: owner.user_id,
      website: "https://beta.example.com",
      contact_email: `${SEED_PREFIX}_beta_org@example.com`,
      contact_phone: "+14155550111",
      location: "Remote",
      description: "Seeded organization beta",
    },
  });

  await prisma.organizationMember.create({
    data: {
      organization_id: alphaOrg.organization_id,
      member_id: admin.user_id,
      role: OrganizationMemberRole.ADMIN,
    },
  });

  await prisma.hackathon.createMany({
    data: [
      {
        organization_id: alphaOrg.organization_id,
        name: `${SEED_PREFIX}_hackathon_alpha_open`,
        description: "Seeded hackathon 1",
        theme: "AI",
        tracks: ["ML", "Web"],
        start_date: new Date("2026-04-10T16:00:00.000Z"),
        end_date: new Date("2026-04-12T16:00:00.000Z"),
        location: "San Francisco, CA",
        type: HackathonType.HYBRID,
        status: HackathonStatus.OPEN,
        is_published: true,
        participation_type: ParticipationType.TEAM,
      },
      {
        organization_id: alphaOrg.organization_id,
        name: `${SEED_PREFIX}_hackathon_alpha_live`,
        description: "Seeded hackathon 2",
        theme: "Health",
        tracks: ["Mobile"],
        start_date: new Date("2026-05-02T16:00:00.000Z"),
        end_date: new Date("2026-05-04T16:00:00.000Z"),
        location: "San Jose, CA",
        type: HackathonType.IN_PERSON,
        status: HackathonStatus.LIVE,
        is_published: true,
        participation_type: ParticipationType.BOTH,
      },
      {
        organization_id: betaOrg.organization_id,
        name: `${SEED_PREFIX}_hackathon_beta_closed`,
        description: "Seeded hackathon 3",
        theme: "Climate",
        tracks: ["Data"],
        start_date: new Date("2026-06-20T16:00:00.000Z"),
        end_date: new Date("2026-06-22T16:00:00.000Z"),
        location: "Remote",
        type: HackathonType.ONLINE,
        status: HackathonStatus.CLOSED,
        is_published: false,
        participation_type: ParticipationType.SOLO,
      },
    ],
  });

  console.log("Seeded test data:");
  console.log(`- owner user_id: ${owner.user_id}`);
  console.log(`- admin user_id: ${admin.user_id}`);
  console.log(`- organizations: 2`);
  console.log(`- hackathons: 3`);
}

main()
  .catch((error) => {
    console.error("Failed to seed test data:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
