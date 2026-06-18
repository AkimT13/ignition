import {
  HackathonStatus,
  HackathonType,
  ParticipationType,
  type Prisma,
} from "../../generated/prisma/client.js";
import prisma from "../../db/prisma.js";

// hackathons and participation interactors

export interface ListHackathonsFilters {
  organizationId?: string;
  status?: HackathonStatus;
  type?: HackathonType;
  participationType?: ParticipationType;
  isPublished?: boolean;
  startsAfter?: Date;
  startsBefore?: Date;
  limit?: number;
}

// list hackathons
export async function listHackathons(filters?: ListHackathonsFilters) {
  const where: Prisma.HackathonWhereInput = {};

  if (filters?.organizationId) {
    where.organization_id = filters.organizationId;
  }

  if (filters?.status) {
    where.status = filters.status;
  }

  if (filters?.type) {
    where.type = filters.type;
  }

  if (filters?.participationType) {
    where.participation_type = filters.participationType;
  }

  if (typeof filters?.isPublished === "boolean") {
    where.is_published = filters.isPublished;
  }

  if (filters?.startsAfter || filters?.startsBefore) {
    where.start_date = {};

    if (filters.startsAfter) {
      where.start_date.gte = filters.startsAfter;
    }

    if (filters.startsBefore) {
      where.start_date.lte = filters.startsBefore;
    }
  }

  return await prisma.hackathon.findMany({
    where,
    take: filters?.limit,
    include: { organization: true },
  });
}

// get hackathon by id
export async function getHackathonById(hackathonId: string) {
  return await prisma.hackathon.findUnique({
    where: {
      hackathon_id: hackathonId,
    },
    include: { organization: true },
  });
}

// create hackathon
export async function createHackathon(organizationID: string, hackathonData: any) {
  const createdHackathon = await prisma.hackathon.create({
    data: {
      organization_id: organizationID,
      name: hackathonData.name,
      description: hackathonData.description,
      theme: hackathonData.theme,
      tracks: hackathonData.tracks,
      start_date: hackathonData.start_date,
      end_date: hackathonData.end_date,
      location: hackathonData.location,
      type: hackathonData.type,
      rules: hackathonData.rules,
      prizes: hackathonData.prizes,
      capacity: hackathonData.capacity,
      status: "OPEN",
      is_published: true,
      participation_type: hackathonData.participation_type,
    },
  });
  return createdHackathon;
}

// update hackathon
export async function updateHackathon(
  hackathonId: string,
  hackathonData: any,
  newStatus: HackathonStatus,
  isPublished: boolean,
) {
  const updatedHackathon = await prisma.hackathon.update({
    where: { hackathon_id: hackathonId },
    data: {
      name: hackathonData.name,
      description: hackathonData.description,
      theme: hackathonData.theme,
      tracks: hackathonData.tracks,
      start_date: hackathonData.start_date,
      end_date: hackathonData.end_date,
      location: hackathonData.location,
      type: hackathonData.type,
      rules: hackathonData.rules,
      prizes: hackathonData.prizes,
      capacity: hackathonData.capacity,
      status: newStatus,
      is_published: isPublished,
      participation_type: hackathonData.participation_type,
    },
  });
  return updatedHackathon;
}

// delete hackathon
export async function deleteHackathon(hackathonID: string) {
  const hackathon = await prisma.hackathon.delete({
    where: { hackathon_id: hackathonID },
  });
  return hackathon;
}

// create hackathon application
export async function createHackathonApplication(applicationJson: any) {
  if (
    applicationJson.application_type === "SOLO" &&
    (!applicationJson.hacker_id || applicationJson.team_id)
  ) {
    throw new Error("SOLO application must have hacker_id and no team_id");
  }

  if (
    applicationJson.application_type === "TEAM" &&
    (!applicationJson.team_id || applicationJson.hacker_id)
  ) {
    throw new Error("TEAM application must have team_id and no hacker_id");
  }

  const application = await prisma.hackathonApplication.create({
    data: {
      hackathon_id: applicationJson.hackathon_id,
      hacker_id: applicationJson.hacker_id ?? null,
      team_id: applicationJson.team_id ?? null,
      application_type: applicationJson.application_type,
      status: applicationJson.status ?? "APPLIED",
      answers: applicationJson.answers ?? undefined,
      applied_at: applicationJson.applied_at ?? new Date(),
    },
  });

  return application;
}

// get application by id
export async function getHackathonApplicationsByID(
  hackathonApplicationID: string,
) {
  const application = await prisma.hackathonApplication.findUnique({
    where: { hackathon_application_id: hackathonApplicationID },
  });
  return application;
}

// update application
export async function updateHackathonApplication(
  hackathonApplicationID: string,
  applicationJson: any,
) {
  if (
    applicationJson.application_type === "SOLO" &&
    (!applicationJson.hacker_id || applicationJson.team_id)
  ) {
    throw new Error("SOLO application must have hacker_id and no team_id");
  }

  if (
    applicationJson.application_type === "TEAM" &&
    (!applicationJson.team_id || applicationJson.hacker_id)
  ) {
    throw new Error("TEAM application must have team_id and no hacker_id");
  }

  const application = await prisma.hackathonApplication.update({
    where: { hackathon_application_id: hackathonApplicationID },
    data: {
      hackathon_id: applicationJson.hackathon_id,
      hacker_id: applicationJson.hacker_id ?? null,
      team_id: applicationJson.team_id ?? null,
      application_type: applicationJson.application_type,
      status: applicationJson.status ?? "APPLIED",
      answers: applicationJson.answers ?? undefined,
      applied_at: applicationJson.applied_at ?? new Date(),
    },
  });

  return application;
}

// delete application
export async function deleteHackathonApplicationsByID(
  hackathonApplicationID: string,
) {
  const application = await prisma.hackathonApplication.delete({
    where: { hackathon_application_id: hackathonApplicationID },
  });
  return application;
}
