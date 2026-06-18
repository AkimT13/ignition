import { randomBytes } from "node:crypto";

import {
  ApplicationStatus,
  ApplicationType,
  HackathonStatus,
  ParticipationType,
  type Skill,
  TeamMemberStatus,
  TeamStatus,
  type Prisma,
} from "../../generated/prisma/client.js";
import prisma from "../../db/prisma.js";

const ACTIVE_APPLICATION_STATUSES = [
  ApplicationStatus.APPLIED,
  ApplicationStatus.ACCEPTED,
  ApplicationStatus.WAITLISTED,
] as const;

type HackathonWithOrganization = Prisma.HackathonGetPayload<{
  include: {
    organization: true;
  };
}>;

type TransactionClient = Prisma.TransactionClient;

interface ActiveTeamMemberRecord {
  joined_at: Date;
  hacker_id: string;
  hacker: {
    hacker_id: string;
    user_id: string;
    user: {
      first_name: string;
      last_name: string;
      email: string;
    };
  };
}

interface TeamRecordWithMembers {
  team_id: string;
  hackathon_id: string;
  name: string;
  team_code: string;
  capacity: number;
  status: TeamStatus;
  team_lead: string;
  created_by: string;
  members: ActiveTeamMemberRecord[];
}

interface PersonalRegistrationRecord {
  hackathon_application_id: string;
  hacker_id: string | null;
  application_type: ApplicationType;
  status: ApplicationStatus;
  answers: Prisma.JsonValue | null;
  applied_at: Date;
  updated_at: Date | null;
}

interface HackathonRegistrationEligibility {
  canRegister: boolean;
  message: string | null;
}

export interface ParticipantProfileInput {
  school: string;
  grad_year: number;
  level_of_study?: string | null;
  skills?: Skill[];
}

export interface HackathonRegistrationAnswers {
  motivation: string;
  goals: string;
  notes?: string | null;
}

export interface RegisterForHackathonInput {
  profile?: ParticipantProfileInput;
  answers: HackathonRegistrationAnswers;
}

export interface CreateHackathonTeamInput {
  name: string;
  capacity: number;
}

export interface HackathonParticipantSummary {
  hacker_id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  joined_at: Date;
}

export interface PublicParticipant {
  user_id: string;
  first_name: string;
  last_name: string;
  joined_at: Date;
}

export interface PublicParticipantTeam {
  team_id: string;
  name: string;
  members: PublicParticipant[];
}

export interface PublicParticipantsResponse {
  summary: {
    total: number;
    teams: number;
    solo: number;
  };
  teams: PublicParticipantTeam[];
  solo: PublicParticipant[];
}

export interface HackathonTeamSummary {
  team_id: string;
  hackathon_id: string;
  name: string;
  team_code: string;
  capacity: number;
  member_count: number;
  status: TeamStatus;
  is_creator: boolean;
  is_lead: boolean;
  can_join: boolean;
  members: HackathonParticipantSummary[];
}

export interface ParticipationRegistrationSummary {
  hackathon_application_id: string;
  hacker_id: string | null;
  application_type: ApplicationType;
  status: ApplicationStatus;
  answers: HackathonRegistrationAnswers | null;
  applied_at: Date;
  updated_at: Date | null;
}

export interface MyProjectSubmissionSummary {
  project_id: string;
  title: string;
  created_at: Date;
}

export interface HackathonParticipationState {
  requires_profile: boolean;
  is_registered: boolean;
  can_register: boolean;
  can_withdraw: boolean;
  can_create_team: boolean;
  eligibility_message: string | null;
  registration: ParticipationRegistrationSummary | null;
  current_team: HackathonTeamSummary | null;
  available_teams: HackathonTeamSummary[];
  existing_submission: MyProjectSubmissionSummary | null;
}

export interface MyHackathonParticipation {
  hackathon: HackathonWithOrganization;
  registration: ParticipationRegistrationSummary;
  current_team: HackathonTeamSummary | null;
  can_withdraw: boolean;
  existing_submission: MyProjectSubmissionSummary | null;
}

export class ParticipationError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "ParticipationError";
    this.statusCode = statusCode;
  }
}

function buildRegistrationAnswersJson(
  answers: HackathonRegistrationAnswers,
): Prisma.InputJsonObject {
  return {
    motivation: answers.motivation,
    goals: answers.goals,
    ...(answers.notes ? { notes: answers.notes } : {}),
  };
}

function parseRegistrationAnswers(
  rawAnswers: Prisma.JsonValue | null,
): HackathonRegistrationAnswers | null {
  if (!rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) {
    return null;
  }

  const motivation = rawAnswers["motivation"];
  const goals = rawAnswers["goals"];
  const notes = rawAnswers["notes"];

  if (typeof motivation !== "string" || typeof goals !== "string") {
    return null;
  }

  return {
    motivation,
    goals,
    notes: typeof notes === "string" ? notes : null,
  };
}

function toParticipantSummary(member: ActiveTeamMemberRecord): HackathonParticipantSummary {
  return {
    hacker_id: member.hacker_id,
    user_id: member.hacker.user_id,
    first_name: member.hacker.user.first_name,
    last_name: member.hacker.user.last_name,
    email: member.hacker.user.email,
    joined_at: member.joined_at,
  };
}

function toTeamSummary(
  team: TeamRecordWithMembers,
  currentHackerId: string,
  canJoin: boolean,
): HackathonTeamSummary {
  const members = team.members.map(toParticipantSummary);

  return {
    team_id: team.team_id,
    hackathon_id: team.hackathon_id,
    name: team.name,
    team_code: team.team_code,
    capacity: team.capacity,
    member_count: members.length,
    status: team.status,
    is_creator: team.created_by === currentHackerId,
    is_lead: team.team_lead === currentHackerId,
    can_join: canJoin,
    members,
  };
}

function toRegistrationSummary(
  registration: PersonalRegistrationRecord,
): ParticipationRegistrationSummary {
  return {
    hackathon_application_id: registration.hackathon_application_id,
    hacker_id: registration.hacker_id,
    application_type: registration.application_type,
    status: registration.status,
    answers: parseRegistrationAnswers(registration.answers),
    applied_at: registration.applied_at,
    updated_at: registration.updated_at,
  };
}

function hackathonSupportsTeams(participationType: ParticipationType): boolean {
  return (
    participationType === ParticipationType.TEAM ||
    participationType === ParticipationType.BOTH
  );
}

function isHackathonEnded(endDate: Date, now: Date): boolean {
  return endDate.getTime() <= now.getTime();
}

function isHackathonOpenForRegistration(
  hackathon: {
    is_published: boolean;
    status: HackathonStatus;
    end_date: Date;
  },
  now: Date,
): boolean {
  return (
    hackathon.is_published &&
    hackathon.status === HackathonStatus.OPEN &&
    !isHackathonEnded(hackathon.end_date, now)
  );
}

async function findHackathonOrThrow(
  tx: TransactionClient,
  hackathonId: string,
) {
  const hackathon = await tx.hackathon.findUnique({
    where: { hackathon_id: hackathonId },
    select: {
      hackathon_id: true,
      organization_id: true,
      participation_type: true,
      status: true,
      is_published: true,
      capacity: true,
      end_date: true,
    },
  });

  if (!hackathon) {
    throw new ParticipationError(404, "Hackathon not found");
  }

  return hackathon;
}

async function findHackerProfile(tx: TransactionClient, userId: string) {
  return tx.hackerProfile.findUnique({
    where: { user_id: userId },
    select: {
      hacker_id: true,
      user_id: true,
      school: true,
      grad_year: true,
      level_of_study: true,
      skills: true,
    },
  });
}

async function ensureHackerProfile(
  tx: TransactionClient,
  userId: string,
  profileInput?: ParticipantProfileInput,
) {
  const existingProfile = await findHackerProfile(tx, userId);

  if (existingProfile) {
    if (!profileInput) {
      return existingProfile;
    }

    return tx.hackerProfile.update({
      where: { user_id: userId },
      data: {
        school: profileInput.school,
        grad_year: profileInput.grad_year,
        level_of_study: profileInput.level_of_study ?? null,
        skills: profileInput.skills ?? [],
      },
      select: {
        hacker_id: true,
        user_id: true,
        school: true,
        grad_year: true,
        level_of_study: true,
        skills: true,
      },
    });
  }

  if (!profileInput) {
    throw new ParticipationError(
      400,
      "Complete your participant profile before registering for a hackathon",
    );
  }

  return tx.hackerProfile.create({
    data: {
      user_id: userId,
      school: profileInput.school,
      grad_year: profileInput.grad_year,
      level_of_study: profileInput.level_of_study ?? null,
      skills: profileInput.skills ?? [],
    },
    select: {
      hacker_id: true,
      user_id: true,
      school: true,
      grad_year: true,
      level_of_study: true,
      skills: true,
    },
  });
}

async function findSubmissionForApplication(
  tx: TransactionClient,
  applicationId: string,
): Promise<MyProjectSubmissionSummary | null> {
  return tx.project.findUnique({
    where: { application_id: applicationId },
    select: {
      project_id: true,
      title: true,
      created_at: true,
    },
  });
}

async function findActiveRegistration(
  tx: TransactionClient,
  hackathonId: string,
  hackerId: string,
) {
  return tx.hackathonApplication.findFirst({
    where: {
      hackathon_id: hackathonId,
      hacker_id: hackerId,
      application_type: ApplicationType.SOLO,
      status: {
        in: [...ACTIVE_APPLICATION_STATUSES],
      },
    },
    orderBy: [
      { updated_at: "desc" },
      { applied_at: "desc" },
    ],
    select: {
      hackathon_application_id: true,
      hacker_id: true,
      application_type: true,
      status: true,
      answers: true,
      applied_at: true,
      updated_at: true,
    },
  });
}

async function findLatestRegistration(
  tx: TransactionClient,
  hackathonId: string,
  hackerId: string,
) {
  return tx.hackathonApplication.findFirst({
    where: {
      hackathon_id: hackathonId,
      hacker_id: hackerId,
      application_type: ApplicationType.SOLO,
    },
    orderBy: [
      { updated_at: "desc" },
      { applied_at: "desc" },
    ],
    select: {
      hackathon_application_id: true,
      application_type: true,
      status: true,
      answers: true,
      applied_at: true,
      updated_at: true,
    },
  });
}

async function countActiveRegistrations(
  tx: TransactionClient,
  hackathonId: string,
) {
  return tx.hackathonApplication.count({
    where: {
      hackathon_id: hackathonId,
      application_type: ApplicationType.SOLO,
      status: {
        in: [...ACTIVE_APPLICATION_STATUSES],
      },
    },
  });
}

async function findCurrentTeam(
  tx: TransactionClient,
  hackathonId: string,
  hackerId: string,
) {
  return tx.team.findFirst({
    where: {
      hackathon_id: hackathonId,
      members: {
        some: {
          hacker_id: hackerId,
          status: TeamMemberStatus.ACTIVE,
        },
      },
    },
    include: {
      members: {
        where: {
          status: TeamMemberStatus.ACTIVE,
        },
        orderBy: {
          joined_at: "asc",
        },
        include: {
          hacker: {
            include: {
              user: {
                select: {
                  first_name: true,
                  last_name: true,
                  email: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

async function listHackathonTeams(
  tx: TransactionClient,
  hackathonId: string,
) {
  return tx.team.findMany({
    where: {
      hackathon_id: hackathonId,
    },
    orderBy: {
      created_at: "asc",
    },
    include: {
      members: {
        where: {
          status: TeamMemberStatus.ACTIVE,
        },
        orderBy: {
          joined_at: "asc",
        },
        include: {
          hacker: {
            include: {
              user: {
                select: {
                  first_name: true,
                  last_name: true,
                  email: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

function getRegistrationEligibility(
  hackathon: {
    is_published: boolean;
    status: HackathonStatus;
    end_date: Date;
    capacity: number | null;
  },
  activeRegistrationCount: number,
  now: Date,
): HackathonRegistrationEligibility {
  if (!hackathon.is_published) {
    return {
      canRegister: false,
      message: "This hackathon is not published yet",
    };
  }

  if (
    hackathon.status !== HackathonStatus.OPEN &&
    hackathon.status !== HackathonStatus.LIVE
  ) {
    return {
      canRegister: false,
      message: "This hackathon is not open for registration",
    };
  }

  if (isHackathonEnded(hackathon.end_date, now)) {
    return {
      canRegister: false,
      message: "This hackathon has already ended",
    };
  }

  if (
    typeof hackathon.capacity === "number" &&
    activeRegistrationCount >= hackathon.capacity
  ) {
    return {
      canRegister: false,
      message: "This hackathon has reached its registration capacity",
    };
  }

  return {
    canRegister: true,
    message: null,
  };
}

async function generateUniqueTeamCode(tx: TransactionClient) {
  for (let index = 0; index < 10; index += 1) {
    const candidate = randomBytes(3).toString("hex").toUpperCase();
    const existingTeam = await tx.team.findUnique({
      where: {
        team_code: candidate,
      },
      select: {
        team_id: true,
      },
    });

    if (!existingTeam) {
      return candidate;
    }
  }

  throw new ParticipationError(500, "Failed to generate a unique team code");
}

async function updateTeamStatus(tx: TransactionClient, teamId: string) {
  const team = await tx.team.findUnique({
    where: { team_id: teamId },
    include: {
      members: {
        where: {
          status: TeamMemberStatus.ACTIVE,
        },
        select: {
          hacker_id: true,
        },
      },
    },
  });

  if (!team) {
    return;
  }

  const nextStatus =
    team.members.length >= team.capacity ? TeamStatus.FULL : TeamStatus.ACCEPTING;

  if (team.status !== nextStatus) {
    await tx.team.update({
      where: { team_id: teamId },
      data: {
        status: nextStatus,
      },
    });
  }
}

async function reconcileTeamAfterDeparture(
  tx: TransactionClient,
  teamId: string,
  departingHackerId: string,
) {
  const team = await tx.team.findUnique({
    where: { team_id: teamId },
    include: {
      members: {
        where: {
          status: TeamMemberStatus.ACTIVE,
        },
        orderBy: {
          joined_at: "asc",
        },
        select: {
          hacker_id: true,
        },
      },
    },
  });

  if (!team) {
    return;
  }

  if (team.members.length === 0) {
    // Team-owned applications cannot survive a deleted team because the
    // application check constraint requires TEAM rows to keep a team_id.
    await tx.hackathonApplication.deleteMany({
      where: {
        team_id: teamId,
        application_type: ApplicationType.TEAM,
      },
    });

    // Historical team memberships keep a RESTRICT foreign key to Teams, so
    // we need to remove them before deleting an empty team record.
    await tx.teamMember.deleteMany({
      where: {
        team_id: teamId,
      },
    });

    await tx.team.delete({
      where: {
        team_id: teamId,
      },
    });

    return;
  }

  const nextLeader = team.members[0]!;
  const data: {
    created_by?: string;
    team_lead?: string;
  } = {};

  if (team.created_by === departingHackerId) {
    data.created_by = nextLeader.hacker_id;
  }

  if (team.team_lead === departingHackerId) {
    data.team_lead = nextLeader.hacker_id;
  }

  if (Object.keys(data).length > 0) {
    await tx.team.update({
      where: {
        team_id: teamId,
      },
      data,
    });
  }

  await updateTeamStatus(tx, teamId);
}

async function buildParticipationState(
  tx: TransactionClient,
  hackathonId: string,
  userId: string,
) {
  const hackathon = await findHackathonOrThrow(tx, hackathonId);
  const hackerProfile = await findHackerProfile(tx, userId);
  const now = new Date();

  const activeRegistrationCount = await countActiveRegistrations(tx, hackathonId);
  const eligibility = getRegistrationEligibility(
    hackathon,
    activeRegistrationCount,
    now,
  );

  if (!hackerProfile) {
    return {
      requires_profile: true,
      is_registered: false,
      can_register: eligibility.canRegister,
      can_withdraw: false,
      can_create_team: false,
      eligibility_message: eligibility.message,
      registration: null,
      current_team: null,
      available_teams: [],
      existing_submission: null,
    } satisfies HackathonParticipationState;
  }

  const activeRegistration = await findActiveRegistration(
    tx,
    hackathonId,
    hackerProfile.hacker_id,
  );

  const existingSubmission = activeRegistration
    ? await findSubmissionForApplication(
        tx,
        activeRegistration.hackathon_application_id,
      )
    : null;

  const currentTeamRecord = activeRegistration
    ? await findCurrentTeam(tx, hackathonId, hackerProfile.hacker_id)
    : null;

  const currentTeam = currentTeamRecord
    ? toTeamSummary(currentTeamRecord, hackerProfile.hacker_id, false)
    : null;

  const canManageTeams =
    activeRegistration !== null &&
    hackathonSupportsTeams(hackathon.participation_type) &&
    !isHackathonEnded(hackathon.end_date, now);

  const availableTeams = canManageTeams
    ? (await listHackathonTeams(tx, hackathonId))
        .filter((team) => team.members.length > 0)
        .filter((team) => team.team_id !== currentTeamRecord?.team_id)
        .map((team) =>
          toTeamSummary(
            team,
            hackerProfile.hacker_id,
            team.members.length < team.capacity,
          ),
        )
    : [];

  return {
    requires_profile: false,
    is_registered: activeRegistration !== null,
    can_register: activeRegistration === null && eligibility.canRegister,
    can_withdraw:
      activeRegistration !== null && !isHackathonEnded(hackathon.end_date, now),
    can_create_team: canManageTeams && currentTeamRecord === null,
    eligibility_message:
      activeRegistration !== null ? null : eligibility.message,
    registration: activeRegistration
      ? toRegistrationSummary(activeRegistration)
      : null,
    current_team: currentTeam,
    available_teams: availableTeams,
    existing_submission: existingSubmission,
  } satisfies HackathonParticipationState;
}

async function assertRegisteredParticipant(
  tx: TransactionClient,
  hackathonId: string,
  userId: string,
) {
  const hackerProfile = await findHackerProfile(tx, userId);

  if (!hackerProfile) {
    throw new ParticipationError(
      400,
      "Complete your participant profile before joining a team",
    );
  }

  const activeRegistration = await findActiveRegistration(
    tx,
    hackathonId,
    hackerProfile.hacker_id,
  );

  if (!activeRegistration) {
    throw new ParticipationError(
      400,
      "Register for this hackathon before joining a team",
    );
  }

  return {
    hackerProfile,
    activeRegistration,
  };
}

async function assertTeamParticipationEnabled(
  tx: TransactionClient,
  hackathonId: string,
) {
  const hackathon = await findHackathonOrThrow(tx, hackathonId);

  if (!hackathonSupportsTeams(hackathon.participation_type)) {
    throw new ParticipationError(
      400,
      "This hackathon does not allow team participation",
    );
  }

  if (isHackathonEnded(hackathon.end_date, new Date())) {
    throw new ParticipationError(
      400,
      "Team management is closed for this hackathon",
    );
  }

  return hackathon;
}

export async function getHackathonParticipationState(
  hackathonId: string,
  userId: string,
) {
  return prisma.$transaction((tx) =>
    buildParticipationState(tx, hackathonId, userId),
  );
}

export async function registerForHackathon(
  hackathonId: string,
  userId: string,
  input: RegisterForHackathonInput,
) {
  await prisma.$transaction(async (tx) => {
    const hackathon = await findHackathonOrThrow(tx, hackathonId);
    const now = new Date();
    const eligibility = getRegistrationEligibility(
      hackathon,
      await countActiveRegistrations(tx, hackathonId),
      now,
    );

    if (!eligibility.canRegister) {
      throw new ParticipationError(
        400,
        eligibility.message ?? "This hackathon is not open for registration",
      );
    }

    const hackerProfile = await ensureHackerProfile(tx, userId, input.profile);
    const activeRegistration = await findActiveRegistration(
      tx,
      hackathonId,
      hackerProfile.hacker_id,
    );

    if (activeRegistration) {
      throw new ParticipationError(409, "You are already registered for this hackathon");
    }

    const latestRegistration = await findLatestRegistration(
      tx,
      hackathonId,
      hackerProfile.hacker_id,
    );

    if (latestRegistration) {
      await tx.hackathonApplication.update({
        where: {
          hackathon_application_id: latestRegistration.hackathon_application_id,
        },
        data: {
          status: ApplicationStatus.ACCEPTED,
          answers: buildRegistrationAnswersJson(input.answers),
          applied_at: now,
          updated_at: now,
        },
      });
    } else {
      await tx.hackathonApplication.create({
        data: {
          hackathon_id: hackathonId,
          hacker_id: hackerProfile.hacker_id,
          application_type: ApplicationType.SOLO,
          status: ApplicationStatus.ACCEPTED,
          answers: buildRegistrationAnswersJson(input.answers),
          applied_at: now,
        },
      });
    }
  });

  return getHackathonParticipationState(hackathonId, userId);
}

export async function withdrawFromHackathon(
  hackathonId: string,
  userId: string,
) {
  await prisma.$transaction(async (tx) => {
    const hackathon = await findHackathonOrThrow(tx, hackathonId);
    const now = new Date();

    if (isHackathonEnded(hackathon.end_date, now)) {
      throw new ParticipationError(
        400,
        "You can no longer withdraw after this hackathon has ended",
      );
    }

    const { hackerProfile, activeRegistration } = await assertRegisteredParticipant(
      tx,
      hackathonId,
      userId,
    );

    await tx.hackathonApplication.update({
      where: {
        hackathon_application_id: activeRegistration.hackathon_application_id,
      },
      data: {
        status: ApplicationStatus.CLOSED,
        updated_at: now,
      },
    });

    const currentTeam = await findCurrentTeam(tx, hackathonId, hackerProfile.hacker_id);

    if (currentTeam) {
      await tx.teamMember.update({
        where: {
          team_id_hacker_id: {
            team_id: currentTeam.team_id,
            hacker_id: hackerProfile.hacker_id,
          },
        },
        data: {
          status: TeamMemberStatus.LEFT,
          left_at: now,
          updated_at: now,
        },
      });

      await reconcileTeamAfterDeparture(
        tx,
        currentTeam.team_id,
        hackerProfile.hacker_id,
      );
    }
  });

  return getHackathonParticipationState(hackathonId, userId);
}

export async function createHackathonTeamForUser(
  hackathonId: string,
  userId: string,
  input: CreateHackathonTeamInput,
) {
  await prisma.$transaction(async (tx) => {
    await assertTeamParticipationEnabled(tx, hackathonId);

    const { hackerProfile } = await assertRegisteredParticipant(tx, hackathonId, userId);
    const currentTeam = await findCurrentTeam(tx, hackathonId, hackerProfile.hacker_id);

    if (currentTeam) {
      throw new ParticipationError(
        409,
        "Leave your current team before creating a new one",
      );
    }

    const teamCode = await generateUniqueTeamCode(tx);
    const team = await tx.team.create({
      data: {
        hackathon_id: hackathonId,
        name: input.name,
        team_code: teamCode,
        team_lead: hackerProfile.hacker_id,
        created_by: hackerProfile.hacker_id,
        capacity: input.capacity,
        status: TeamStatus.ACCEPTING,
      },
    });

    await tx.teamMember.create({
      data: {
        team_id: team.team_id,
        hacker_id: hackerProfile.hacker_id,
        status: TeamMemberStatus.ACTIVE,
        joined_at: new Date(),
      },
    });

    await tx.hackathonApplication.create({
      data: {
        hackathon_id: hackathonId,
        team_id: team.team_id,
        application_type: ApplicationType.TEAM,
        status: ApplicationStatus.ACCEPTED,
      },
    });

    await updateTeamStatus(tx, team.team_id);
  });

  return getHackathonParticipationState(hackathonId, userId);
}

export async function joinHackathonTeamForUser(
  hackathonId: string,
  teamId: string,
  userId: string,
) {
  await prisma.$transaction(async (tx) => {
    await assertTeamParticipationEnabled(tx, hackathonId);

    const { hackerProfile } = await assertRegisteredParticipant(tx, hackathonId, userId);
    const currentTeam = await findCurrentTeam(tx, hackathonId, hackerProfile.hacker_id);

    if (currentTeam) {
      throw new ParticipationError(
        409,
        "Leave your current team before joining another one",
      );
    }

    const team = await tx.team.findFirst({
      where: {
        team_id: teamId,
        hackathon_id: hackathonId,
      },
      include: {
        members: {
          where: {
            status: TeamMemberStatus.ACTIVE,
          },
          select: {
            hacker_id: true,
          },
        },
      },
    });

    if (!team) {
      throw new ParticipationError(404, "Team not found");
    }

    if (team.members.length >= team.capacity) {
      throw new ParticipationError(409, "This team is already full");
    }

    const existingMembership = await tx.teamMember.findUnique({
      where: {
        team_id_hacker_id: {
          team_id: teamId,
          hacker_id: hackerProfile.hacker_id,
        },
      },
    });

    if (existingMembership?.status === TeamMemberStatus.ACTIVE) {
      throw new ParticipationError(409, "You are already on this team");
    }

    if (existingMembership) {
      await tx.teamMember.update({
        where: {
          team_id_hacker_id: {
            team_id: teamId,
            hacker_id: hackerProfile.hacker_id,
          },
        },
        data: {
          status: TeamMemberStatus.ACTIVE,
          joined_at: new Date(),
          left_at: null,
          updated_at: new Date(),
        },
      });
    } else {
      await tx.teamMember.create({
        data: {
          team_id: teamId,
          hacker_id: hackerProfile.hacker_id,
          status: TeamMemberStatus.ACTIVE,
          joined_at: new Date(),
        },
      });
    }

    await updateTeamStatus(tx, teamId);
  });

  return getHackathonParticipationState(hackathonId, userId);
}

export async function leaveHackathonTeamForUser(
  hackathonId: string,
  teamId: string,
  userId: string,
) {
  await prisma.$transaction(async (tx) => {
    await assertTeamParticipationEnabled(tx, hackathonId);

    const { hackerProfile } = await assertRegisteredParticipant(tx, hackathonId, userId);
    const currentTeam = await findCurrentTeam(tx, hackathonId, hackerProfile.hacker_id);

    if (!currentTeam || currentTeam.team_id !== teamId) {
      throw new ParticipationError(400, "You are not an active member of this team");
    }

    await tx.teamMember.update({
      where: {
        team_id_hacker_id: {
          team_id: teamId,
          hacker_id: hackerProfile.hacker_id,
        },
      },
      data: {
        status: TeamMemberStatus.LEFT,
        left_at: new Date(),
        updated_at: new Date(),
      },
    });

    await reconcileTeamAfterDeparture(tx, teamId, hackerProfile.hacker_id);
  });

  return getHackathonParticipationState(hackathonId, userId);
}

export async function removeHackathonTeamMemberForUser(
  hackathonId: string,
  teamId: string,
  memberHackerId: string,
  userId: string,
) {
  await prisma.$transaction(async (tx) => {
    await assertTeamParticipationEnabled(tx, hackathonId);

    const { hackerProfile } = await assertRegisteredParticipant(tx, hackathonId, userId);
    const currentTeam = await findCurrentTeam(tx, hackathonId, hackerProfile.hacker_id);

    if (!currentTeam || currentTeam.team_id !== teamId) {
      throw new ParticipationError(403, "You cannot manage this team");
    }

    if (
      currentTeam.team_lead !== hackerProfile.hacker_id &&
      currentTeam.created_by !== hackerProfile.hacker_id
    ) {
      throw new ParticipationError(403, "Only the team lead can remove members");
    }

    if (memberHackerId === hackerProfile.hacker_id) {
      throw new ParticipationError(
        400,
        "Use the leave action to remove yourself from the team",
      );
    }

    if (
      memberHackerId === currentTeam.team_lead ||
      memberHackerId === currentTeam.created_by
    ) {
      throw new ParticipationError(
        400,
        "Remove the team lead through the leave flow instead",
      );
    }

    const memberRecord = await tx.teamMember.findUnique({
      where: {
        team_id_hacker_id: {
          team_id: teamId,
          hacker_id: memberHackerId,
        },
      },
    });

    if (!memberRecord || memberRecord.status !== TeamMemberStatus.ACTIVE) {
      throw new ParticipationError(404, "Team member not found");
    }

    await tx.teamMember.update({
      where: {
        team_id_hacker_id: {
          team_id: teamId,
          hacker_id: memberHackerId,
        },
      },
      data: {
        status: TeamMemberStatus.REMOVED,
        left_at: new Date(),
        updated_at: new Date(),
      },
    });

    await reconcileTeamAfterDeparture(tx, teamId, memberHackerId);
  });

  return getHackathonParticipationState(hackathonId, userId);
}

export async function listMyHackathonParticipations(userId: string) {
  const hackerProfile = await prisma.hackerProfile.findUnique({
    where: {
      user_id: userId,
    },
    select: {
      hacker_id: true,
    },
  });

  if (!hackerProfile) {
    return [] as MyHackathonParticipation[];
  }

  const registrations = await prisma.hackathonApplication.findMany({
    where: {
      hacker_id: hackerProfile.hacker_id,
      application_type: ApplicationType.SOLO,
      status: {
        in: [...ACTIVE_APPLICATION_STATUSES],
      },
    },
    orderBy: {
      applied_at: "desc",
    },
    include: {
      hackathon: {
        include: {
          organization: true,
        },
      },
    },
  });

  const seenHackathonIds = new Set<string>();
  const uniqueRegistrations = registrations.filter((registration) => {
    if (seenHackathonIds.has(registration.hackathon_id)) {
      return false;
    }

    seenHackathonIds.add(registration.hackathon_id);
    return true;
  });

  const participations = await Promise.all(
    uniqueRegistrations.map(async (registration) => {
      const currentTeamRecord = await prisma.team.findFirst({
        where: {
          hackathon_id: registration.hackathon_id,
          members: {
            some: {
              hacker_id: hackerProfile.hacker_id,
              status: TeamMemberStatus.ACTIVE,
            },
          },
        },
        include: {
          members: {
            where: {
              status: TeamMemberStatus.ACTIVE,
            },
            orderBy: {
              joined_at: "asc",
            },
            include: {
              hacker: {
                include: {
                  user: {
                    select: {
                      first_name: true,
                      last_name: true,
                      email: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      const existingSubmission = await findSubmissionForApplication(
        prisma,
        registration.hackathon_application_id,
      );

      return {
        hackathon: registration.hackathon,
        registration: toRegistrationSummary(registration),
        current_team: currentTeamRecord
          ? toTeamSummary(currentTeamRecord, hackerProfile.hacker_id, false)
          : null,
        can_withdraw: !isHackathonEnded(registration.hackathon.end_date, new Date()),
        existing_submission: existingSubmission,
      } satisfies MyHackathonParticipation;
    }),
  );

  return participations.sort(
    (left, right) =>
      left.hackathon.start_date.getTime() - right.hackathon.start_date.getTime(),
  );
}

export async function listHackathonParticipants(
  hackathonId: string,
): Promise<PublicParticipantsResponse> {
  const hackathon = await prisma.hackathon.findUnique({
    where: { hackathon_id: hackathonId },
    select: { hackathon_id: true },
  });

  if (!hackathon) {
    throw new ParticipationError(404, "Hackathon not found");
  }

  const [teamRecords, applicationRecords] = await Promise.all([
    prisma.team.findMany({
      where: { hackathon_id: hackathonId },
      orderBy: { created_at: "asc" },
      include: {
        members: {
          where: { status: TeamMemberStatus.ACTIVE },
          orderBy: { joined_at: "asc" },
          include: {
            hacker: {
              include: {
                user: {
                  select: {
                    user_id: true,
                    first_name: true,
                    last_name: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.hackathonApplication.findMany({
      where: {
        hackathon_id: hackathonId,
        application_type: ApplicationType.SOLO,
        status: { in: [...ACTIVE_APPLICATION_STATUSES] },
      },
      orderBy: { applied_at: "asc" },
      include: {
        hacker: {
          include: {
            user: {
              select: {
                user_id: true,
                first_name: true,
                last_name: true,
              },
            },
          },
        },
      },
    }),
  ]);

  const teamedHackerIds = new Set<string>();
  const teams: PublicParticipantTeam[] = [];

  for (const team of teamRecords) {
    if (team.members.length === 0) {
      continue;
    }

    const members: PublicParticipant[] = team.members.map((member) => {
      teamedHackerIds.add(member.hacker_id);
      return {
        user_id: member.hacker.user.user_id,
        first_name: member.hacker.user.first_name,
        last_name: member.hacker.user.last_name,
        joined_at: member.joined_at,
      };
    });

    teams.push({
      team_id: team.team_id,
      name: team.name,
      members,
    });
  }

  teams.sort((a, b) => b.members.length - a.members.length);

  const solo: PublicParticipant[] = [];
  for (const application of applicationRecords) {
    if (!application.hacker) {
      continue;
    }
    if (teamedHackerIds.has(application.hacker.hacker_id)) {
      continue;
    }
    solo.push({
      user_id: application.hacker.user.user_id,
      first_name: application.hacker.user.first_name,
      last_name: application.hacker.user.last_name,
      joined_at: application.applied_at,
    });
  }

  solo.sort((a, b) => b.joined_at.getTime() - a.joined_at.getTime());

  const teamMemberCount = teams.reduce(
    (sum, team) => sum + team.members.length,
    0,
  );

  return {
    summary: {
      total: teamMemberCount + solo.length,
      teams: teams.length,
      solo: solo.length,
    },
    teams,
    solo,
  };
}
